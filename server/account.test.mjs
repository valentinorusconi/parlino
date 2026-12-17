import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { test } from 'node:test'
import { createApi, hashPassword, hashingSlots } from './api.mjs'
import { messages } from './i18n.mjs'
import { credentials, fastHash, fixture, pushSubscription, sampleReport } from './testing.mjs'

const fresh = 'nuova password 🍕'
const reminder = { time: '18:00', zone: 'Europe/Berlin', lang: 'de' }

test('changing the password checks the current one and signs out all other devices', async t => {
  const { call, register } = await fixture(t)
  const a = await register(credentials.username)
  const b = (await call('login', { body: credentials })).cookie
  const c = (await call('login', { body: credentials })).cookie
  const change = (cookie, body, status = 200, headers) => call('password', { cookie, body, status, headers })

  await change(undefined, { current: credentials.password, password: fresh }, 401)
  for (const body of [
    {}, { current: credentials.password }, { current: credentials.password, password: 'kurz' },
    { current: credentials.password, password: ' '.repeat(8) }, { current: 'x', password: fresh },
    { current: credentials.password, password: 'a'.repeat(129) },
  ]) await change(a, body, 400)
  const wrong = await change(a, { current: 'falsches Passwort', password: fresh }, 401)
  assert.equal(wrong.data.error, 'Das aktuelle Passwort ist falsch.')
  const english = await change(a, { current: 'wrong password', password: fresh }, 401, { 'Accept-Language': 'en' })
  assert.equal(english.data.error, 'The current password is incorrect.')
  assert.equal((await call('me', { cookie: b })).data.user.username, 'Lina_7')

  const changed = await change(a, { current: credentials.password, password: fresh })
  assert.deepEqual(changed.data, { ok: true })
  assert.equal(changed.setCookie, null, 'this browser keeps its session cookie')
  assert.equal((await call('me', { cookie: a })).data.user.username, 'Lina_7')
  assert.deepEqual((await call('me', { cookie: b })).data, { user: null })
  assert.deepEqual((await call('me', { cookie: c })).data, { user: null })
  await call('login', { body: credentials, status: 401 })
  const d = (await call('login', { body: { ...credentials, password: fresh } })).cookie
  await change(a, { current: credentials.password, password: credentials.password }, 401)
  // Changing it again keeps only the calling session.
  await change(d, { current: fresh, password: credentials.password })
  assert.deepEqual((await call('me', { cookie: a })).data, { user: null })
  assert.equal((await call('me', { cookie: d })).data.user.username, 'Lina_7')
})

test('password changes and deletion share the login throttle', async t => {
  const { call, register, advance } = await fixture(t)
  const cookie = await register('Enzo')
  for (let i = 0; i < 19; i++) await call(i % 2 ? 'password' : 'delete', { body: {}, status: 401 })
  const body = { current: credentials.password, password: fresh }
  const limited = await call('password', { cookie, body, status: 429 })
  assert.ok(Number(limited.headers.get('retry-after')) > 0)
  await call('delete', { cookie, body: { password: credentials.password }, status: 429 })
  await call('login', { body: { ...credentials, username: 'Enzo' }, status: 429 })
  assert.equal((await call('me', { cookie })).data.user.username, 'Enzo')
  advance(60_000)
  await call('password', { cookie, body })
})

test('only a few password checks run at the same time', async t => {
  const { call, register } = await fixture(t)
  const cookie = await register('Enzo')
  const results = await Promise.all(Array.from({ length: 10 }, () =>
    call('delete', { cookie, body: { password: 'falsches Passwort' }, status: null })))
  const statuses = results.map(result => result.status)
  assert.ok(hashingSlots >= 1 && hashingSlots <= 4)
  assert.ok(statuses.filter(status => status === 401).length >= hashingSlots, statuses.join())
  assert.ok(statuses.includes(429), statuses.join())
  for (const { status, data } of results) {
    assert.equal(data.error, status === 429 ? messages.busy.de : messages.wrongPassword.de)
  }
  assert.equal((await call('me', { cookie })).data.user.username, 'Enzo')
})

