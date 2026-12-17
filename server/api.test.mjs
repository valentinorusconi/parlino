import assert from 'node:assert/strict'
import { once } from 'node:events'
import { request } from 'node:http'
import { test } from 'node:test'
import { credentials, firstLogin, fixture } from './testing.mjs'

test('Connect falls through only outside /api and rejects cross-origin requests', async t => {
  const { origin, call } = await fixture(t)
  assert.equal(await (await fetch(`${origin}/apiary`)).text(), 'Vite')
  assert.equal(await (await fetch(`${origin}/`)).text(), 'Vite')
  assert.deepEqual((await call('me')).data, { user: null })
  await call('missing', { status: 404 })
  await call('register', { status: 405 })
  await call('me', { headers: { Origin: 'null' }, status: 403 })
  await call('register', { body: credentials, headers: { Origin: `${origin}.invalid` }, status: 403 })
  await call('register', { body: credentials, headers: { 'Sec-Fetch-Site': 'same-site' }, status: 403 })
  await call('register', { body: credentials, headers: { Origin: origin } })
})

test('sessions are device-specific, rotated on login, revocable and expire', async t => {
  const { call, advance } = await fixture(t)
  const a = await call('register', { body: credentials })
  assert.deepEqual(a.data, firstLogin)
  assert.match(a.setCookie, /HttpOnly/i)
  assert.match(a.setCookie, /SameSite=Strict/i)
  assert.deepEqual((await call('me', { cookie: a.cookie })).data, firstLogin)
  const lower = { ...credentials, username: 'lina_7' }
  await call('register', { body: lower, status: 409 })
  const wrong = await call('login', { body: { ...lower, password: 'incorrect' }, status: 401 })
  const absent = await call('login', { body: { ...lower, username: 'Nobody' }, status: 401 })
  assert.deepEqual(wrong.data, absent.data)
  const b = await call('login', { body: lower })
  assert.deepEqual(b.data, firstLogin)
  assert.notEqual(a.cookie, b.cookie)
  const c = await call('login', { body: credentials, cookie: a.cookie })
  assert.notEqual(a.cookie, c.cookie)
  assert.deepEqual((await call('me', { cookie: a.cookie })).data, { user: null })
  const logout = await call('logout', { method: 'POST', cookie: b.cookie })
  assert.deepEqual(logout.data, { ok: true })
  assert.match(logout.setCookie, /Max-Age=0/)
  assert.deepEqual((await call('me', { cookie: b.cookie })).data, { user: null })
  assert.deepEqual((await call('me', { cookie: c.cookie })).data, firstLogin)
  advance(31 * 86_400_000)
  assert.deepEqual((await call('me', { cookie: c.cookie })).data, { user: null })
  await call('logout', { body: {} })
})

test('secure-cookie mode checks HTTPS origins and uses a __Host- cookie', async t => {
  const { origin, call } = await fixture(t, { secureCookies: true })
  await call('me', { headers: { Origin: origin }, status: 403 })
  const headers = { Origin: origin.replace('http:', 'https:') }
  const { setCookie, cookie, headers: response } = await call('register', { body: credentials, headers })
  const [session, legacy] = response.getSetCookie()
  assert.match(session, /^__Host-parlino_session=[\w-]{43}; Path=\/; Max-Age=2592000; HttpOnly; SameSite=Strict; Secure$/)
  assert.equal(legacy, 'parlino_session=; Path=/api; Max-Age=0; HttpOnly; SameSite=Strict; Secure')
  assert.doesNotMatch(setCookie, /Domain=/i)
  assert.deepEqual((await call('me', { headers, cookie })).data, firstLogin)
  // The cookie name of earlier versions no longer signs anyone in over HTTPS.
  const token = cookie.split('=')[1]
  assert.deepEqual((await call('me', { headers, cookie: `parlino_session=${token}` })).data, { user: null })
  assert.deepEqual((await call('me', { headers, cookie: `parlino_session=${token}; ${cookie}` })).data, firstLogin)
  const logout = await call('logout', { method: 'POST', headers, cookie })
  assert.match(logout.headers.getSetCookie()[0], /^__Host-parlino_session=; Path=\/; Max-Age=0;/)
})

