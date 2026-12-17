import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto'
import { mkdirSync } from 'node:fs'
import { availableParallelism } from 'node:os'
import { dirname } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { setTimeout as sleepFor } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'
import { pickLanguage, translate } from './i18n.mjs'
import {
  ApiError, localWeek, nextWeek, publicLabel, readBody, readDay, readEndpoint, readLanguage, readNewPassword,
  readPassword, readReport, readSubscription, readTime, readUsername, readZone, validateProgress,
} from './input.mjs'
import { addressKey, clientAddress, createFailureDelays, createLimiter } from './limits.mjs'
import { createReminders, loadVapidKeys, pushHosts as defaultPushHosts } from './push.mjs'

export const defaultDbPath = fileURLToPath(new URL('../data/parlino.sqlite', import.meta.url))
const deriveKey = promisify(scrypt)
const sessionSeconds = 30 * 24 * 60 * 60
const maxSessions = 20
const minute = 60_000
const hour = 60 * minute
const day = 24 * hour
const plainCookie = 'parlino_session'
const secureCookie = '__Host-parlino_session'

/** Salted scrypt, bounded to ~32 MiB of memory per derivation. */
export function hashPassword(password, salt) {
  return deriveKey(password, salt, 32, { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 })
}

// scrypt runs in libuv's threadpool, like file serving: keep half of the pool free.
export const hashingSlots = Math.max(1, Math.min(4, availableParallelism(),
  Math.floor((Number(process.env.UV_THREADPOOL_SIZE) || 4) / 2)))

const routes = {
  '/api/me': 'GET',
  '/api/register': 'POST',
  '/api/login': 'POST',
  '/api/logout': 'POST',
  '/api/progress': 'PUT',
  '/api/community': 'GET',
  '/api/follow': 'POST',
  '/api/cheer': 'POST',
  '/api/password': 'POST',
  '/api/delete': 'POST',
  '/api/report': 'POST',
  '/api/push': 'GET',
  '/api/push/subscribe': 'POST',
  '/api/push/unsubscribe': 'POST',
  '/api/push/practiced': 'POST',
}
// Every route that checks a password shares the login throttle.
const throttled = new Set(['/api/register', '/api/login', '/api/password', '/api/delete'])
const sessionRoutes = new Set([
  '/api/progress', '/api/community', '/api/follow', '/api/cheer', '/api/password', '/api/delete',
])