test('deleting an account removes everything that references it, including its reports', async t => {
  const { call, register, dbPath } = await fixture(t)
  const lina = await register(credentials.username)
  const other = (await call('login', { body: credentials })).cookie
  const enzo = await register('Enzo')
  const giulia = await register('Giulia')
  await call('follow', { cookie: lina, body: { username: 'Enzo', following: true } })
  await call('follow', { cookie: enzo, body: { username: 'Lina_7', following: true } })
  await call('follow', { cookie: giulia, body: { username: 'Enzo', following: true } })
  await call('cheer', { cookie: lina, body: { username: 'Enzo' } })
  await call('cheer', { cookie: enzo, body: { username: 'Lina_7' } })
  const linked = pushSubscription('https://fcm.googleapis.com/fcm/send/lina')
  const guest = pushSubscription('https://fcm.googleapis.com/fcm/send/guest')
  await call('push/subscribe', { cookie: lina, body: { subscription: linked, ...reminder } })
  await call('push/subscribe', { body: { subscription: guest, ...reminder } })
  await call('report', { cookie: lina, body: { ...sampleReport, comment: 'von Lina' } })
  await call('report', { body: { ...sampleReport, comment: 'vom Gast' } })
  const db = new DatabaseSync(dbPath, { readOnly: true })
  t.after(() => db.close())
  const { id } = db.prepare('SELECT id FROM users WHERE username = ?').get('Lina_7')
  assert.equal(db.prepare('SELECT user_id FROM push_subscriptions WHERE endpoint = ?').get(linked.endpoint).user_id, id)

  await call('delete', { body: { password: credentials.password }, status: 401 })
  await call('delete', { cookie: lina, body: {}, status: 400 })
  const wrong = await call('delete', {
    cookie: lina, body: { password: 'falsches Passwort' }, status: 401, headers: { 'Accept-Language': 'it' },
  })
  assert.equal(wrong.data.error, 'La password è errata.')
  assert.equal((await call('me', { cookie: lina })).data.user.username, 'Lina_7')

  const deleted = await call('delete', { cookie: lina, body: { password: credentials.password } })
  assert.deepEqual(deleted.data, { ok: true })
  assert.match(deleted.setCookie, /^parlino_session=; Path=\/api; Max-Age=0; HttpOnly; SameSite=Strict$/)
  for (const cookie of [lina, other]) assert.deepEqual((await call('me', { cookie })).data, { user: null })
  await call('login', { body: credentials, status: 401 })
  const board = (await call('community', { cookie: enzo })).data
  assert.deepEqual(board.members.map(member => member.username), ['Enzo', 'Giulia'])
  assert.equal(board.followers, 1)
  assert.deepEqual([board.cheers, board.cheered], [[], []])

  const count = (sql, ...params) => db.prepare(`SELECT count(*) AS n FROM ${sql}`).get(...params).n
  assert.equal(count('users WHERE id = ?', id), 0)
  assert.equal(count('sessions WHERE user_id = ?', id), 0)
  assert.equal(count('sessions'), 2)
  assert.equal(count('follows WHERE follower = ? OR target = ?', id, id), 0)
  assert.equal(count('follows'), 1)
  assert.equal(count('cheers'), 0)
  assert.deepEqual(db.prepare('SELECT endpoint FROM push_subscriptions').all().map(row => row.endpoint), [guest.endpoint])
  // A report's comment is the learner's own text: it goes with the account. Guest reports stay.
  assert.deepEqual(db.prepare('SELECT user_id, comment, prompt FROM reports ORDER BY id').all().map(row => ({ ...row })), [
    { user_id: null, comment: 'vom Gast', prompt: sampleReport.prompt },
  ])
  // The username can be registered again; nothing of the old account comes back.
  const again = await register(credentials.username)
  assert.deepEqual((await call('me', { cookie: again })).data, {
    user: { username: 'Lina_7' }, progress: null, revision: 0,
  })
  assert.equal((await call('community', { cookie: enzo })).data.followers, 1)
})

