import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { test } from 'node:test'
import { messages } from './i18n.mjs'
import { localWeek, progressBounds } from './input.mjs'
import { credentials, fastHash, fixture, sampleProgress } from './testing.mjs'

const char = (...codes) => String.fromCodePoint(...codes)
const dayLabel = ms => new Date(ms).toISOString().slice(0, 10)

/** `count` consecutive days from `start` (UTC midnight, ms). */
function days(count, start, stats = { xp: 30, lessons: 2 }) {
  return Object.fromEntries(Array.from({ length: count }, (_, i) => [dayLabel(start + i * 86_400_000), stats]))
}

/** The client's snapshot after completing all five courses, every key in review and mistakes, 400 days. */
function fullProgress() {
  const courses = {}
  for (const course of ['de-it', 'de-en', 'en-de', 'en-es', 'it-de']) {
    const lessons = Array.from({ length: 48 }, (_, i) => `unit-${Math.floor(i / 6) + 1}-lesson-${i % 6 + 1}`)
    const keys = [...lessons.flatMap(lesson => Array.from({ length: 6 }, (_, i) => `${lesson}:${i}`)),
      ...Array.from({ length: 181 }, (_, i) => `word:una parola lunga numero ${i}`)]
    courses[course] = {
      done: lessons, mastered: lessons, chests: lessons.slice(0, 8), mistakes: keys,
      favorites: keys.slice(-181).map(key => key.slice(5)),
      review: Object.fromEntries(keys.map(key => [key, { level: 6, due: 1_798_000_000_000 }])),
    }
  }
  const active = days(400, Date.UTC(2026, 0, 1), {
    lessons: 12, xp: 2400, correct: 300, perfect: 10, seconds: 7200, claimed: ['xp', 'lessons', 'perfect'],
  })
  return {
    version: 2, course: 'de-it', welcomed: true, courses, name: 'Lina', avatar: 'fox', xp: 960_000, gems: 99_999,
    hearts: 5, recharge: 0, boost: 0, streak: 400, best: 400, lastDay: '2027-02-04', freezes: 2,
    frozen: Object.keys(active).slice(0, 60), days: active, badges: ['2026-01', '2026-02'], league: 4, week: '2027-02-01',
    settings: { goal: 30, sound: true, autoSpeak: true, mic: true, reminder: '18:00', theme: 'system' },
  }
}

test('progress accepts everything real clients send and rejects oversized or absurd snapshots', async t => {
  const { call, register } = await fixture(t)
  const cookie = await register(credentials.username)
  let revision = 0
  const save = async (progress, status = 200) => {
    const { data } = await call('progress', { method: 'PUT', cookie, body: { progress, revision }, status })
    if (status === 200) revision = data.revision
    return data
  }
  const full = fullProgress()
  assert.ok(Buffer.byteLength(JSON.stringify(full)) > 250 * 1024)
  await save(full)
  const bounds = progressBounds
  await save({
    ...sampleProgress, xp: bounds.xp, streak: bounds.streak, days: {
      ...days(bounds.days - 2, Date.UTC(2026, 0, 1)),
      [bounds.firstDay]: { xp: bounds.dayXp, lessons: bounds.dayLessons }, [bounds.lastDay]: { xp: 0, lessons: 0 },
    },
  })
  for (const [patch, key] of [
    [{ days: days(bounds.days + 1, Date.UTC(2026, 0, 1)) }, 'days'],
    [{ days: { '1969-12-31': { xp: 1, lessons: 1 } } }, 'days'],
    [{ days: { '2200-01-01': { xp: 1, lessons: 1 } } }, 'days'],
    [{ days: { '2027-01-04': { xp: bounds.dayXp + 1, lessons: 1 } } }, 'days'],
    [{ days: { '2027-01-04': { xp: 1, lessons: bounds.dayLessons + 1 } } }, 'days'],
    [{ xp: bounds.xp + 1 }, 'progress'],
    [{ streak: bounds.streak + 1 }, 'progress'],
    [{ name: 'x'.repeat(31) }, 'progress'],
    [{ name: ' '.repeat(5) }, 'progress'],
    [{ avatar: 'x'.repeat(33) }, 'progress'],
  ]) {
    const { error } = await save({ ...sampleProgress, ...patch }, 400)
    assert.equal(error, messages[key].de, JSON.stringify(patch).slice(0, 80))
  }
  await save({ ...full, notes: 'x'.repeat(260 * 1024) }, 413)
})

