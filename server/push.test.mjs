import assert from 'node:assert/strict'
import { createPublicKey, verify } from 'node:crypto'
import { once } from 'node:events'
import { createServer } from 'node:http'
import { DatabaseSync } from 'node:sqlite'
import { test } from 'node:test'
import { setTimeout as sleep } from 'node:timers/promises'
import { createApi } from './api.mjs'
import { messages } from './i18n.mjs'
import { credentials, fixture, pushSubscription } from './testing.mjs'

function publicKeyOf(key) {
  const point = Buffer.from(key, 'base64url')
  return createPublicKey({
    key: {
      kty: 'EC', crv: 'P-256',
      x: point.subarray(1, 33).toString('base64url'), y: point.subarray(33).toString('base64url'),
    },
    format: 'jwk',
  })
}

/** Checks a request the way a push service does (RFC 8030, RFC 8292). */
function verifyPush(request, { key, subject, now }) {
  assert.equal(request.method, 'POST')
  assert.equal(request.headers.ttl, '14400')
  assert.equal(request.headers.urgency, 'normal')
  assert.equal(request.headers.topic, 'reminder')
  assert.equal(request.headers['content-length'], '0')
  assert.equal(request.body.length, 0)
  const [, token, k] = /^vapid t=([\w-]+\.[\w-]+\.[\w-]+), k=([\w-]+)$/.exec(request.headers.authorization) ?? []
  assert.ok(token, `Authorization: ${request.headers.authorization}`)
  assert.equal(k, key)
  const [header, payload, signature] = token.split('.')
  assert.deepEqual(JSON.parse(Buffer.from(header, 'base64url')), { typ: 'JWT', alg: 'ES256' })
  const raw = Buffer.from(signature, 'base64url')
  assert.equal(raw.length, 64)
  const signed = Buffer.from(`${header}.${payload}`)
  assert.ok(verify('sha256', signed, { key: publicKeyOf(key), dsaEncoding: 'ieee-p1363' }, raw), 'JWT signature')
  const claims = JSON.parse(Buffer.from(payload, 'base64url'))
  assert.deepEqual(Object.keys(claims).sort(), ['aud', 'exp', 'sub'])
  assert.equal(claims.aud, `https://${request.host}`)
  assert.equal(claims.sub, subject)
  const ahead = claims.exp - now() / 1000
  assert.ok(ahead > 11 * 3600 && ahead <= 12 * 3600, `exp is ${ahead} s ahead`)
}

/**
 * A local stand-in for the browser push services. The injected fetch reroutes
 * https://<push host>/<path> here; every request is verified and recorded.
 */