/** Password hashing that pauses chosen calls until the test releases them. */
function gatedHash() {
  const holds = []
  async function hash(password, salt) {
    const hold = holds.find(item => item.password === password && !item.taken)
    if (hold) {
      hold.taken = true
      hold.arrive()
      await hold.released
    }
    return hashPassword(password, salt)
  }
  /** Pauses the next derivation of `password`. */
  function holdNext(password) {
    const hold = { password, taken: false }
    hold.reached = new Promise(resolve => { hold.arrive = resolve })
    hold.released = new Promise(resolve => { hold.release = resolve })
    holds.push(hold)
    return hold
  }
  return { hash, holdNext }
}

test('a login with the old password that overlaps a password change gets no session', async t => {
  const gate = gatedHash()
  const { call, register } = await fixture(t, { hashPassword: gate.hash })
  const cookie = await register(credentials.username)
  // The change has checked the current password and is deriving the new key...
  const change = gate.holdNext(fresh)
  const changing = call('password', { cookie, body: { current: credentials.password, password: fresh } })
  await change.reached
  // ...when a login with the old password starts, then commits after the change.
  const login = gate.holdNext(credentials.password)
  const loggingIn = call('login', { body: credentials, status: null })
  await login.reached
  change.release()
  assert.deepEqual((await changing).data, { ok: true })
  login.release()
  const late = await loggingIn
  assert.equal(late.status, 401)
  assert.equal(late.data.error, messages.credentials.de)
  assert.equal(late.setCookie, null)
  await call('login', { body: credentials, status: 401 })
  await call('login', { body: { ...credentials, password: fresh } })
})

test('a login that overlaps the deletion of its account fails cleanly', async t => {
  const gate = gatedHash()
  const { call, register } = await fixture(t, { hashPassword: gate.hash })
  const cookie = await register(credentials.username)
  const login = gate.holdNext(credentials.password)
  const loggingIn = call('login', { body: credentials, status: null })
  await login.reached
  assert.deepEqual((await call('delete', { cookie, body: { password: credentials.password } })).data, { ok: true })
  login.release()
  const late = await loggingIn
  assert.equal(late.status, 401, 'not a 500 from the missing account')
  assert.equal(late.setCookie, null)
})

test('new passwords may not be common or equal to the username; sign-in stays lenient', async t => {
  const { call, register, dbPath } = await fixture(t)
  for (const password of ['password123', 'PASSWORT123', 'qwertzuiop', 'aaaaaaaa', '🍕'.repeat(8)]) {
    const { data } = await call('register', { body: { username: 'Pinocchio', password }, status: 400 })
    assert.equal(data.error, messages.commonPassword.de, password)
  }
  const same = await call('register', {
    body: { username: 'Pinocchio', password: 'PINOCCHIO' }, status: 400, headers: { 'Accept-Language': 'en' },
  })
  assert.equal(same.data.error, 'Your password cannot be your username.')
  const cookie = await register('Pinocchio')
  for (const [password, key] of [['iloveyou', 'commonPassword'], ['pinocchio', 'passwordUsername']]) {
    const { data } = await call('password', { cookie, body: { current: credentials.password, password }, status: 400 })
    assert.equal(data.error, messages[key].de)
  }
  // An account created before these rules still signs in with its common password.
  const db = new DatabaseSync(dbPath)
  t.after(() => db.close())
  const salt = Buffer.alloc(16, 7)
  db.prepare('INSERT INTO users(username, salt, password_hash) VALUES (?, ?, ?)')
    .run('Veteran', salt, await hashPassword('password123', salt))
  await call('login', { body: { username: 'Veteran', password: 'password123' } })
})