test('only the XP of the current and the next week is stored, also for older databases', async t => {
  const { call, register, dbPath, restart } = await fixture(t)
  const cookie = await register(credentials.username)
  const progress = { ...sampleProgress, days: { ...days(300, Date.UTC(2025, 0, 1)), ...sampleProgress.days } }
  await call('progress', { method: 'PUT', cookie, body: { progress, revision: 0 } })
  const db = new DatabaseSync(dbPath)
  t.after(() => db.close())
  const stored = () => JSON.parse(db.prepare('SELECT weeks FROM users').get().weeks)
  assert.deepEqual(stored(), { '2026-12-28': 46, '2027-01-04': 3 })
  // Earlier versions kept every week and published names unfiltered; a restart cleans both up.
  const old = { ...days(400, Date.UTC(2020, 0, 6), 7), '2026-12-28': 46, '2027-01-04': 3 }
  db.prepare('UPDATE users SET weeks = ?, name = ?, name_lower = NULL')
    .run(JSON.stringify(old), `Li${char(0x202e)}na${char(0x200b)}`)
  restart()
  assert.deepEqual(stored(), { '2026-12-28': 46, '2027-01-04': 3 })
  assert.deepEqual({ ...db.prepare('SELECT name, name_lower FROM users').get() }, { name: 'Lina', name_lower: 'lina' })
})