async function pushService(t) {
  const requests = []
  const service = { context: null, requests, responses: new Map(), offline: new Set() }
  const server = createServer(async (req, res) => {
    const chunks = []
    for await (const chunk of req) chunks.push(chunk)
    const [, host, ...rest] = req.url.split('/')
    const request = { method: req.method, host, path: `/${rest.join('/')}`, headers: req.headers, body: Buffer.concat(chunks) }
    try {
      verifyPush(request, service.context)
      request.verified = true
    } catch (error) {
      request.verified = error
    }
    requests.push(request)
    const queue = service.responses.get(request.path) ?? [201]
    res.statusCode = request.verified !== true ? 403 : queue.length > 1 ? queue.shift() : queue[0]
    res.end()
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => new Promise(resolve => server.close(resolve)))
  const base = `http://127.0.0.1:${server.address().port}`
  service.fetch = async (url, init) => {
    const { host, pathname, search } = new URL(url)
    if (service.offline.has(pathname)) throw new TypeError('fetch failed')
    return fetch(`${base}/${host}${pathname}${search}`, init)
  }
  /** The verified paths received since the last call, sorted. */
  service.take = () => {
    const taken = requests.splice(0)
    for (const request of taken) if (request.verified !== true) throw request.verified
    return taken.map(request => request.path).sort()
  }
  return service
}

/** A fixture whose reminders go to a fake push service. */
async function reminders(t, options = {}) {
  const push = await pushService(t)
  const app = await fixture(t, { fetch: push.fetch, ...options })
  const { key } = (await app.call('push')).data
  push.context = { key, subject: options.vapidSubject || app.origin.replace('http:', 'https:'), now: app.now }
  const subscribe = (endpoint, time, zone, cookie) => app.call('push/subscribe', {
    cookie, body: { subscription: pushSubscription(endpoint), time, zone, lang: 'de' },
  })
  const at = async (iso, expected) => {
    app.setTime(Date.parse(iso))
    await app.remind()
    assert.deepEqual(push.take(), expected, iso)
  }
  return { ...app, push, subscribe, at }
}

test('the VAPID key is created on first start and served as an uncompressed P-256 point', async t => {
  const { call, restart } = await fixture(t)
  const { key } = (await call('push')).data
  assert.match(key, /^[\w-]{87}$/)
  const point = Buffer.from(key, 'base64url')
  assert.deepEqual([point.length, point[0]], [65, 4])
  assert.equal(publicKeyOf(key).asymmetricKeyDetails.namedCurve, 'prime256v1')
  await call('push', { method: 'POST', body: {}, status: 405 })
  restart()
  assert.equal((await call('push')).data.key, key)
  const other = await fixture(t)
  assert.notEqual((await other.call('push')).data.key, key)
})

test('subscriptions are validated and only accepted for the push services', async t => {
  const { call, register, dbPath, setTime, origin } = await fixture(t)
  setTime(Date.UTC(2027, 0, 4, 12))
  const db = new DatabaseSync(dbPath, { readOnly: true })
  t.after(() => db.close())
  const body = (endpoint, patch = {}) => ({
    subscription: pushSubscription(endpoint), time: '18:30', zone: 'Europe/Rome', lang: 'it', ...patch,
  })
  const reject = async (value, key, path = 'push/subscribe') => {
    const { data } = await call(path, { body: value, status: 400 })
    assert.equal(data.error, messages[key].de, JSON.stringify(value).slice(0, 160))
  }
  const fcm = 'https://fcm.googleapis.com/fcm/send/dXk2:APA91b'

  for (const endpoint of [
    'http://fcm.googleapis.com/fcm/send/a', 'https://example.com/push', 'https://fcm.googleapis.com.evil.example/a',
    'https://evilfcm.googleapis.com/a', 'https://user:secret@fcm.googleapis.com/a', 'https://fcm.googleapis.com:8443/a',
    'https://127.0.0.1/a', 'https://[::1]/a', 'ftp://fcm.googleapis.com/a', 'https://push.apple.com.example/a',
  ]) await reject(body(endpoint), 'pushService')
  for (const endpoint of [
    '', 'fcm.googleapis.com/a', 'https://fcm.googleapis.com/a b', 'https://fcm.googleapis.com/a\n',
    `https://fcm.googleapis.com/${'a'.repeat(2048)}`, 42,
  ]) await reject(body(endpoint), 'subscription')
  const { keys } = pushSubscription(fcm)
  const point = Buffer.from(keys.p256dh, 'base64url')
  for (const broken of [
    undefined, {}, { p256dh: keys.p256dh }, { ...keys, auth: 'short' }, { ...keys, auth: `${keys.auth}AAAA` },
    { ...keys, auth: 42 }, { ...keys, p256dh: keys.p256dh.slice(1) },
    { ...keys, p256dh: Buffer.concat([Buffer.from([4]), Buffer.alloc(64)]).toString('base64url') },
    { ...keys, p256dh: Buffer.concat([Buffer.from([2]), point.subarray(1, 33)]).toString('base64url') },
  ]) await reject({ ...body(fcm), subscription: { endpoint: fcm, keys: broken } }, 'subscription')
  await reject({ ...body(fcm), subscription: undefined }, 'subscription')
  await reject({ ...body(fcm), subscription: fcm }, 'subscription')
  for (const time of ['7:00', '24:00', '23:00', '23:59', '22:60', '18:30:00', '', 1830, null]) {
    await reject(body(fcm, { time }), 'reminderTime')
  }
  for (const zone of ['Mars/Base', '+01:00', 'Europe/Berlin ', '', 'a'.repeat(65), '../etc/passwd', 42, null]) {
    await reject(body(fcm, { zone }), 'timeZone')
  }
  for (const lang of ['fr', 'DE', '', null, undefined]) await reject(body(fcm, { lang }), 'language')
  assert.equal(db.prepare('SELECT count(*) AS n FROM push_subscriptions').get().n, 0)

  for (const endpoint of [
    fcm, 'https://android.googleapis.com/gcm/send/x', 'https://updates.push.services.mozilla.com/wpush/v2/gAAA',
    'https://wns2-par02p.notify.windows.com/w/?token=BQYAAAD%2bc', 'https://web.push.apple.com/QOx_9',
    'https://fcm.googleapis.com:443/fcm/send/default-port',
  ]) assert.deepEqual((await call('push/subscribe', { body: body(endpoint, { zone: 'europe/rome' }) })).data, { ok: true })
  const row = () => ({ ...db.prepare('SELECT * FROM push_subscriptions WHERE endpoint = ?').get(fcm) })
  assert.deepEqual(row(), {
    endpoint: fcm, user_id: null, time: '18:30', zone: 'Europe/Rome', lang: 'it',
    subject: origin.replace('http:', 'https:'), practiced: null, sent: null, retry: null, created: Date.UTC(2027, 0, 4, 12),
    failing: null,
  })

  // Upsert by endpoint; the latest sign-in state decides the account link.
  const cookie = await register(credentials.username)
  await call('push/subscribe', { cookie, body: body(fcm, { time: '07:15', zone: 'Asia/Tokyo', lang: 'en' }) })
  assert.deepEqual([row().time, row().zone, row().lang, row().user_id], ['07:15', 'Asia/Tokyo', 'en', 1])
  await call('push/subscribe', { body: body(fcm) })
  assert.equal(row().user_id, null)
  assert.equal(db.prepare('SELECT count(*) AS n FROM push_subscriptions').get().n, 6)

  // Practice days: real dates near today; the latest day is kept.
  for (const day of ['2027-02-30', '2027-1-4', '', 42, '2027-01-01', '2027-01-07']) {
    await reject({ endpoint: fcm, day }, 'day', 'push/practiced')
  }
  await reject({ endpoint: 42, day: '2027-01-04' }, 'subscription', 'push/practiced')
  for (const day of ['2027-01-05', '2027-01-04']) await call('push/practiced', { body: { endpoint: fcm, day } })
  assert.equal(row().practiced, '2027-01-05')
  await call('push/practiced', { body: { endpoint: fcm, day: '2027-01-06' } })
  assert.equal(row().practiced, '2027-01-06')
  await call('push/practiced', { body: { endpoint: 'https://fcm.googleapis.com/unknown', day: '2027-01-02' } })

  await reject({ endpoint: null }, 'subscription', 'push/unsubscribe')
  for (let i = 0; i < 2; i++) assert.deepEqual((await call('push/unsubscribe', { body: { endpoint: fcm } })).data, { ok: true })
  assert.equal(db.prepare('SELECT count(*) AS n FROM push_subscriptions').get().n, 5)
})

test('the number of subscriptions is capped', async t => {
  const { call } = await fixture(t, { maxSubscriptions: 2 })
  const body = name => ({
    subscription: pushSubscription(`https://fcm.googleapis.com/fcm/send/${name}`),
    time: '18:00', zone: 'Europe/Berlin', lang: 'de',
  })
  await call('push/subscribe', { body: body('a') })
  await call('push/subscribe', { body: body('b') })
  const full = await call('push/subscribe', { body: body('c'), status: 503, headers: { 'Accept-Language': 'en' } })
  assert.equal(full.data.error, messages.pushFull.en)
  await call('push/subscribe', { body: { ...body('a'), time: '19:00' } })
  await call('push/unsubscribe', { body: { endpoint: body('b').subscription.endpoint } })
  await call('push/subscribe', { body: body('c') })
})

test('reminders follow the local time, skip practised days and come at most once a day', async t => {
  const { call, logs, subscribe, at } = await reminders(t)
  const a = 'https://fcm.googleapis.com/fcm/send/a'
  const b = 'https://updates.push.services.mozilla.com/wpush/v2/b'
  const c = 'https://web.push.apple.com/c'
  const d = 'https://fcm.googleapis.com/fcm/send/d'
  await at('2027-01-04T16:00:00Z', [])
  await subscribe(a, '18:00', 'Europe/Berlin')
  await subscribe(b, '18:00', 'America/New_York')
  await subscribe(c, '18:00', 'Europe/Berlin')
  await call('push/practiced', { body: { endpoint: c, day: '2027-01-04' } })

  await at('2027-01-04T16:59:00Z', []) // 17:59 in Berlin
  await at('2027-01-04T17:00:00Z', ['/fcm/send/a']) // 18:00; c has practised today
  assert.equal(logs.at(-1), 'Parlino reminders: 1 sent, 0 removed, 0 failed')
  await at('2027-01-04T17:30:00Z', [])
  await subscribe(a, '18:45', 'Europe/Berlin') // A new time does not repeat today's reminder.
  await at('2027-01-04T17:50:00Z', [])
  await at('2027-01-04T23:00:00Z', ['/wpush/v2/b']) // 18:00 in New York, midnight in Berlin
  await at('2027-01-05T17:00:00Z', ['/c'])
  await at('2027-01-05T17:45:00Z', ['/fcm/send/a'])
  await call('push/practiced', { body: { endpoint: a, day: '2027-01-06' } })
  await at('2027-01-06T21:59:00Z', ['/c']) // 22:59 in Berlin; a has practised
  await subscribe(d, '22:30', 'Europe/Berlin')
  await at('2027-01-06T22:00:00Z', []) // 23:00 in Berlin: too late for d today
  await at('2027-01-06T23:30:00Z', ['/wpush/v2/b']) // 00:30 in Berlin, 18:30 in New York
  await at('2027-01-07T21:30:00Z', ['/c', '/fcm/send/a', '/fcm/send/d'])
  assert.equal(logs.at(-1), 'Parlino reminders: 3 sent, 0 removed, 0 failed')
})

test('gone subscriptions are deleted and temporary failures are retried after 30 minutes', async t => {
  const { push, logs, subscribe, at, dbPath } = await reminders(t)
  const db = new DatabaseSync(dbPath, { readOnly: true })
  t.after(() => db.close())
  for (const name of ['gone', 'missing', 'flaky', 'forbidden', 'offline', 'ok']) {
    await subscribe(`https://fcm.googleapis.com/fcm/send/${name}`, '08:00', 'Europe/Berlin')
  }
  push.responses.set('/fcm/send/gone', [410])
  push.responses.set('/fcm/send/missing', [404])
  push.responses.set('/fcm/send/flaky', [503, 201])
  push.responses.set('/fcm/send/forbidden', [403])
  push.offline.add('/fcm/send/offline')

  await at('2027-01-04T07:00:00Z', ['/fcm/send/flaky', '/fcm/send/forbidden', '/fcm/send/gone', '/fcm/send/missing', '/fcm/send/ok'])
  const summary = logs.at(-1)
  assert.match(summary, /^Parlino reminders: 1 sent, 2 removed, 3 failed \(/)
  for (const failure of ['fcm.googleapis.com 503 ×1', 'fcm.googleapis.com 403 ×1', 'fcm.googleapis.com network error ×1']) {
    assert.ok(summary.includes(failure), summary)
  }
  assert.doesNotMatch(summary, /send\//, 'endpoints are capability URLs and stay out of the log')
  const endpoints = () => db.prepare('SELECT endpoint FROM push_subscriptions ORDER BY endpoint').all()
    .map(row => row.endpoint.split('/').at(-1))
  assert.deepEqual(endpoints(), ['flaky', 'forbidden', 'offline', 'ok'])

  await at('2027-01-04T07:29:00Z', [])
  await at('2027-01-04T07:30:00Z', ['/fcm/send/flaky'])
  assert.equal(logs.at(-1), 'Parlino reminders: 1 sent, 0 removed, 1 failed (fcm.googleapis.com network error ×1)')
  await at('2027-01-04T07:45:00Z', [])
  push.offline.clear()
  await at('2027-01-04T08:00:00Z', ['/fcm/send/offline'])
  await at('2027-01-04T21:00:00Z', [])
  await at('2027-01-05T07:00:00Z', ['/fcm/send/flaky', '/fcm/send/forbidden', '/fcm/send/offline', '/fcm/send/ok'])
})

test('VAPID_SUBJECT replaces the request origin as JWT subject and must be a contact URL', async t => {
  const { subscribe, at } = await reminders(t, { vapidSubject: 'mailto:ops@example.com' })
  await subscribe('https://wns2-par02p.notify.windows.com/w/?token=BQYAAAD%2bc', '06:00', 'Asia/Tokyo')
  await subscribe('https://web.push.apple.com/QOx_9', '06:00', 'Asia/Tokyo')
  await at('2027-01-04T21:00:00Z', ['/QOx_9', '/w/?token=BQYAAAD%2bc']) // 06:00 in Tokyo
  for (const vapidSubject of ['ops@example.com', 'http://example.com', 'mailto:', 'https://']) {
    assert.throws(() => createApi({ dbPath: ':memory:', vapidSubject }), /VAPID_SUBJECT/)
  }
})

test('the scheduler only posts to allowed push hosts, whatever the database contains', async t => {
  const { subscribe, at, dbPath, push } = await reminders(t)
  await subscribe('https://fcm.googleapis.com/fcm/send/ok', '08:00', 'Europe/Berlin')
  const db = new DatabaseSync(dbPath)
  t.after(() => db.close())
  const plant = db.prepare(`
    INSERT INTO push_subscriptions(endpoint, time, zone, lang, subject, created)
    VALUES (?, '08:00', 'Europe/Berlin', 'de', 'https://parlino.test', 0)
  `)
  for (const endpoint of [
    'http://169.254.169.254/latest/meta-data', 'https://internal.example/hook', 'https://fcm.googleapis.com:8443/x',
    'https://user:pw@fcm.googleapis.com/x', 'not a url',
  ]) plant.run(endpoint)
  await at('2027-01-04T07:00:00Z', ['/fcm/send/ok'])
  assert.equal(push.requests.length, 0)
})

test('new subscriptions are limited per address and per account and day; updates are not', async t => {
  const { call, register, advance } = await fixture(t, { trustProxy: true })
  const body = name => ({
    subscription: pushSubscription(`https://fcm.googleapis.com/fcm/send/${name}`),
    time: '18:00', zone: 'Europe/Berlin', lang: 'de',
  })
  const from = address => ({ 'X-Forwarded-For': address })
  for (let i = 0; i < 30; i++) await call('push/subscribe', { body: body(`a${i}`), headers: from('192.0.2.1') })
  const limited = await call('push/subscribe', { body: body('a30'), headers: from('192.0.2.1'), status: 429 })
  assert.equal(limited.data.error, messages.pushLimit.de)
  assert.ok(Number(limited.headers.get('retry-after')) > 23 * 3600)
  await call('push/subscribe', { body: { ...body('a0'), time: '19:00' }, headers: from('192.0.2.1') })
  // An account may add 10 a day, whichever address it uses; guests elsewhere are not affected.
  const cookie = await register(credentials.username)
  for (let i = 0; i < 10; i++) {
    await call('push/subscribe', { cookie, body: body(`b${i}`), headers: from(`198.51.100.${i}`) })
  }
  await call('push/subscribe', { cookie, body: body('b10'), headers: from('198.51.100.99'), status: 429 })
  await call('push/subscribe', { body: body('c0'), headers: from('198.51.100.99') })
  advance(24 * 3600_000)
  await call('push/subscribe', { body: body('a30'), headers: from('192.0.2.1') })
  await call('push/subscribe', { cookie, body: body('b10'), headers: from('198.51.100.99') })
})

test('subscriptions that answer with permanent errors for three days are deleted', async t => {
  const { push, logs, subscribe, at, dbPath } = await reminders(t)
  const db = new DatabaseSync(dbPath, { readOnly: true })
  t.after(() => db.close())
  for (const name of ['forbidden', 'recovers']) {
    await subscribe(`https://fcm.googleapis.com/fcm/send/${name}`, '08:00', 'Europe/Berlin')
  }
  push.responses.set('/fcm/send/forbidden', [403])
  push.responses.set('/fcm/send/recovers', [400, 400, 201, 400])
  const both = ['/fcm/send/forbidden', '/fcm/send/recovers']
  const left = () => db.prepare('SELECT endpoint FROM push_subscriptions ORDER BY endpoint').all()
    .map(row => row.endpoint.split('/').at(-1))
  await at('2027-01-04T07:00:00Z', both)
  await at('2027-01-04T07:30:00Z', []) // permanent errors are not retried the same day
  await at('2027-01-05T07:00:00Z', both)
  await at('2027-01-06T07:00:00Z', both) // "recovers" succeeds and starts over
  assert.deepEqual(left(), ['forbidden', 'recovers'])
  await at('2027-01-07T07:00:00Z', both)
  assert.equal(logs.at(-1), 'Parlino reminders: 0 sent, 1 removed, 1 failed (fcm.googleapis.com 400 ×1)')
  assert.deepEqual(left(), ['recovers'])
})

test('reminders interrupted by a shutdown are sent after the restart', async t => {
  let calls = 0
  // The first push hangs until the shutdown aborts it; later ones succeed.
  const fetch = (url, { signal }) => calls++ ? Promise.resolve(new Response(null, { status: 201 }))
    : new Promise((resolve, reject) => signal.addEventListener('abort', () => reject(signal.reason)))
  const { call, setTime, remind, restart, dbPath, logs } = await fixture(t, { fetch })
  setTime(Date.parse('2027-01-04T17:05:00Z'))
  await call('push/subscribe', {
    body: {
      subscription: pushSubscription('https://fcm.googleapis.com/fcm/send/a'), time: '18:00', zone: 'Europe/Berlin', lang: 'de',
    },
  })
  const pass = remind()
  for (let i = 0; i < 100 && !calls; i++) await sleep(5)
  assert.equal(calls, 1)
  restart()
  await pass
  const db = new DatabaseSync(dbPath, { readOnly: true })
  t.after(() => db.close())
  assert.equal(db.prepare('SELECT sent FROM push_subscriptions').get().sent, null)
  await remind()
  assert.equal(calls, 2)
  assert.equal(logs.at(-1), 'Parlino reminders: 1 sent, 0 removed, 0 failed')
})

test('createApi starts the reminder timer and close() stops it', async t => {
  const { push, subscribe, setTime, close } = await reminders(t, { reminderInterval: 20 })
  setTime(Date.parse('2027-01-04T17:05:00Z'))
  await subscribe('https://fcm.googleapis.com/fcm/send/a', '18:00', 'Europe/Berlin')
  for (let i = 0; i < 200 && !push.requests.length; i++) await sleep(10)
  assert.deepEqual(push.take(), ['/fcm/send/a'])
  close()
  setTime(Date.parse('2027-01-05T17:05:00Z'))
  await sleep(200)
  assert.deepEqual(push.take(), [])
})
