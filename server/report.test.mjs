import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'
import { messages } from './i18n.mjs'
import { credentials, fixture, sampleReport } from './testing.mjs'

const char = code => String.fromCodePoint(code)
const reports = db => db.prepare('SELECT * FROM reports ORDER BY id').all().map(row => ({ ...row }))

test('anyone can report an exercise; a valid session links the report to the account', async t => {
  const { call, register, dbPath, now } = await fixture(t)
  assert.deepEqual((await call('report', { body: sampleReport })).data, { ok: true })
  const cookie = await register(credentials.username)
  await call('report', { cookie, body: { ...sampleReport, reason: 'audio', comment: 'Zeile 1\nZeile 2' } })
  await call('logout', { cookie, body: {} })
  await call('report', { cookie, body: { ...sampleReport, reason: 'other' } })
  await call('report', { cookie: `parlino_session=${'x'.repeat(43)}`, body: { ...sampleReport, reason: 'translation' } })
  const db = new DatabaseSync(dbPath, { readOnly: true })
  t.after(() => db.close())
  const rows = reports(db)
  assert.deepEqual(rows.map(row => [row.reason, row.user_id]), [['accept', null], ['audio', 1], ['other', null], ['translation', null]])
  assert.deepEqual(rows[1], {
    id: 2, created: now(), user_id: 1, ...sampleReport, reason: 'audio', comment: 'Zeile 1\nZeile 2',
  })
})

test('report fields are validated strictly', async t => {
  const { call, dbPath } = await fixture(t)
  const pizza = '🍕'
  const family = String.fromCodePoint(0x1f468, 0x200d, 0x1f469, 0x200d, 0x1f467)
  const invalid = [
    [{ course: 'DE-IT' }, 'report'], [{ course: 'de_it' }, 'report'], [{ course: 'deu-ita' }, 'report'],
    [{ course: undefined }, 'report'],
    [{ exercise: '' }, 'report'], [{ exercise: '   ' }, 'report'], [{ exercise: 'x'.repeat(129) }, 'report'],
    [{ exercise: 'a\tb' }, 'report'], [{ exercise: 7 }, 'report'],
    [{ prompt: '' }, 'report'], [{ prompt: pizza.repeat(501) }, 'report'], [{ prompt: 'Ciao\nmondo' }, 'report'],
    [{ prompt: `nul${char(0)}` }, 'report'], [{ prompt: `${char(0xd800)}` }, 'report'],
    [{ expected: undefined }, 'report'], [{ expected: `x${char(0x7f)}` }, 'report'],
    [{ answer: 'x'.repeat(501) }, 'report'], [{ answer: null }, 'report'], [{ answer: 'a\nb' }, 'report'],
    [{ reason: 'spam' }, 'reportReason'], [{ reason: undefined }, 'reportReason'], [{ reason: ['accept'] }, 'reportReason'],
    [{ comment: 'x'.repeat(1001) }, 'reportComment'], [{ comment: 'a\tb' }, 'reportComment'],
    [{ comment: 'a\r\nb' }, 'reportComment'], [{ comment: `a${char(0x85)}b` }, 'reportComment'],
    [{ comment: `${char(0x202e)}gnp.exe` }, 'reportComment'], [{ comment: `a${char(0x2028)}b` }, 'reportComment'],
    [{ comment: undefined }, 'reportComment'],
  ]
  for (const [patch, key] of invalid) {
    const { data } = await call('report', { body: { ...sampleReport, ...patch }, status: 400 })
    assert.equal(data.error, messages[key].de, JSON.stringify(patch))
  }
  await call('report', { body: [], status: 400 })
  await call('report', { body: sampleReport, headers: { 'Content-Type': 'text/plain' }, status: 415 })
  // Lengths count code points; the largest valid report fits the 16 KiB body limit.
  const largest = {
    ...sampleReport, exercise: 'x'.repeat(128), prompt: pizza.repeat(500), expected: pizza.repeat(500),
    answer: pizza.repeat(500), comment: `${family}\n${pizza.repeat(1000 - 7)}`,
  }
  await call('report', { body: largest })
  await call('report', { body: { ...sampleReport, answer: '', comment: '', extra: 'ignored' } })
  await call('report', { body: { ...largest, padding: 'x'.repeat(8 * 1024) }, status: 413 })
  const db = new DatabaseSync(dbPath, { readOnly: true })
  t.after(() => db.close())
  const rows = reports(db)
  assert.equal(rows.length, 2)
  assert.equal(rows[0].comment, largest.comment)
  assert.equal(rows[1].answer, '')
  assert.equal('extra' in rows[1], false)
})