test('repeated wrong passwords slow down further checks for that name, without a lockout', async t => {
  const { call, register, sleeps, advance } = await fixture(t, { hashPassword: fastHash })
  const cookie = await register(credentials.username)
  const wrong = { ...credentials, password: 'falsches Passwort' }
  for (let i = 0; i < 3; i++) await call('login', { body: wrong, status: 401 })
  assert.deepEqual(sleeps, [])
  await call('login', { body: wrong, status: 401 })
  await call('login', { body: { ...wrong, username: 'lina_7' }, status: 401 })
  assert.deepEqual(sleeps, [500, 1000])
  // The right password still works after the delay and resets the count.
  await call('login', { body: credentials })
  assert.deepEqual(sleeps, [500, 1000, 2000])
  await call('login', { body: wrong, status: 401 })
  assert.equal(sleeps.length, 3)
  // Unknown names are slowed down the same way, so delays reveal nothing; others are unaffected.
  const unknown = { username: 'Nobody', password: 'irgendwas' }
  for (let i = 0; i < 4; i++) await call('login', { body: unknown, status: 401 })
  assert.deepEqual(sleeps.slice(3), [500])
  // Wrong current passwords count as well.
  for (let i = 0; i < 2; i++) {
    await call('password', { cookie, body: { current: 'falsches Passwort', password: fresh }, status: 401 })
  }
  await call('delete', { cookie, body: { password: 'falsches Passwort' }, status: 401 })
  assert.deepEqual(sleeps.slice(4), [500])
  // Failures are forgotten after 15 minutes.
  advance(15 * 60_000)
  await call('login', { body: unknown, status: 401 })
  assert.equal(sleeps.length, 5)
})

test('operators can close registration and cap the number of accounts', async t => {
  const closed = await fixture(t, { registration: 'closed' })
  const refused = await closed.call('register', { body: credentials, status: 403, headers: { 'Accept-Language': 'it' } })
  assert.equal(refused.data.error, messages.registrationClosed.it)

  const capped = await fixture(t, { maxUsers: 2, hashPassword: fastHash })
  await capped.register('Anna_1')
  const anna = await capped.register('Anna_2')
  const full = await capped.call('register', { body: { ...credentials, username: 'Anna_3' }, status: 503 })
  assert.equal(full.data.error, messages.accountsFull.de)
  await capped.call('delete', { cookie: anna, body: { password: credentials.password } })
  await capped.register('Anna_3')

  for (const settings of [{ registration: 'maybe' }, { maxUsers: 0 }, { maxUsers: 'many' }, { trustProxy: 'yes' }]) {
    assert.throws(() => createApi({ dbPath: ':memory:', ...settings }), /REGISTRATION|MAX_USERS|TRUST_PROXY/)
  }
})

test('each address can create 30 accounts an hour', async t => {
  const { call, advance } = await fixture(t, { hashPassword: fastHash })
  for (let i = 0; i < 30; i++) {
    // The password routes allow 20 requests a minute.
    if (i === 20) advance(60_000)
    await call('register', { body: { ...credentials, username: `User_${i}` } })
  }
  advance(60_000)
  const limited = await call('register', { body: { ...credentials, username: 'User_30' }, status: 429 })
  assert.equal(limited.data.error, messages.registrationLimit.de)
  assert.ok(Number(limited.headers.get('retry-after')) > 3000)
  advance(60 * 60_000)
  await call('register', { body: { ...credentials, username: 'User_30' } })
})

test('an account keeps its 20 newest sessions', async t => {
  const { call, register, advance } = await fixture(t, { hashPassword: fastHash })
  const cookies = [await register(credentials.username)]
  for (let i = 0; i < 20; i++) {
    if (i === 10) advance(60_000)
    cookies.push((await call('login', { body: credentials })).cookie)
  }
  assert.deepEqual((await call('me', { cookie: cookies[0] })).data, { user: null })
  for (const cookie of cookies.slice(1)) assert.equal((await call('me', { cookie })).data.user.username, 'Lina_7')
})