test('a database of the previous release is upgraded in place', async t => {
  const dir = mkdtempSync(join(tmpdir(), 'parlino-upgrade-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const dbPath = join(dir, 'parlino.sqlite')
  const old = new DatabaseSync(dbPath)
  // The tables as the previous release created them.
  old.exec(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE users (id INTEGER PRIMARY KEY, username TEXT NOT NULL UNIQUE COLLATE NOCASE, salt BLOB NOT NULL,
      password_hash BLOB NOT NULL, name TEXT, avatar TEXT NOT NULL DEFAULT 'fox', xp INTEGER NOT NULL DEFAULT 0,
      streak INTEGER NOT NULL DEFAULT 0, weeks TEXT NOT NULL DEFAULT '{}', revision INTEGER NOT NULL DEFAULT 0, progress TEXT);
    CREATE TABLE push_subscriptions (endpoint TEXT PRIMARY KEY, user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
      time TEXT NOT NULL, zone TEXT NOT NULL, lang TEXT NOT NULL, subject TEXT NOT NULL, practiced TEXT, sent TEXT,
      retry INTEGER, created INTEGER NOT NULL);
  `)
  const salt = Buffer.alloc(16, 1)
  const weeks = { ...days(400, Date.UTC(2019, 0, 7), 5), '2026-12-28': 46 }
  old.prepare('INSERT INTO users(username, salt, password_hash, name, xp, weeks, revision, progress) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
    .run('Lina_7', salt, await fastHash(credentials.password, salt), `${char(0x2067)}Lina`, 250, JSON.stringify(weeks), 3,
      JSON.stringify(sampleProgress))
  old.prepare("INSERT INTO push_subscriptions VALUES ('https://fcm.googleapis.com/fcm/send/x', 1, '18:00', 'Europe/Rome', 'it', 'https://a.example', NULL, NULL, NULL, 0)").run()
  old.close()

  const { call, register } = await fixture(t, { dbPath, hashPassword: fastHash })
  const cookie = (await call('login', { body: credentials })).cookie
  assert.deepEqual((await call('me', { cookie })).data, { user: { username: 'Lina_7' }, progress: sampleProgress, revision: 3 })
  const enzo = await register('Enzo')
  const lina = (await call('community', { cookie: enzo })).data.members.find(member => member.username === 'Lina_7')
  assert.deepEqual([lina.name, lina.weekXp], ['Lina', 46])
  const db = new DatabaseSync(dbPath, { readOnly: true })
  t.after(() => db.close())
  const columns = table => db.prepare('SELECT name FROM pragma_table_info(?)').all(table).map(column => column.name)
  assert.deepEqual(columns('users').slice(-3), ['name_lower', 'created', 'seen'])
  assert.equal(columns('push_subscriptions').at(-1), 'failing')
  assert.deepEqual(JSON.parse(db.prepare("SELECT weeks FROM users WHERE username = 'Lina_7'").get().weeks), { '2026-12-28': 46 })
})

test('the ranking lists 50 matches plus the caller and followed accounts, ranked in SQL', async t => {
  const { call, register, dbPath, now } = await fixture(t, { hashPassword: fastHash })
  const lina = await register('Lina')
  const db = new DatabaseSync(dbPath)
  t.after(() => db.close())
  const week = localWeek(now())
  const insert = db.prepare(`
    INSERT INTO users(username, salt, password_hash, name, name_lower, xp, weeks) VALUES (?, ?, ?, ?, ?, ?, ?)
  `)
  const username = i => `u${String(i).padStart(3, '0')}`
  for (let i = 0; i < 120; i++) {
    insert.run(username(i), Buffer.alloc(16), Buffer.alloc(32), `Learner ${i}`, `learner ${i}`, i,
      JSON.stringify(i % 3 ? { [week]: i } : {}))
  }
  await call('follow', { cookie: lina, body: { username: 'u000', following: true } })
  const board = async q => (await call(`community?q=${encodeURIComponent(q)}`, { cookie: lina })).data.members
  const top = Array.from({ length: 120 }, (_, i) => i).filter(i => i % 3).reverse().slice(0, 50).map(username)
  const members = await board('')
  assert.deepEqual(members.map(member => member.username), [...top, 'Lina', 'u000'])
  assert.deepEqual(members[0], {
    username: 'u119', name: 'Learner 119', avatar: 'fox', xp: 119, streak: 0, weekXp: 119, following: false,
  })
  assert.equal(members.at(-1).following, true)
  // Matches: weekly XP first (multiples of 3 have none), then total XP; then the caller and follows.
  assert.deepEqual((await board('LEARNER 11')).map(member => member.username),
    ['u119', 'u118', 'u116', 'u115', 'u113', 'u112', 'u110', 'u011', 'u117', 'u114', 'u111', 'Lina', 'u000'])
  assert.deepEqual((await board('%')).map(member => member.username), ['Lina', 'u000'])
  // Names are searched in Unicode lower case.
  await call('progress', { method: 'PUT', cookie: lina, body: { progress: { ...sampleProgress, name: 'Dörte Ölbaum' }, revision: 0 } })
  assert.deepEqual((await board('ÖLB')).map(member => member.name), ['Dörte Ölbaum', 'Learner 0'])
})

test('each account can save its progress 60 times a minute', async t => {
  const { call, register, advance } = await fixture(t, { hashPassword: fastHash })
  const lina = await register('Lina')
  const enzo = await register('Enzo')
  const save = (cookie, revision, status) =>
    call('progress', { method: 'PUT', cookie, body: { progress: sampleProgress, revision }, status })
  for (let revision = 0; revision < 60; revision++) await save(lina, revision)
  const limited = await save(lina, 60, 429)
  assert.equal(limited.data.error, messages.tooMany.de)
  assert.ok(Number(limited.headers.get('retry-after')) > 0)
  await save(enzo, 0)
  advance(60_000)
  await save(lina, 60)
})

test('names and avatars others see drop invisible and bidirectional characters', async t => {
  const { call, register } = await fixture(t)
  const lina = await register('Lina_7')
  const enzo = await register('Enzo')
  const spoof = `Li${char(0x200b)}na${char(0x202e)}${char(0x2066)} `
  await call('progress', {
    method: 'PUT', cookie: lina, body: { progress: { ...sampleProgress, name: spoof, avatar: `${char(0x202e)}🦊` }, revision: 0 },
  })
  await call('progress', {
    method: 'PUT', cookie: enzo, body: { progress: { ...sampleProgress, name: char(0x3164), avatar: char(0x200b) }, revision: 0 },
  })
  const visible = async () => Object.fromEntries((await call('community', { cookie: lina })).data.members
    .map(member => [member.username, [member.name, member.avatar]]))
  assert.deepEqual(await visible(), { Lina_7: ['Lina', '🦊'], Enzo: ['Enzo', 'fox'] })
  // The learner's own snapshot is returned as sent, so no device ever fails to synchronise.
  assert.equal((await call('me', { cookie: lina })).data.progress.name, spoof)
  // Emoji sequences keep their joiners.
  const coder = `Ana ${char(0x1f469, 0x200d, 0x1f4bb)}`
  await call('progress', { method: 'PUT', cookie: lina, body: { progress: { ...sampleProgress, name: coder }, revision: 1 } })
  assert.deepEqual((await visible()).Lina_7, [coder, '🦊'])
})