function transaction(db, run) {
  db.exec('BEGIN IMMEDIATE')
  try {
    const result = run()
    db.exec('COMMIT')
    return result
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
}

function addColumns(db, table, columns) {
  const existing = new Set(db.prepare('SELECT name FROM pragma_table_info(?)').all(table).map(column => column.name))
  for (const [name, type] of Object.entries(columns)) {
    if (existing.has(name)) continue
    try {
      db.exec(`ALTER TABLE ${table} ADD COLUMN ${name} ${type}`)
    } catch (error) {
      // Another process may have added it at the same moment.
      if (!/duplicate column/i.test(error.message)) throw error
    }
  }
}

export function openDatabase(path) {
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true, mode: 0o700 })
  const db = new DatabaseSync(path)
  db.exec(`
    PRAGMA busy_timeout = 2000;
    PRAGMA foreign_keys = ON;
    PRAGMA journal_mode = WAL;
    PRAGMA secure_delete = FAST;
    PRAGMA journal_size_limit = 67108864;
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY,
      username TEXT NOT NULL UNIQUE COLLATE NOCASE,
      salt BLOB NOT NULL,
      password_hash BLOB NOT NULL,
      name TEXT,
      avatar TEXT NOT NULL DEFAULT 'fox',
      xp INTEGER NOT NULL DEFAULT 0,
      streak INTEGER NOT NULL DEFAULT 0,
      weeks TEXT NOT NULL DEFAULT '{}',
      revision INTEGER NOT NULL DEFAULT 0,
      progress TEXT
    );
    CREATE TABLE IF NOT EXISTS sessions (
      digest TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS sessions_expiry ON sessions(expires);
    CREATE INDEX IF NOT EXISTS sessions_user ON sessions(user_id);
    CREATE TABLE IF NOT EXISTS follows (
      follower INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      target INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      PRIMARY KEY (follower, target)
    );
    CREATE INDEX IF NOT EXISTS follows_target ON follows(target);
    CREATE TABLE IF NOT EXISTS cheers (
      sender INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      target INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      week TEXT NOT NULL,
      PRIMARY KEY (sender, target)
    );
    CREATE INDEX IF NOT EXISTS cheers_target ON cheers(target);
    CREATE TABLE IF NOT EXISTS reports (
      id INTEGER PRIMARY KEY,
      created INTEGER NOT NULL,
      user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      course TEXT NOT NULL,
      exercise TEXT NOT NULL,
      reason TEXT NOT NULL,
      prompt TEXT NOT NULL,
      expected TEXT NOT NULL,
      answer TEXT NOT NULL,
      comment TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS reports_user ON reports(user_id);
    CREATE TABLE IF NOT EXISTS meta (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS push_subscriptions (
      endpoint TEXT PRIMARY KEY,
      user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
      time TEXT NOT NULL,
      zone TEXT NOT NULL,
      lang TEXT NOT NULL,
      subject TEXT NOT NULL,
      practiced TEXT,
      sent TEXT,
      retry INTEGER,
      created INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS push_subscriptions_user ON push_subscriptions(user_id);
  `)
  // Added after the first release: the public name in lower case for searching, account dates
  // for the accounts tool, and the first permanent push failure since the last success.
  addColumns(db, 'users', { name_lower: 'TEXT', created: 'INTEGER', seen: 'INTEGER' })
  addColumns(db, 'push_subscriptions', { failing: 'INTEGER' })
  return db
}

function migrate(db, week) {
  transaction(db, () => {
    // Earlier versions stored the XP of every week; the ranking needs two.
    db.prepare(`
      UPDATE users SET weeks = (SELECT json_group_object(key, value) FROM json_each(users.weeks) WHERE key IN (?, ?))
      WHERE length(weeks) > 100
    `).run(week, nextWeek(week))
    // Earlier versions published names without removing invisible characters.
    const update = db.prepare('UPDATE users SET name = ?, name_lower = ? WHERE id = ?')
    for (const { id, name } of db.prepare('SELECT id, name FROM users WHERE name IS NOT NULL AND name_lower IS NULL').all()) {
      const label = publicLabel(name)
      update.run(label || null, label.toLowerCase() || null, id)
    }
  })
}

function checkOrigin(req, secure) {
  const { origin, host, 'sec-fetch-site': site } = req.headers
  const expected = `${secure ? 'https' : 'http'}://${host}`
  if ((origin !== undefined && origin !== expected) ||
      (site && site !== 'same-origin' && site !== 'none')) {
    throw new ApiError(403, 'origin')
  }
}

function digest(token) {
  return createHash('sha256').update(token).digest('hex')
}

/** The request's session token. Two session cookies are refused rather than guessed between. */
function sessionToken(req, secure) {
  const name = secure ? secureCookie : plainCookie
  const values = []
  for (const pair of req.headers.cookie?.split(';') ?? []) {
    const index = pair.indexOf('=')
    if (index > 0 && pair.slice(0, index).trim() === name) values.push(pair.slice(index + 1).trim())
  }
  if (values.length > 1) throw new ApiError(400, 'cookies')
  return /^[\w-]{43}$/.test(values[0] ?? '') ? values[0] : null
}

/**
 * Over HTTPS the cookie is `__Host-` prefixed: host-only, `Path=/` and `Secure`, so no subdomain
 * can set or shadow it. It also removes the `parlino_session` cookie of earlier versions.
 */
function setSession(res, token, secure) {
  const age = token ? sessionSeconds : 0
  res.setHeader('Set-Cookie', secure ? [
    `${secureCookie}=${token}; Path=/; Max-Age=${age}; HttpOnly; SameSite=Strict; Secure`,
    `${plainCookie}=; Path=/api; Max-Age=0; HttpOnly; SameSite=Strict; Secure`,
  ] : `${plainCookie}=${token}; Path=/api; Max-Age=${age}; HttpOnly; SameSite=Strict`)
}

