import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { fastHash, fixture, pushSubscription, sampleProgress, sampleReport } from './testing.mjs'

function tool(name, args, { dbPath, input } = {}) {
  return new Promise(resolve => {
    const child = execFile(process.execPath, [fileURLToPath(new URL(name, import.meta.url)), ...args], {
      env: { ...process.env, DB_PATH: dbPath, TZ: 'Europe/Berlin' },
    }, (error, stdout, stderr) => resolve({ code: error ? error.code : 0, stdout, stderr }))
    child.stdin.end(input)
  })
}

function usernames(path) {
  const db = new DatabaseSync(path, { readOnly: true })
  try {
    return db.prepare('SELECT username FROM users ORDER BY id').all().map(row => row.username)
  } finally {
    db.close()
  }
}

test('the accounts tool lists accounts and deletes them with everything they own', async t => {
  const { call, register, dbPath, setTime } = await fixture(t, { hashPassword: fastHash })
  setTime(Date.UTC(2027, 0, 3, 10))
  const lina = await register('Lina_7')
  setTime(Date.UTC(2027, 0, 4, 10))
  const enzo = await register('Enzo')
  await call('progress', { method: 'PUT', cookie: lina, body: { progress: sampleProgress, revision: 0 } })
  await call('follow', { cookie: enzo, body: { username: 'Lina_7', following: true } })
  await call('report', { cookie: lina, body: sampleReport })
  await call('push/subscribe', {
    cookie: lina,
    body: { subscription: pushSubscription('https://fcm.googleapis.com/fcm/send/l'), time: '18:00', zone: 'Europe/Rome', lang: 'it' },
  })

  const list = await tool('accounts.mjs', [], { dbPath })
  assert.equal(list.code, 0, list.stderr)
  const lines = list.stdout.split('\n')
  assert.match(lines[0], /^Username +Created +Last seen +Sessions +Progress +XP +Reports +Name$/)
  assert.match(lines[1], /^Lina_7 +2027-01-03 +2027-01-04 +1 +1 KiB +250 +1 +Lina$/)
  assert.match(lines[2], /^Enzo +2027-01-04 +2027-01-04 +1 +0 KiB +0 +0 *$/)
  assert.equal(lines.at(-2), '2 accounts')
  const [first] = JSON.parse((await tool('accounts.mjs', ['--json'], { dbPath })).stdout)
  assert.deepEqual({ ...first, progressBytes: first.progressBytes > 0 }, {
    username: 'Lina_7', name: 'Lina', created: '2027-01-03T10:00:00.000Z', seen: '2027-01-04T10:00:00.000Z',
    sessions: 1, progressBytes: true, xp: 250, reports: 1,
  })

  const removed = await tool('accounts.mjs', ['--delete', 'lina_7', '--delete', 'Nobody'], { dbPath })
  assert.equal(removed.code, 1)
  assert.equal(removed.stdout, 'Deleted Lina_7.\n')
  assert.match(removed.stderr, /^No account named Nobody\./)
  assert.deepEqual((await call('me', { cookie: lina })).data, { user: null })
  assert.equal((await call('community', { cookie: enzo })).data.members.length, 1)
  const db = new DatabaseSync(dbPath, { readOnly: true })
  t.after(() => db.close())
  for (const table of ['reports', 'push_subscriptions', 'follows']) {
    assert.equal(db.prepare(`SELECT count(*) AS n FROM ${table}`).get().n, 0, table)
  }
  assert.deepEqual(usernames(dbPath), ['Enzo'])

  for (const args of [['--json', '--delete', 'Enzo'], ['--verbose']]) {
    const result = await tool('accounts.mjs', args, { dbPath })
    assert.equal(result.code, 2)
    assert.match(result.stderr, /Usage: node server\/accounts\.mjs/)
  }
  const missing = await tool('accounts.mjs', [], { dbPath: `${dbPath}.missing` })
  assert.equal(missing.code, 1)
  assert.match(missing.stderr, /Cannot open the database/)
})

test('the restore tool checks the backup, keeps the previous database and refuses while it is in use', async t => {
  const { call, register, dbPath, close, restart } = await fixture(t, { hashPassword: fastHash })
  await register('Lina_7')
  const dir = mkdtempSync(join(tmpdir(), 'parlino-restore-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const backup = join(dir, 'backup.sqlite')
  assert.equal((await tool('backup.mjs', [backup], { dbPath })).code, 0)
  assert.equal(statSync(backup).mode & 0o777, 0o600)
  await register('After_Backup')

  const busy = await tool('restore.mjs', [backup], { dbPath })
  assert.equal(busy.code, 1)
  assert.match(busy.stderr, /in use\. Stop the server first/)
  close()

  const junk = join(dir, 'junk.sqlite')
  writeFileSync(junk, randomBytes(16 * 1024))
  const half = join(dir, 'half.sqlite')
  writeFileSync(half, readFileSync(backup).subarray(0, 8192))
  const other = join(dir, 'other.sqlite')
  const db = new DatabaseSync(other)
  db.exec('CREATE TABLE notes(text)')
  db.close()
  for (const [file, reason] of [[junk, /not a database/], [half, /damaged|malformed/], [other, /not a Parlino database/]]) {
    const result = await tool('restore.mjs', [file], { dbPath })
    assert.equal(result.code, 1, file)
    assert.match(result.stderr, reason)
  }
  assert.deepEqual(usernames(dbPath), ['Lina_7', 'After_Backup'])
  assert.deepEqual(readdirSync(dirname(dbPath)).filter(name => name.includes('restore')), [])

  const restored = await tool('restore.mjs', [backup], { dbPath })
  assert.equal(restored.code, 0, restored.stderr)
  assert.deepEqual(usernames(dbPath), ['Lina_7'])
  assert.deepEqual(usernames(`${dbPath}.before-restore`), ['Lina_7', 'After_Backup'])
  for (const file of [dbPath, `${dbPath}.before-restore`]) assert.equal(statSync(file).mode & 0o777, 0o600)

  // From standard input, as in the Docker guide; the previous copy is replaced.
  const piped = await tool('restore.mjs', ['-'], { dbPath, input: readFileSync(`${dbPath}.before-restore`) })
  assert.equal(piped.code, 0, piped.stderr)
  assert.deepEqual(usernames(dbPath), ['Lina_7', 'After_Backup'])
  assert.deepEqual(usernames(`${dbPath}.before-restore`), ['Lina_7'])
  restart()
  await call('login', { body: { username: 'After_Backup', password: 'il caffè ☕' } })
})