test('reports are limited to 20 per address and hour', async t => {
  const { call, advance } = await fixture(t)
  // Without TRUST_PROXY, forwarded addresses are ignored.
  for (let i = 0; i < 20; i++) {
    await call('report', { body: sampleReport, headers: { 'X-Forwarded-For': `198.51.100.${i}` } })
  }
  const limited = await call('report', { body: sampleReport, status: 429, headers: { 'Accept-Language': 'en' } })
  assert.equal(limited.data.error, 'Too many reports in the last hour. Please try again later.')
  assert.equal(limited.headers.get('retry-after'), '3600')
  advance(59 * 60_000)
  assert.equal((await call('report', { body: sampleReport, status: 429 })).headers.get('retry-after'), '60')
  advance(60_000)
  await call('report', { body: sampleReport })
})

test('TRUST_PROXY rate-limits by the right-most X-Forwarded-For address', async t => {
  const { call } = await fixture(t, { trustProxy: true })
  const from = address => ({ 'X-Forwarded-For': address })
  for (let i = 0; i < 20; i++) {
    await call('report', { body: sampleReport, headers: from(`203.0.113.${i}, 192.0.2.1`) })
  }
  // A client cannot escape its quota by adding addresses on the left.
  await call('report', { body: sampleReport, status: 429, headers: from('192.0.2.77, 192.0.2.1') })
  await call('report', { body: sampleReport, headers: from('192.0.2.2') })
  await call('report', { body: sampleReport, headers: from('2001:db8::1') })
  // Without a usable forwarded address, the socket address counts.
  await call('report', { body: sampleReport, headers: from('unknown') })
  await call('report', { body: sampleReport })
  // The per-minute and password limits use the same address.
  for (let i = 0; i < 20; i++) await call('login', { body: {}, status: 400, headers: from('192.0.2.3') })
  await call('login', { body: {}, status: 429, headers: from('10.0.0.1, 192.0.2.3') })
  await call('login', { body: {}, status: 400, headers: from('192.0.2.4') })
})

test('the report table keeps only the newest reports', async t => {
  const { call, dbPath } = await fixture(t, { maxReports: 3 })
  for (let i = 1; i <= 5; i++) await call('report', { body: { ...sampleReport, exercise: `e${i}` } })
  const db = new DatabaseSync(dbPath, { readOnly: true })
  t.after(() => db.close())
  assert.deepEqual(reports(db).map(row => row.exercise), ['e3', 'e4', 'e5'])
})

const cli = fileURLToPath(new URL('reports.mjs', import.meta.url))

async function reportsCli(dbPath, ...args) {
  const env = { ...process.env, DB_PATH: dbPath, TZ: 'Europe/Berlin' }
  try {
    const { stdout, stderr } = await promisify(execFile)(process.execPath, [cli, ...args], { env })
    return { code: 0, stdout, stderr }
  } catch (error) {
    return { code: error.code, stdout: error.stdout, stderr: error.stderr }
  }
}

test('the reports CLI lists, filters and exports reports', async t => {
  const { call, register, dbPath, setTime } = await fixture(t)
  setTime(Date.UTC(2027, 0, 3, 22, 30)) // 23:30 in Berlin
  await call('report', { body: { ...sampleReport, comment: 'Sollte "richtig" sein,\nfinde ich.' } })
  const cookie = await register(credentials.username)
  setTime(Date.UTC(2027, 0, 3, 23, 30)) // 00:30 on 4 January in Berlin
  await call('report', {
    cookie, body: { ...sampleReport, course: 'en-it', reason: 'audio', answer: '', comment: '=HYPERLINK("http://x")' },
  })
  setTime(Date.UTC(2027, 0, 4, 9, 15))
  await call('report', { body: { ...sampleReport, reason: 'translation', prompt: 'Pizza 🍕', answer: '-5' } })

  const list = await reportsCli(dbPath)
  assert.equal(list.code, 0, list.stderr)
  assert.equal(list.stdout, [
    '#1  2027-01-03 23:30  de-it  accept  greetings-1:3  (guest)',
    `    Prompt:   ${sampleReport.prompt}`,
    '    Expected: Buongiorno!',
    '    Answer:   Buon giorno!',
    '    Comment:  Sollte "richtig" sein,',
    '              finde ich.',
    '',
    '#2  2027-01-04 00:30  en-it  audio  greetings-1:3  (Lina_7)',
    `    Prompt:   ${sampleReport.prompt}`,
    '    Expected: Buongiorno!',
    '    Answer:   —',
    '    Comment:  =HYPERLINK("http://x")',
    '',
    '#3  2027-01-04 10:15  de-it  translation  greetings-1:3  (guest)',
    '    Prompt:   Pizza 🍕',
    '    Expected: Buongiorno!',
    '    Answer:   -5',
    '    Comment:  —',
    '',
    '3 reports',
    '',
  ].join('\n'))

  const json = JSON.parse((await reportsCli(dbPath, '--json')).stdout)
  assert.deepEqual(json[0], {
    id: 1, created: '2027-01-03T22:30:00.000Z', ...sampleReport, comment: 'Sollte "richtig" sein,\nfinde ich.', user: null,
  })
  assert.deepEqual(json.map(report => report.user), [null, 'Lina_7', null])

  const csv = (await reportsCli(dbPath, '--csv')).stdout
  assert.equal(csv, [
    'id,created,course,exercise,reason,prompt,expected,answer,comment,user',
    `1,2027-01-03T22:30:00.000Z,de-it,greetings-1:3,accept,${sampleReport.prompt},Buongiorno!,Buon giorno!,"Sollte ""richtig"" sein,\nfinde ich.",`,
    `2,2027-01-03T23:30:00.000Z,en-it,greetings-1:3,audio,${sampleReport.prompt},Buongiorno!,,"'=HYPERLINK(""http://x"")",Lina_7`,
    "3,2027-01-04T09:15:00.000Z,de-it,greetings-1:3,translation,Pizza 🍕,Buongiorno!,'-5,,",
    '',
  ].join('\r\n'))

  const ids = async (...args) => JSON.parse((await reportsCli(dbPath, '--json', ...args)).stdout).map(report => report.id)
  assert.deepEqual(await ids('--since', '2027-01-04'), [2, 3])
  assert.deepEqual(await ids('--course', 'de-it'), [1, 3])
  assert.deepEqual(await ids('--since', '2027-01-04', '--course', 'de-it'), [3])
  assert.deepEqual(await ids('--since', '2027-01-05'), [])
  assert.equal((await reportsCli(dbPath, '--course', 'it-de')).stdout, 'No reports.\n')

  for (const [args, message] of [
    [['--json', '--csv'], /Choose either --json or --csv/],
    [['--since', '2027-02-30'], /Invalid date/],
    [['--since', 'yesterday'], /Invalid date/],
    [['--course', 'DE'], /Invalid course/],
    [['--verbose'], /Unknown option/],
  ]) {
    const result = await reportsCli(dbPath, ...args)
    assert.equal(result.code, 2, args.join(' '))
    assert.match(result.stderr, message)
    assert.match(result.stderr, /Usage: node server\/reports\.mjs/)
  }
  const help = await reportsCli(dbPath, '--help')
  assert.equal(help.code, 0)
  assert.match(help.stdout, /^Usage: /)
})