function me(db, id) {
  if (!id) return { user: null }
  const { username, progress, revision } = db.prepare(
    'SELECT username, progress, revision FROM users WHERE id = ?'
  ).get(id)
  return { user: { username }, progress: progress && JSON.parse(progress), revision }
}

/** Runs password work with at most `slots` requests hashing at the same time. */
function hashingGate(slots) {
  let active = 0
  return async task => {
    if (active >= slots) throw new ApiError(429, 'busy')
    active++
    try {
      return await task()
    } finally {
      active--
    }
  }
}

function createAccounts(db, { now, hashing, hash, failures, registrations, registration, maxUsers }) {
  const userCount = () => db.prepare('SELECT count(*) AS count FROM users').get().count

  // Call inside a transaction. Each account keeps its newest sessions only.
  function startSession(id, previous, time) {
    const token = randomBytes(32).toString('base64url')
    db.prepare('DELETE FROM sessions WHERE expires <= ? OR digest = ?').run(time, previous)
    db.prepare('INSERT INTO sessions(digest, user_id, expires) VALUES (?, ?, ?)')
      .run(digest(token), id, time + sessionSeconds * 1000)
    db.prepare(`
      DELETE FROM sessions WHERE user_id = ? AND digest NOT IN (
        SELECT digest FROM sessions WHERE user_id = ? ORDER BY expires DESC, rowid DESC LIMIT ?
      )
    `).run(id, id, maxSessions)
    return token
  }

  async function register(body, res, previous, secure, address) {
    if (registration === 'closed') throw new ApiError(403, 'registrationClosed')
    if (userCount() >= maxUsers) throw new ApiError(503, 'accountsFull')
    const username = readUsername(body.username)
    const password = readNewPassword(body.password, username)
    const wait = registrations.hit(address, now())
    if (wait) {
      res.setHeader('Retry-After', wait)
      throw new ApiError(429, 'registrationLimit')
    }
    const salt = randomBytes(16)
    const key = await hashing(() => hash(password, salt))
    if (res.destroyed) return
    const time = now()
    let token
    // Registration and the new session either both commit or neither does.
    const id = transaction(db, () => {
      if (userCount() >= maxUsers) throw new ApiError(503, 'accountsFull')
      const created = db.prepare(`
        INSERT INTO users(username, salt, password_hash, created, seen) VALUES (?, ?, ?, ?, ?)
        ON CONFLICT(username) DO NOTHING RETURNING id
      `).get(username, salt, key, time, time)
      if (!created) throw new ApiError(409, 'taken')
      token = startSession(created.id, previous, time)
      return created.id
    })
    setSession(res, token, secure)
    return me(db, id)
  }

  async function login(body, res, previous, secure) {
    const username = readUsername(body.username)
    const password = readPassword(body.password)
    await failures.wait(username)
    if (res.destroyed) return
    const account = db.prepare('SELECT id, salt, password_hash FROM users WHERE username = ?').get(username)
    // Also run scrypt for unknown accounts.
    const key = await hashing(() => hash(password, account?.salt ?? randomBytes(16)))
    if (res.destroyed) return
    if (!account || !timingSafeEqual(key, account.password_hash)) {
      failures.failed(username)
      throw new ApiError(401, 'credentials')
    }
    const time = now()
    let token
    transaction(db, () => {
      // The password may have changed, or the account may be gone, while scrypt was running.
      const stored = db.prepare('SELECT password_hash FROM users WHERE id = ?').get(account.id)
      if (!stored || !timingSafeEqual(stored.password_hash, account.password_hash)) {
        throw new ApiError(401, 'credentials')
      }
      db.prepare('UPDATE users SET seen = ? WHERE id = ?').run(time, account.id)
      token = startSession(account.id, previous, time)
    })
    failures.succeeded(username)
    setSession(res, token, secure)
    return me(db, account.id)
  }

  /**
   * Checks the password of a signed-in account like a login, then runs `then` in the same
   * hashing slot. Returns the stored hash that matched and the result of `then`.
   */
  async function verify(id, password, error, res, then) {
    const account = db.prepare('SELECT username, salt, password_hash FROM users WHERE id = ?').get(id)
    await failures.wait(account.username)
    if (res.destroyed) return null
    const result = await hashing(async () => {
      if (!timingSafeEqual(await hash(password, account.salt), account.password_hash)) {
        failures.failed(account.username)
        throw new ApiError(401, error)
      }
      return then?.()
    })
    failures.succeeded(account.username)
    return { checked: account.password_hash, result }
  }

  // The session may have ended, or the password changed, while scrypt was running.
  function stillValid(id, session, checked, error) {
    const valid = db.prepare(
      'SELECT password_hash FROM users JOIN sessions ON user_id = id WHERE id = ? AND digest = ? AND expires > ?'
    ).get(id, session, now())
    if (!valid) throw new ApiError(401, 'login')
    if (!timingSafeEqual(valid.password_hash, checked)) throw new ApiError(401, error)
  }

  async function changePassword(id, session, body, res) {
    const { username } = db.prepare('SELECT username FROM users WHERE id = ?').get(id)
    const current = readPassword(body.current)
    const password = readNewPassword(body.password, username)
    const salt = randomBytes(16)
    const verified = await verify(id, current, 'currentPassword', res, () => hash(password, salt))
    if (!verified || res.destroyed) return
    transaction(db, () => {
      stillValid(id, session, verified.checked, 'currentPassword')
      db.prepare('UPDATE users SET salt = ?, password_hash = ? WHERE id = ?').run(salt, verified.result, id)
      // Sign out every other device; this browser keeps its session.
      db.prepare('DELETE FROM sessions WHERE user_id = ? AND digest <> ?').run(id, session)
    })
    return { ok: true }
  }

  async function deleteAccount(id, session, body, res, secure) {
    const password = readPassword(body.password)
    const verified = await verify(id, password, 'wrongPassword', res)
    if (!verified || res.destroyed) return
    transaction(db, () => {
      stillValid(id, session, verified.checked, 'wrongPassword')
      deleteUser(db, id)
    })
    setSession(res, '', secure)
    return { ok: true }
  }

  return { register, login, changePassword, deleteAccount }
}

