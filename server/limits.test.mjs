import assert from 'node:assert/strict'
import { request } from 'node:http'
import { test } from 'node:test'
import { addressKey, clientAddress, createFailureDelays, createLimiter } from './limits.mjs'
import { credentials, fixture, sampleProgress, sampleReport } from './testing.mjs'

test('limiters count per key in fixed windows and make room instead of refusing new keys', () => {
  const limiter = createLimiter({ max: 2, window: 1000, size: 3 })
  assert.deepEqual([limiter.hit('a', 0), limiter.hit('a', 10), limiter.hit('a', 20)], [0, 0, 1])
  assert.equal(limiter.wait('a', 500), 1)
  assert.equal(limiter.wait('b', 500), 0, 'wait() does not count')
  assert.equal(limiter.hit('a', 1000), 0, 'a new window')
  // A full table evicts its oldest entry: a flood of new keys never locks out a newcomer.
  for (const key of ['b', 'c', 'd', 'e', 'f']) assert.equal(limiter.hit(key, 1100), 0)
  assert.equal(limiter.hit('a', 1100), 0, '"a" was evicted and starts over')
  // Expired entries are dropped first.
  const small = createLimiter({ max: 1, window: 100, size: 2 })
  small.hit('x', 0)
  small.hit('y', 50)
  assert.equal(small.hit('z', 120), 0)
  assert.equal(small.hit('y', 120), 1, '"y" is still counted')
})

test('rate-limit keys group IPv6 addresses by /64 and read IPv4-mapped addresses as IPv4', () => {
  const cases = {
    '192.0.2.1': '192.0.2.1',
    '::ffff:192.0.2.1': '192.0.2.1',
    '::FFFF:c000:0201': '192.0.2.1',
    '2001:db8:1:2:3:4:5:6': '2001:db8:1:2::/64',
    '2001:DB8:1:2::ffff': '2001:db8:1:2::/64',
    '2001:db8::1': '2001:db8:0:0::/64',
    'fe80::1%eth0': 'fe80:0:0:0::/64',
    '::1': '0:0:0:0::/64',
    '64:ff9b::192.0.2.1': '64:ff9b:0:0::/64',
    'unknown': 'unknown',
    '': 'unknown',
  }
  for (const [address, key] of Object.entries(cases)) assert.equal(addressKey(address), key, address)
  assert.equal(addressKey(undefined), 'unknown')
})

test('TRUST_PROXY counts proxies from the right of X-Forwarded-For', () => {
  const req = (forwarded, remoteAddress = '10.0.0.2') => ({
    headers: forwarded === undefined ? {} : { 'x-forwarded-for': forwarded }, socket: { remoteAddress },
  })
  assert.equal(clientAddress(req('198.51.100.7, 203.0.113.9'), 0), '10.0.0.2')
  assert.equal(clientAddress(req('198.51.100.7, 203.0.113.9'), 1), '203.0.113.9')
  assert.equal(clientAddress(req('1.1.1.1, 198.51.100.7, 203.0.113.9'), 2), '198.51.100.7')
  // With fewer entries the proxies replaced the header: its left-most entry is the client.
  assert.equal(clientAddress(req('198.51.100.7'), 2), '198.51.100.7')
  assert.equal(clientAddress(req('not an address'), 1), '10.0.0.2')
  assert.equal(clientAddress(req(undefined), 1), '10.0.0.2')
})

test('failure delays grow per name, are capped and expire', async () => {
  let time = 0
  const delays = createFailureDelays({ now: () => time, sleep: async () => {} })
  for (let i = 0; i < 3; i++) delays.failed('Lina')
  const steps = []
  for (let i = 0; i < 6; i++) {
    steps.push(delays.delay('LINA'))
    delays.failed('lina')
  }
  assert.deepEqual(steps, [500, 1000, 2000, 4000, 8000, 10_000])
  assert.equal(delays.delay('Enzo'), 0)
  time += 15 * 60_000
  assert.equal(delays.delay('Lina'), 0)
  delays.failed('Lina')
  assert.equal(delays.delay('Lina'), 0, 'counting starts over')
})

/** Sends the headers and the start of a large body, then waits for an early answer. */
function earlyAnswer(origin, path, { method = 'PUT', cookie } = {}) {
  return new Promise((resolve, reject) => {
    const req = request(`${origin}/api/${path}`, {
      method, headers: { 'Content-Type': 'application/json', 'Content-Length': 300_000, ...cookie && { Cookie: cookie } },
    })
    req.on('error', () => {})
    req.on('response', res => {
      res.resume()
      resolve([res.statusCode, res.headers.connection])
      req.destroy()
    })
    req.setTimeout(2000, () => reject(new Error('the server waited for the body')))
    req.write('{"progress":')
  })
}

test('requests that need a session are answered before their body is read', async t => {
  const { origin, call, register } = await fixture(t)
  assert.deepEqual(await earlyAnswer(origin, 'progress'), [401, 'close'])
  assert.deepEqual(await earlyAnswer(origin, 'progress', { cookie: `parlino_session=${'A'.repeat(43)}` }), [401, 'close'])
  assert.deepEqual(await earlyAnswer(origin, 'delete', { method: 'POST', cookie: `parlino_session=${'A'.repeat(43)}` }), [401, 'close'])
  // Signed in, progress may be large; other bodies stay small.
  const cookie = await register(credentials.username)
  const large = { ...sampleProgress, notes: 'x'.repeat(400 * 1024) }
  assert.deepEqual((await call('progress', { method: 'PUT', cookie, body: { progress: large, revision: 0 } })).data, { revision: 1 })
  const huge = { ...sampleProgress, notes: 'x'.repeat(520 * 1024) }
  await call('progress', { method: 'PUT', cookie, body: { progress: huge, revision: 1 }, status: 413 })
  await call('register', { body: { ...credentials, notes: 'x'.repeat(5 * 1024) }, status: 413 })
  // The server stays available.
  assert.deepEqual((await call('me')).data, { user: null })
})

test('rate limits share one quota per IPv6 /64 and per IPv4 address in either notation', async t => {
  const { call } = await fixture(t, { trustProxy: true })
  const from = address => ({ 'X-Forwarded-For': address })
  for (let i = 0; i < 20; i++) await call('report', { body: sampleReport, headers: from(`2001:db8:1:2::${i.toString(16)}`) })
  await call('report', { body: sampleReport, status: 429, headers: from('2001:db8:1:2:ffff:ffff:ffff:ffff') })
  await call('report', { body: sampleReport, headers: from('2001:db8:1:3::1') })
  for (let i = 0; i < 20; i++) await call('report', { body: sampleReport, headers: from(i % 2 ? '203.0.113.7' : '::ffff:203.0.113.7') })
  await call('report', { body: sampleReport, status: 429, headers: from('::ffff:cb00:7107') })
})

test('TRUST_PROXY=2 finds the visitor behind a CDN and Caddy', async t => {
  const { call } = await fixture(t, { trustProxy: 2 })
  const from = address => ({ 'X-Forwarded-For': address })
  for (let i = 0; i < 20; i++) {
    await call('report', { body: sampleReport, headers: from(`198.51.100.${i}, 192.0.2.1, 203.0.113.250`) })
  }
  await call('report', { body: sampleReport, status: 429, headers: from('192.0.2.1, 203.0.113.251') })
  await call('report', { body: sampleReport, headers: from('192.0.2.2, 203.0.113.250') })
  // A request that reached Caddy directly carries a single entry.
  await call('report', { body: sampleReport, headers: from('192.0.2.3') })
})