test('the reports CLI quotes locale separators in CSV and deletes old reports', async t => {
  const { call, dbPath, setTime } = await fixture(t)
  setTime(Date.UTC(2027, 0, 3, 22, 30))
  await call('report', { body: { ...sampleReport, comment: 'Uno; due' } })
  setTime(Date.UTC(2027, 0, 4, 9, 15))
  await call('report', { body: { ...sampleReport, course: 'en-it' } })
  // Tabs never pass the API, but the export must not depend on that.
  const db = new DatabaseSync(dbPath)
  t.after(() => db.close())
  db.prepare('UPDATE reports SET answer = ? WHERE id = 2').run('a\tb')
  const rows = (await reportsCli(dbPath, '--csv')).stdout.split('\r\n')
  assert.match(rows[1], /,"Uno; due",$/)
  assert.match(rows[2], /,"a\tb",,$/)

  for (const args of [['--delete-before', '2027-01-04', '--json'], ['--delete-before', '2027-01-04', '--since', '2027-01-01']]) {
    const result = await reportsCli(dbPath, ...args)
    assert.equal(result.code, 2)
    assert.match(result.stderr, /Use --delete-before alone or with --course/)
  }
  assert.equal((await reportsCli(dbPath, '--delete-before', '2027-01-04', '--course', 'en-it')).stdout,
    'Deleted 0 reports from before 2027-01-04.\n')
  // 22:30 UTC on 3 January is 23:30 in Berlin, the CLI's zone here.
  assert.equal((await reportsCli(dbPath, '--delete-before', '2027-01-04')).stdout, 'Deleted 1 report from before 2027-01-04.\n')
  assert.deepEqual(JSON.parse((await reportsCli(dbPath, '--json')).stdout).map(report => report.id), [2])
  const missing = await reportsCli(`${dbPath}.missing`, '--delete-before', '2027-01-04')
  assert.equal(missing.code, 1)
  assert.match(missing.stderr, /Cannot open the database/)
})

test('the reports CLI handles missing databases and databases without reports', async t => {
  const dir = mkdtempSync(join(tmpdir(), 'parlino-reports-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const missing = await reportsCli(join(dir, 'missing.sqlite'))
  assert.equal(missing.code, 1)
  assert.match(missing.stderr, /Cannot open the database/)
  const empty = join(dir, 'empty.sqlite')
  new DatabaseSync(empty).close()
  assert.equal((await reportsCli(empty)).stdout, 'No reports.\n')
  assert.equal((await reportsCli(empty, '--json')).stdout, '[]\n')
  assert.equal((await reportsCli(empty, '--csv')).stdout, 'id,created,course,exercise,reason,prompt,expected,answer,comment,user\r\n')
})