/**
 * Deletes an account inside a transaction. Sessions, follows, cheers and linked reminders
 * cascade; reports go as well, because their comments are the learner's own words.
 */
export function deleteUser(db, id) {
  db.prepare('DELETE FROM reports WHERE user_id = ?').run(id)
  return db.prepare('DELETE FROM users WHERE id = ?').run(id).changes
}

function saveProgress(db, id, body, week, time) {
  const totals = validateProgress(body, week)
  const { progress, revision } = body
  const name = publicLabel(progress.name)
  const weeks = Object.fromEntries(Object.entries(totals).filter(([, xp]) => xp > 0))
  // One compare-and-swap updates both the private snapshot and the small public projection.
  const saved = db.prepare(`
    UPDATE users SET progress = ?, revision = revision + 1, name = ?, name_lower = ?, avatar = ?, xp = ?,
      streak = ?, weeks = ?, seen = ?
    WHERE id = ? AND revision = ? RETURNING revision
  `).get(JSON.stringify(progress), name || null, name.toLowerCase() || null, publicLabel(progress.avatar) || 'fox',
    progress.xp, progress.streak, JSON.stringify(weeks), time, id, revision)
  if (!saved) throw new ApiError(409, 'stale')
  return saved
}

function community(db, id, week, url) {
  const q = new URL(url, 'http://localhost').searchParams.get('q')?.trim().toLowerCase() ?? ''
  if (q.length > 64) throw new ApiError(400, 'query')
  const columns = `u.username, COALESCE(u.name, u.username) AS name, u.avatar, u.xp, u.streak,
    COALESCE(json_extract(u.weeks, :week), 0) AS weekXp, f.target IS NOT NULL AS following`
  const from = 'users u LEFT JOIN follows f ON f.target = u.id AND f.follower = :me'
  // Up to 50 matches by rank, plus the caller and every followed account.
  const members = db.prepare(`
    SELECT * FROM (
      SELECT ${columns} FROM ${from}
      WHERE instr(lower(u.username), :q) OR instr(COALESCE(u.name_lower, lower(u.username)), :q)
      ORDER BY weekXp DESC, u.xp DESC, u.username LIMIT 50
    )
    UNION
    SELECT ${columns} FROM ${from} WHERE u.id = :me OR f.target IS NOT NULL
    ORDER BY weekXp DESC, xp DESC, username
  `).all({ week: `$."${week}"`, me: id, q }).map(member => ({ ...member, following: !!member.following }))
  const { followers } = db.prepare('SELECT count(*) AS followers FROM follows WHERE target = ?').get(id)
  const cheers = db.prepare(`
    SELECT username FROM cheers JOIN users ON id = sender WHERE target = ? AND week = ? ORDER BY username
  `).all(id, week).map(row => row.username)
  const cheered = db.prepare(`
    SELECT username FROM cheers JOIN users ON id = target WHERE sender = ? AND week = ? ORDER BY username
  `).all(id, week).map(row => row.username)
  return { members, followers, cheers, cheered }
}

