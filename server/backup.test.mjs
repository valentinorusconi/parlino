import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { credentials, fixture, sampleReport } from './testing.mjs'

const cli = fileURLToPath(new URL('backup.mjs', import.meta.url))

function backup(dbPath, args) {
  return new Promise(resolve => {
    execFile(process.execPath, [cli, ...args], {
      env: { ...process.env, DB_PATH: dbPath }, encoding: 'buffer', maxBuffer: 64 * 1024 * 1024,
    }, (error, stdout, stderr) => resolve({ code: error ? error.code : 0, stdout, stderr: stderr.toString() }))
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

test('the backup CLI copies the live database to a file or to standard output', async t => {
  const { register, call, dbPath } = await fixture(t)
  // Recent writes still live in the WAL file of the running server.
  await register(credentials.username)
  await register('Enzo')
  await call('report', { body: sampleReport })
  const dir = mkdtempSync(join(tmpdir(), 'parlino-backup-test-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))

  const file = join(dir, 'copy.sqlite')
  const written = await backup(dbPath, [file])
  assert.equal(written.code, 0, written.stderr)
  assert.match(written.stderr, /Backup written to /)
  assert.deepEqual(usernames(file), ['Lina_7', 'Enzo'])
  const again = await backup(dbPath, [file])
  assert.equal(again.code, 1)
  assert.match(again.stderr, /Backup failed: output file already exists/)

  const streamed = await backup(dbPath, ['-'])
  assert.equal(streamed.code, 0, streamed.stderr)
  assert.equal(streamed.stdout.subarray(0, 16).toString('latin1'), 'SQLite format 3\0')
  writeFileSync(join(dir, 'stdout.sqlite'), streamed.stdout)
  assert.deepEqual(usernames(join(dir, 'stdout.sqlite')), ['Lina_7', 'Enzo'])

  const missing = await backup(join(dir, 'missing.sqlite'), [join(dir, 'out.sqlite')])
  assert.equal(missing.code, 1)
  assert.match(missing.stderr, /Backup failed/)
  for (const [args, code] of [[[], 2], [['a', 'b'], 2], [['--help'], 0]]) {
    const result = await backup(dbPath, args)
    assert.equal(result.code, code, args.join(' '))
    assert.match(result.stderr, /^Usage: node server\/backup\.mjs <file>/)
  }
})
