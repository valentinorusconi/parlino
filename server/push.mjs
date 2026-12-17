import { createPrivateKey, generateKeyPairSync, sign } from 'node:crypto'
import { isPushEndpoint } from './input.mjs'

/** Hosts of the browser push services; subdomains are included. */
export const pushHosts = [
  'fcm.googleapis.com',
  'android.googleapis.com',
  'push.services.mozilla.com',
  'notify.windows.com',
  'push.apple.com',
]

const lastMinute = 23 * 60 // No reminders from 23:00 local time.
const retryDelay = 30 * 60_000
const perHost = 4 // concurrent requests per push service
const timeout = 10_000
const failingFor = 3 * 86_400_000 // permanent errors before a subscription is deleted

/** Loads the instance's VAPID key pair, creating it on first start. */
export function loadVapidKeys(db) {
  const read = () => db.prepare("SELECT value FROM meta WHERE key = 'vapid'").get()?.value
  if (!read()) {
    const { privateKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' })
    // Concurrent first starts keep whichever key was stored first.
    db.prepare("INSERT INTO meta(key, value) VALUES ('vapid', ?) ON CONFLICT(key) DO NOTHING")
      .run(JSON.stringify(privateKey.export({ format: 'jwk' })))
  }
  const jwk = JSON.parse(read())
  const point = Buffer.concat([Buffer.from([4]), Buffer.from(jwk.x, 'base64url'), Buffer.from(jwk.y, 'base64url')])
  return { privateKey: createPrivateKey({ key: jwk, format: 'jwk' }), publicKey: point.toString('base64url') }
}

function encode(value) {
  return Buffer.from(JSON.stringify(value)).toString('base64url')
}

/** An ES256 VAPID token (RFC 8292) that expires 12 hours after `time`. */
export function vapidToken(privateKey, audience, subject, time) {
  const input = `${encode({ typ: 'JWT', alg: 'ES256' })}.${encode({
    aud: audience, exp: Math.floor(time / 1000) + 12 * 60 * 60, sub: subject,
  })}`
  const signature = sign('sha256', Buffer.from(input), { key: privateKey, dsaEncoding: 'ieee-p1363' })
  return `${input}.${signature.toString('base64url')}`
}

/** The subscriber's local calendar day and minute of the day. */
function clock(formats, zone, time) {
  let format = formats.get(zone)
  if (!format) {
    format = new Intl.DateTimeFormat('en-US', {
      timeZone: zone, hourCycle: 'h23',
      year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
    })
    formats.set(zone, format)
  }
  const part = Object.fromEntries(format.formatToParts(time).map(({ type, value }) => [type, value]))
  return { day: `${part.year}-${part.month}-${part.day}`, minute: Number(part.hour) * 60 + Number(part.minute) }
}

/**
 * Sends at most one payload-less reminder per subscription and local day, from the chosen
 * time until 23:00, unless the learner has already practised that day.
 */
export function createReminders({ db, now, fetch, keys, subject, hosts, log, interval }) {
  const formats = new Map()
  const controller = new AbortController()
  let running = null
  let closed = false
  // Claimed reminders whose delivery has not been settled yet.
  const unfinished = new Set()

  function claimDue(time) {
    const clocks = new Map()
    const due = []
    const rows = db.prepare(
      'SELECT endpoint, time, zone, subject, practiced, sent, retry FROM push_subscriptions'
    ).all()
    for (const row of rows) {
      if (row.retry !== null && row.retry > time) continue
      // Also re-checked here, e.g. after restoring a database from another configuration.
      if (!URL.canParse(row.endpoint) || !isPushEndpoint(new URL(row.endpoint), hosts)) continue
      let local = clocks.get(row.zone)
      if (!local) {
        try {
          local = clock(formats, row.zone, time)
        } catch {
          continue
        }
        clocks.set(row.zone, local)
      }
      const [hours, minutes] = row.time.split(':').map(Number)
      if (local.minute < hours * 60 + minutes || local.minute >= lastMinute) continue
      if (row.sent === local.day || (row.practiced !== null && row.practiced >= local.day)) continue
      due.push({ endpoint: row.endpoint, subject: row.subject, day: local.day })
    }
    // Claim before sending, so overlapping runs or processes never send a reminder twice.
    const claim = db.prepare(`
      UPDATE push_subscriptions SET sent = ?, retry = NULL
      WHERE endpoint = ? AND sent IS NOT ? AND (practiced IS NULL OR practiced < ?)
    `)
    return due.filter(job => claim.run(job.day, job.endpoint, job.day, job.day).changes === 1)
  }

  async function send(job) {
    const { origin, host } = new URL(job.endpoint)
    const token = vapidToken(keys.privateKey, origin, subject || job.subject, now())
    let status = 0
    try {
      const response = await fetch(job.endpoint, {
        method: 'POST',
        headers: {
          TTL: '14400',
          Urgency: 'normal',
          Topic: 'reminder',
          'Content-Length': '0',
          Authorization: `vapid t=${token}, k=${keys.publicKey}`,
        },
        redirect: 'manual',
        signal: AbortSignal.any([controller.signal, AbortSignal.timeout(timeout)]),
      })
      status = response.status
      await response.body?.cancel().catch(() => {})
    } catch {
      // Network error, timeout or shutdown.
    }
    // After a shutdown, close() has already released the claim.
    if (closed) return null
    unfinished.delete(job)
    const time = now()
    const remove = () => db.prepare('DELETE FROM push_subscriptions WHERE endpoint = ?').run(job.endpoint)
    if (status >= 200 && status < 300) {
      db.prepare('UPDATE push_subscriptions SET failing = NULL WHERE endpoint = ?').run(job.endpoint)
      return 'sent'
    }
    if (status === 404 || status === 410) {
      remove()
      return 'removed'
    }
    if (!status || status === 429 || status >= 500) {
      // Temporary failure: release the claim and try again later today.
      db.prepare('UPDATE push_subscriptions SET sent = NULL, retry = ? WHERE endpoint = ? AND sent = ?')
        .run(time + retryDelay, job.endpoint, job.day)
      return `${host} ${status || 'network error'}`
    }
    // Any other answer, such as 400 or 403, is permanent: give up after a few days of them.
    const failing = db.prepare(
      'UPDATE push_subscriptions SET failing = coalesce(failing, ?) WHERE endpoint = ? RETURNING failing'
    ).get(time, job.endpoint)?.failing
    if (failing !== undefined && time - failing >= failingFor) {
      remove()
      return 'removed'
    }
    return `${host} ${status}`
  }

  async function run() {
    if (closed) return
    const jobs = claimDue(now())
    if (!jobs.length) return
    for (const job of jobs) unfinished.add(job)
    const results = []
    // Every push service gets its own small pool, so a slow one cannot hold up the others.
    await Promise.all([...Map.groupBy(jobs, job => new URL(job.endpoint).host).values()].map(queue => {
      let next = 0
      const worker = async () => {
        while (next < queue.length && !closed) results.push(await send(queue[next++]))
      }
      return Promise.all(Array.from({ length: Math.min(perHost, queue.length) }, worker))
    }))
    if (closed) return
    const sent = results.filter(result => result === 'sent').length
    const removed = results.filter(result => result === 'removed').length
    const failures = new Map()
    for (const result of results) {
      if (result !== 'sent' && result !== 'removed') failures.set(result, (failures.get(result) ?? 0) + 1)
    }
    const failed = results.length - sent - removed
    const detail = [...failures].map(([reason, count]) => `${reason} ×${count}`).join(', ')
    log(`Parlino reminders: ${sent} sent, ${removed} removed, ${failed} failed${detail ? ` (${detail})` : ''}`)
  }

  /** Runs one scheduler pass; concurrent calls share the pass in progress. */
  function remind() {
    running ??= run().finally(() => {
      running = null
    })
    return running
  }

  const timer = interval > 0 ? setInterval(() => {
    remind().catch(error => log(`Parlino reminders failed: ${error.message}`))
  }, interval) : null
  timer?.unref()

  function close() {
    if (closed) return
    closed = true
    clearInterval(timer)
    try {
      // Claimed reminders without a confirmed delivery, including those in flight, are due
      // again after a restart. A rare duplicate is better than a missing reminder.
      const release = db.prepare('UPDATE push_subscriptions SET sent = NULL WHERE endpoint = ? AND sent = ?')
      for (const job of unfinished) release.run(job.endpoint, job.day)
    } finally {
      controller.abort()
    }
  }

  return { remind, close }
}
