// Shared helpers for the node:test suites in this directory.
import assert from 'node:assert/strict'
import { createHash, generateKeyPairSync, randomBytes } from 'node:crypto'
import { once } from 'node:events'
import { mkdtempSync, rmSync } from 'node:fs'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createApi } from './api.mjs'

export const credentials = { username: 'Lina_7', password: 'il caffè ☕' }
export const firstLogin = { user: { username: 'Lina_7' }, progress: null, revision: 0 }

export const sampleReport = {
  course: 'de-it',
  exercise: 'greetings-1:3',
  reason: 'accept',
  prompt: 'Übersetze: „Guten Morgen!“',
  expected: 'Buongiorno!',
  answer: 'Buon giorno!',
  comment: '',
}

/** A valid progress snapshot; the server only checks the public fields and `days`. */
export const sampleProgress = {
  name: 'Lina', avatar: '🦊', xp: 250, streak: 4,
  days: {
    '2026-12-27': { xp: 201, lessons: 6 },
    '2026-12-28': { xp: 18, lessons: 1 },
    '2027-01-03': { xp: 28, lessons: 2, mistakes: 3 },
    '2027-01-04': { xp: 3, lessons: 1 },
  },
  review: { 'a:0': { due: 2222222 } }, futureExtension: [false, 'Ciao!'],
}

/** A cheap stand-in for scrypt, for tests that create many accounts. */
export async function fastHash(password, salt) {
  return createHash('sha256').update(salt).update(password).digest()
}

/** The JSON of a browser PushSubscription with real P-256 and auth keys. */
export function pushSubscription(endpoint) {
  const { x, y } = generateKeyPairSync('ec', { namedCurve: 'P-256' }).publicKey.export({ format: 'jwk' })
  const p256dh = Buffer.concat([Buffer.from([4]), Buffer.from(x, 'base64url'), Buffer.from(y, 'base64url')])
  return {
    endpoint,
    expirationTime: null,
    keys: { p256dh: p256dh.toString('base64url'), auth: randomBytes(16).toString('base64url') },
  }
}

/** A loopback server around a fresh API with a temporary database and a settable clock. */
export async function fixture(t, options = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'parlino-api-'))
  const dbPath = join(dir, 'data', 'test.sqlite')
  let time = new Date(2027, 0, 3, 23, 59).getTime() // Sunday, local time
  const logs = []
  const sleeps = []
  // Explicit defaults keep the tests independent of the environment. Delays after wrong
  // passwords are recorded instead of waited for.
  const settings = {
    dbPath, now: () => time, secureCookies: false, trustProxy: false, vapidSubject: '',
    registration: 'open', maxUsers: 1000, reminderInterval: 0, log: message => logs.push(message),
    sleep: async ms => { sleeps.push(ms) }, ...options,
  }
  let api = createApi(settings)
  const server = createServer((req, res) => api(req, res, () => res.end('Vite')))
  t.after(async () => {
    await new Promise(resolve => server.close(resolve))
    api.close()
    rmSync(dir, { recursive: true, force: true })
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const origin = `http://127.0.0.1:${server.address().port}`

  async function call(path, { body, cookie, method, status = 200, headers } = {}) {
    const response = await fetch(`${origin}/api/${path}`, {
      method: method ?? (body === undefined ? 'GET' : 'POST'),
      headers: {
        ...(cookie && { cookie }),
        ...(body !== undefined && { 'Content-Type': 'application/json' }),
        ...headers,
      },
      body: typeof body === 'string' ? body : JSON.stringify(body),
    })
    assert.match(response.headers.get('content-type'), /^application\/json/)
    assert.equal(response.headers.get('cache-control'), 'no-store')
    const data = await response.json()
    // `status: null` accepts any status, for races with mixed outcomes.
    if (status !== null) assert.equal(response.status, status, `${path}: ${JSON.stringify(data).slice(0, 160)}`)
    if (response.status >= 400) {
      assert.deepEqual(Object.keys(data), ['error'])
      assert.equal(typeof data.error, 'string')
      assert.ok(data.error.length > 0)
    }
    const setCookie = response.headers.get('set-cookie')
    return {
      data, status: response.status, setCookie, cookie: setCookie?.split(';')[0], headers: response.headers,
    }
  }

  async function register(username, password = credentials.password) {
    return (await call('register', { body: { username, password } })).cookie
  }

  return {
    call,
    origin,
    register,
    server,
    dbPath,
    logs,
    sleeps,
    now: () => time,
    advance: ms => { time += ms },
    setTime: value => { time = typeof value === 'number' ? value : value.getTime() },
    restart() {
      api.close()
      api = createApi(settings)
    },
    close: () => api.close(),
    remind: () => api.remind(),
  }
}