function socialAction(db, id, path, body, week) {
  const username = readUsername(body.username)
  const target = db.prepare('SELECT id FROM users WHERE username = ?').get(username)?.id
  if (!target) throw new ApiError(404, 'noAccount')
  if (target === id) throw new ApiError(400, 'self')
  if (path === '/api/cheer') {
    db.prepare(`
      INSERT INTO cheers(sender, target, week) VALUES (?, ?, ?)
      ON CONFLICT(sender, target) DO UPDATE SET week = excluded.week
    `).run(id, target, week)
  } else if (body.following === true) {
    db.prepare('INSERT INTO follows(follower, target) VALUES (?, ?) ON CONFLICT DO NOTHING').run(id, target)
  } else if (body.following === false) {
    db.prepare('DELETE FROM follows WHERE follower = ? AND target = ?').run(id, target)
  } else {
    throw new ApiError(400, 'following')
  }
  return { ok: true }
}

function saveReport(db, report, userId, time, max) {
  transaction(db, () => {
    const { id } = db.prepare(`
      INSERT INTO reports(created, user_id, course, exercise, reason, prompt, expected, answer, comment)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING id
    `).get(time, userId ?? null, report.course, report.exercise, report.reason, report.prompt,
      report.expected, report.answer, report.comment)
    // Keep the newest reports when the table is full.
    db.prepare('DELETE FROM reports WHERE id <= ?').run(id - max)
  })
  return { ok: true }
}

/** `https://` plus the request's Host header, the default VAPID contact. */
function httpsOrigin(host) {
  if (typeof host !== 'string' || !/^(?:[a-z0-9.-]+|\[[0-9a-f:.]+\])(?::\d{1,5})?$/i.test(host)) return null
  try {
    return new URL(`https://${host}`).origin
  } catch {
    return null
  }
}