test('requests with two session cookies are refused', async t => {
  for (const secureCookies of [false, true]) {
    const { origin, call, register } = await fixture(t, { secureCookies })
    const headers = secureCookies ? { Origin: origin.replace('http:', 'https:') } : {}
    const name = secureCookies ? '__Host-parlino_session' : 'parlino_session'
    const cookie = secureCookies
      ? (await call('register', { body: credentials, headers })).cookie
      : await register(credentials.username)
    const other = `${name}=${'b'.repeat(43)}`
    for (const pair of [`${cookie}; ${other}`, `${other}; ${cookie}`, `${cookie}; ${cookie}`]) {
      const { data } = await call('me', { headers: { ...headers, 'Accept-Language': 'en' }, cookie: pair, status: 400 })
      assert.equal(data.error, 'Your browser sent more than one session cookie. Please delete this site’s cookies and sign in again.')
    }
    assert.deepEqual((await call('me', { headers, cookie })).data, firstLogin)
  }
})

test('JSON, credential and request-size limits are enforced before hashing', async t => {
  const { call } = await fixture(t)
  await call('register', { body: '{', status: 400 })
  await call('register', { body: [], status: 400 })
  await call('login', { body: credentials, headers: { 'Content-Type': 'text/plain' }, status: 415 })
  await call('register', { body: 'x'.repeat(4097), status: 413 })
  for (const username of ['ab', 'a'.repeat(25), 'Mia!', 'bad name', 123]) {
    await call('register', { body: { ...credentials, username }, status: 400 })
  }
  for (const password of [null, '1234567', '        ', 'a'.repeat(129)]) {
    await call('register', { body: { ...credentials, password }, status: 400 })
  }
})

test('auth throttling ignores client-supplied proxy addresses and recovers', async t => {
  const { call, advance } = await fixture(t)
  for (let i = 0; i < 20; i++) {
    await call('login', { body: {}, status: 400, headers: { 'X-Forwarded-For': `10.0.0.${i}` } })
  }
  await call('login', { body: credentials, status: 429 })
  await call('me')
  advance(60_000)
  await call('register', { body: credentials })
})

test('a disconnected client mid-upload leaves the API available', async t => {
  const { origin, call, server } = await fixture(t)
  const incoming = once(server, 'request')
  const req = request(`${origin}/api/register`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'Content-Length': 200 },
  })
  req.on('error', () => {})
  req.write('{')
  const [upload] = await incoming
  const aborted = once(upload, 'aborted')
  req.destroy()
  await aborted
  assert.deepEqual((await call('me')).data, { user: null })
})

test('chunked uploads cannot bypass the size limit', async t => {
  const { origin } = await fixture(t)
  const req = request(`${origin}/api/login`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
  })
  const result = once(req, 'response')
  req.write('a'.repeat(4096))
  req.end('b')
  const [response] = await result
  response.resume()
  assert.equal(response.statusCode, 413)
})

const progress = {
  name: 'Lina', avatar: '🦊', xp: 250, streak: 4,
  days: {
    '2026-12-27': { xp: 201, lessons: 6 },
    '2026-12-28': { xp: 18, lessons: 1 },
    '2027-01-03': { xp: 28, lessons: 2, mistakes: 3 },
    '2027-01-04': { xp: 3, lessons: 1 },
  },
  review: { 'a:0': { due: 2222222 } }, futureExtension: [false, 'Ciao!'],
}

test('guest access to saved state, friends and rankings requires authentication', async t => {
  const { call } = await fixture(t)
  await call('community', { status: 401 })
  await call('follow', { body: { username: 'Lina', following: true }, status: 401 })
  await call('cheer', { body: { username: 'Lina' }, status: 401 })
  await call('progress', { method: 'PUT', body: { progress, revision: 0 }, status: 401 })
})

test('saved state survives re-opening SQLite and stale devices cannot overwrite it', async t => {
  const { call, register, restart } = await fixture(t)
  const a = await register(credentials.username)
  const b = (await call('login', { body: credentials })).cookie
  const other = await register('Giulio')
  const write = { method: 'PUT', body: { progress, revision: 0 } }
  assert.deepEqual((await call('progress', { ...write, cookie: a })).data, { revision: 1 })
  restart()
  await call('progress', {
    method: 'PUT', body: { progress: { ...progress, name: 'Old' }, revision: 0 }, cookie: b, status: 409,
  })
  const saved = { ...firstLogin, progress, revision: 1 }
  assert.deepEqual((await call('me', { cookie: b })).data, saved)
  assert.deepEqual((await call('login', { body: credentials })).data, saved)
  assert.equal((await call('me', { cookie: other })).data.progress, null)
  assert.deepEqual((await call('progress', { ...write, cookie: other })).data, { revision: 1 })
  assert.deepEqual((await call('progress', {
    cookie: b, method: 'PUT', body: { progress, revision: 1 },
  })).data, { revision: 2 })
})