function subscribe(db, body, { userId, host, hosts, time, max, address, limits, res }) {
  const endpoint = readSubscription(body.subscription, hosts)
  const reminder = readTime(body.time)
  const zone = readZone(body.zone)
  const lang = readLanguage(body.lang)
  const subject = httpsOrigin(host)
  if (!subject) throw new ApiError(400, 'subscription')
  // New endpoints count per address and per account and day; updates are free.
  const counted = [[limits.pushAddress, address], ...userId ? [[limits.pushAccount, userId]] : []]
  if (!db.prepare('SELECT 1 FROM push_subscriptions WHERE endpoint = ?').get(endpoint)) {
    const wait = Math.max(...counted.map(([limiter, key]) => limiter.wait(key, time)))
    if (wait) {
      res.setHeader('Retry-After', wait)
      throw new ApiError(429, 'pushLimit')
    }
  }
  const inserted = transaction(db, () => {
    // Keep the delivery state; the latest sign-in state decides the account link.
    const updated = db.prepare(`
      UPDATE push_subscriptions SET user_id = ?, time = ?, zone = ?, lang = ?, subject = ? WHERE endpoint = ?
    `).run(userId ?? null, reminder, zone, lang, subject, endpoint)
    if (updated.changes) return false
    const { count } = db.prepare('SELECT count(*) AS count FROM push_subscriptions').get()
    if (count >= max) throw new ApiError(503, 'pushFull')
    db.prepare(`
      INSERT INTO push_subscriptions(endpoint, user_id, time, zone, lang, subject, created)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(endpoint, userId ?? null, reminder, zone, lang, subject, time)
    return true
  })
  if (inserted) for (const [limiter, key] of counted) limiter.hit(key, time)
  return { ok: true }
}

function readSubject(value) {
  if (!value) return undefined
  if (!/^(?:mailto:[^\s@]+@[^\s@]+|https:\/\/[^\s/?#]+(?:\/\S*)?)$/.test(value)) {
    throw new Error('VAPID_SUBJECT must be a mailto: or https: URL, e.g. mailto:admin@example.com')
  }
  return value
}

/** TRUST_PROXY: the number of proxies that append to X-Forwarded-For; `1` for Caddy alone. */
function readHops(value) {
  if (value === undefined || value === '' || value === false) return 0
  if (value === true) return 1
  const hops = Number(value)
  if (!Number.isInteger(hops) || hops < 0 || hops > 10) {
    throw new Error('TRUST_PROXY must be the number of trusted reverse proxies, usually 1.')
  }
  return hops
}

function readSettings({ registration, maxUsers }) {
  if (registration !== 'open' && registration !== 'closed') {
    throw new Error('REGISTRATION must be "open" or "closed".')
  }
  const users = Number(maxUsers)
  if (!Number.isSafeInteger(users) || users < 1) throw new Error('MAX_USERS must be a positive whole number.')
  return { registration, maxUsers: users }
}

export function createApi({
  dbPath = process.env.DB_PATH || defaultDbPath,
  now = Date.now,
  secureCookies = process.env.SECURE_COOKIES === '1',
  trustProxy = process.env.TRUST_PROXY,
  registration = process.env.REGISTRATION || 'open',
  maxUsers = process.env.MAX_USERS || 1000,
  vapidSubject = process.env.VAPID_SUBJECT,
  fetch = globalThis.fetch,
  pushHosts = defaultPushHosts,
  reminderInterval = 60_000,
  maxReports = 50_000,
  maxSubscriptions = 10_000,
  log = message => console.log(message),
  sleep = ms => sleepFor(ms),
  hashPassword: hash = hashPassword,
} = {}) {
  const hops = readHops(trustProxy)
  const settings = readSettings({ registration, maxUsers })
  const subject = readSubject(vapidSubject)
  const hosts = pushHosts.map(host => host.toLowerCase())
  const db = openDatabase(dbPath)
  migrate(db, localWeek(now()))
  const keys = loadVapidKeys(db)
  const limits = {
    requests: createLimiter({ max: 300, window: minute }),
    passwords: createLimiter({ max: 20, window: minute }),
    registrations: createLimiter({ max: 30, window: hour }),
    reports: createLimiter({ max: 20, window: hour }),
    saves: createLimiter({ max: 60, window: minute }),
    pushAddress: createLimiter({ max: 30, window: day }),
    pushAccount: createLimiter({ max: 10, window: day }),
  }
  const accounts = createAccounts(db, {
    now, hash, hashing: hashingGate(hashingSlots), failures: createFailureDelays({ now, sleep }),
    registrations: limits.registrations, ...settings,
  })
  const reminders = createReminders({ db, now, fetch, keys, subject, hosts, log, interval: reminderInterval })

  function throttle(res, limiter, key, time) {
    const wait = limiter.hit(key, time)
    if (wait) {
      res.setHeader('Retry-After', wait)
      throw new ApiError(429, 'tooMany')
    }
  }

  async function handle(req, res, path) {
    const secure = secureCookies || !!req.socket.encrypted
    checkOrigin(req, secure)
    const time = now()
    const address = addressKey(clientAddress(req, hops))
    throttle(res, limits.requests, address, time)
    if (throttled.has(path)) throttle(res, limits.passwords, address, time)
    if (!routes[path]) throw new ApiError(404, 'route')
    if (req.method !== routes[path]) {
      res.setHeader('Allow', routes[path])
      throw new ApiError(405, 'method')
    }
    // Check the session before reading a body: routes that need one never read a body without it.
    const token = sessionToken(req, secure)
    const hash = token && digest(token)
    const id = hash ? db.prepare(
      'SELECT user_id FROM sessions WHERE digest = ? AND expires > ?'
    ).get(hash, time)?.user_id : undefined
    if (sessionRoutes.has(path) && !id) throw new ApiError(401, 'login')
    if (path === '/api/progress') throttle(res, limits.saves, id, time)
    const body = req.method === 'GET' ? null : await readBody(req, path, { signedIn: !!id })
    switch (path) {
      case '/api/me':
        return me(db, id)
      case '/api/register':
        return accounts.register(body, res, hash, secure, address)
      case '/api/login':
        return accounts.login(body, res, hash, secure)
      case '/api/logout':
        db.prepare('DELETE FROM sessions WHERE digest = ?').run(hash)
        setSession(res, '', secure)
        return { ok: true }
      case '/api/password':
        return accounts.changePassword(id, hash, body, res)
      case '/api/delete':
        return accounts.deleteAccount(id, hash, body, res, secure)
      case '/api/progress':
        return saveProgress(db, id, body, localWeek(time), time)
      case '/api/community':
        return community(db, id, localWeek(time), req.url)
      case '/api/report': {
        const report = readReport(body)
        const wait = limits.reports.hit(address, time)
        if (wait) {
          res.setHeader('Retry-After', wait)
          throw new ApiError(429, 'reportLimit')
        }
        return saveReport(db, report, id, time, maxReports)
      }
      case '/api/push':
        return { key: keys.publicKey }
      case '/api/push/subscribe':
        return subscribe(db, body, {
          userId: id, host: req.headers.host, hosts, time, max: maxSubscriptions, address, limits, res,
        })
      case '/api/push/unsubscribe':
        db.prepare('DELETE FROM push_subscriptions WHERE endpoint = ?').run(readEndpoint(body.endpoint))
        return { ok: true }
      case '/api/push/practiced': {
        const endpoint = readEndpoint(body.endpoint)
        const practiced = readDay(body.day, time)
        db.prepare('UPDATE push_subscriptions SET practiced = max(coalesce(practiced, ?), ?) WHERE endpoint = ?')
          .run(practiced, practiced, endpoint)
        return { ok: true }
      }
      default:
        return socialAction(db, id, path, body, localWeek(time))
    }
  }

  async function api(req, res, next) {
    const path = req.url.split('?', 1)[0]
    if (path !== '/api' && !path.startsWith('/api/')) return next()
    res.on('error', () => res.destroy())
    res.setHeader('Cache-Control', 'no-store')
    res.setHeader('Content-Type', 'application/json; charset=utf-8')
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('Cross-Origin-Resource-Policy', 'same-origin')
    try {
      const result = await handle(req, res, path)
      if (!res.destroyed) res.end(JSON.stringify(result))
    } catch (error) {
      if (res.destroyed || req.aborted) return
      const known = error instanceof ApiError
      if (!known) log(`Parlino API error on ${path}: ${error?.stack ?? error}`)
      // Never read the rest of a refused body: Node closes the connection after the answer.
      if (!req.complete) res.setHeader('Connection', 'close')
      const lang = pickLanguage(req.headers['accept-language'])
      res.statusCode = known ? error.status : 500
      res.setHeader('Content-Language', lang)
      res.end(JSON.stringify({ error: translate(known ? error.message : 'server', lang) }))
    }
  }

  let closed = false
  api.close = () => {
    if (closed) return
    closed = true
    try {
      reminders.close()
    } finally {
      db.close()
    }
  }
  api.remind = () => reminders.remind()
  return api
}