test('invalid progress and credentials in learning state never advance the revision', async t => {
  const { call, register } = await fixture(t)
  const cookie = await register(credentials.username)
  const reject = (body, status = 400) => call('progress', { method: 'PUT', cookie, body, status })
  for (const revision of [-1, 0.1, '0', null, undefined]) await reject({ progress, revision })
  for (const patch of [
    { xp: -1 }, { xp: 1.5 }, { streak: '4' }, { name: [] }, { avatar: null },
    { days: [] }, { days: { '2026-02-29': { xp: 1, lessons: 1 } } },
    { days: { '2026-03-01': { xp: 1 } } }, { auth: credentials },
  ]) await reject({ progress: { ...progress, ...patch }, revision: 0 })
  await reject({ progress: { ...progress, extra: 'a'.repeat(1024 * 1024) }, revision: 0 }, 413)
  const deep = '['.repeat(5000) + '0' + ']'.repeat(5000)
  await reject(JSON.stringify({ progress, revision: 0 }).replace('"Ciao!"', deep))
  assert.deepEqual((await call('me', { cookie })).data, firstLogin)
})

test('weekly leaderboard, literal search, follows and cheers use local calendar weeks', async t => {
  const { call, register, advance } = await fixture(t)
  const a = await register('Lina')
  const b = await register('Enzo')
  await register('Giulia')
  const d = await register('Dora')
  await call('progress', { method: 'PUT', cookie: a, body: { progress, revision: 0 } })
  await call('progress', {
    method: 'PUT', cookie: d, body: {
      progress: { ...progress, name: 'Dörte', days: { '2027-01-01': { xp: 48, lessons: 3 } }, xp: 48 },
      revision: 0,
    },
  })
  const community = async (cookie, q = '') =>
    (await call(`community?q=${encodeURIComponent(q)}`, { cookie })).data
  const follow = (following, status = 200) =>
    call('follow', { cookie: a, body: { username: 'ENZO', following }, status })
  await follow('yes', 400)
  await call('follow', { cookie: a, body: { username: 'Lina', following: true }, status: 400 })
  await call('cheer', { cookie: b, body: { username: 'enzo' }, status: 400 })
  await call('cheer', { cookie: a, body: { username: 'Unknown' }, status: 404 })
  for (let i = 0; i < 2; i++) {
    assert.deepEqual((await follow(true)).data, { ok: true })
    assert.deepEqual((await call('cheer', { cookie: a, body: { username: 'Enzo' } })).data, { ok: true })
  }
  const lina = await community(a)
  assert.deepEqual(lina.members.map(m => m.username), ['Dora', 'Lina', 'Enzo', 'Giulia'])
  assert.deepEqual(lina.members[1], {
    username: 'Lina', name: 'Lina', avatar: '🦊', xp: 250, weekXp: 46, streak: 4, following: false,
  })
  assert.equal(lina.members[2].following, true)
  assert.deepEqual(lina.cheered, ['Enzo'])
  assert.deepEqual(lina.cheers, [])
  assert.deepEqual((await community(a, 'DÖR')).members.map(m => m.username), ['Dora', 'Lina', 'Enzo'])
  assert.deepEqual((await community(a, '%')).members.map(m => m.username), ['Lina', 'Enzo'])
  assert.equal((await community(b)).followers, 1)
  assert.deepEqual((await community(b)).cheers, ['Lina'])

  advance(60_000)
  const monday = await community(a)
  assert.equal(monday.members[0].username, 'Lina')
  assert.equal(monday.members[0].weekXp, 3)
  assert.deepEqual(monday.cheered, [])
  assert.deepEqual((await community(b)).cheers, [])
  await call('cheer', { cookie: a, body: { username: 'Enzo' } })
  assert.deepEqual((await community(b)).cheers, ['Lina'])
  await follow(false)
  assert.equal((await community(b)).followers, 0)
  assert.deepEqual((await community(a, 'giu')).members.map(m => m.username), ['Lina', 'Giulia'])
})
