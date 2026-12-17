import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto'
import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'
import { ApiError, localWeek, readBody, readPassword, readUsername, validateProgress } from './input.mjs'

const defaultPath = fileURLToPath(new URL('../data/parlino.sqlite', import.meta.url))
const deriveKey = promisify(scrypt)
const sessionSeconds = 30 * 24 * 60 * 60
const methods = {
  '/api/me': 'GET',
  '/api/register': 'POST',
  '/api/login': 'POST',
  '/api/logout': 'POST',
  '/api/progress': 'PUT',
  '/api/community': 'GET',
  '/api/follow': 'POST',
  '/api/cheer': 'POST',
}

function openDatabase(path) {
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true, mode: 0o700 })
  const db = new DatabaseSync(path)
  db.exec(`
    PRAGMA busy_timeout = 2000;
    PRAGMA foreign_keys = ON;
    PRAGMA journal_mode = WAL;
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
  `)
  return db
}

function checkOrigin(req, secure) {
  const { origin, host, 'sec-fetch-site': site } = req.headers
  const expected = `${secure ? 'https' : 'http'}://${host}`
  if ((origin !== undefined && origin !== expected) ||
      (site && site !== 'same-origin' && site !== 'none')) {
    throw new ApiError(403, 'Anfragen von anderen Websites sind nicht erlaubt.')
  }
}

// One bounded, per-process window. Only the actual socket peer counts.
function rateLimiter() {
  const clients = new Map()
  let reset = 0
  return (req, res, time, auth) => {
    if (time >= reset) {
      clients.clear()
      reset = time + 60_000
    }
    const address = req.socket.remoteAddress
    const counts = clients.get(address) ?? { all: 0, auth: 0 }
    const full = clients.size >= 4096 && !clients.has(address)
    counts.all++
    if (auth) counts.auth++
    if (full || counts.all > 300 || (auth && counts.auth > 20)) {
      res.setHeader('Retry-After', Math.ceil((reset - time) / 1000))
      throw new ApiError(429, 'Zu viele Anfragen. Bitte warte einen Moment.')
    }
    clients.set(address, counts)
  }
}

function digest(token) {
  return createHash('sha256').update(token).digest('hex')
}

function sessionDigest(req) {
  const token = req.headers.cookie?.match(/(?:^|;\s*)parlino_session=([\w-]{43})(?:;|$)/)?.[1]
  return token ? digest(token) : null
}

function setSession(res, token, secure) {
  const age = token ? sessionSeconds : 0
  res.setHeader('Set-Cookie',
    `parlino_session=${token}; Path=/api; Max-Age=${age}; HttpOnly; SameSite=Strict${secure ? '; Secure' : ''}`)
}

function me(db, id) {
  if (!id) return { user: null }
  const { username, progress, revision } = db.prepare(
    'SELECT username, progress, revision FROM users WHERE id = ?'
  ).get(id)
  return { user: { username }, progress: progress && JSON.parse(progress), revision }
}

function createAuthenticator(db, now) {
  let active = 0
  return async function authenticate(body, register, res, previous, secure) {
    const username = readUsername(body.username)
    const password = readPassword(body.password)
    if (active >= 4) throw new ApiError(429, 'Bitte versuche es gleich noch einmal.')
    const account = register ? null : db.prepare(
      'SELECT id, salt, password_hash FROM users WHERE username = ?'
    ).get(username)
    const salt = account?.salt ?? randomBytes(16)
    let key
    active++
    try {
      // Also run scrypt for unknown accounts. Bound memory to ~32 MiB per job.
      key = await deriveKey(password, salt, 32, { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 })
    } finally {
      active--
    }
    if (res.destroyed) return
    if (!register && (!account || !timingSafeEqual(key, account.password_hash))) {
      throw new ApiError(401, 'Benutzername oder Passwort ist falsch.')
    }
    const token = randomBytes(32).toString('base64url')
    const time = now()
    // Registration and session rotation either both commit or neither does.
    let id = account?.id
    db.exec('BEGIN IMMEDIATE')
    try {
      if (register) {
        const created = db.prepare(`
          INSERT INTO users(username, salt, password_hash) VALUES (?, ?, ?)
          ON CONFLICT(username) DO NOTHING RETURNING id
        `).get(username, salt, key)
        if (!created) throw new ApiError(409, 'Dieser Benutzername ist schon vergeben.')
        id = created.id
      }
      db.prepare('DELETE FROM sessions WHERE expires <= ? OR digest = ?').run(time, previous)
      db.prepare('INSERT INTO sessions(digest, user_id, expires) VALUES (?, ?, ?)')
        .run(digest(token), id, time + sessionSeconds * 1000)
      db.exec('COMMIT')
    } catch (error) {
      db.exec('ROLLBACK')
      throw error
    }
    setSession(res, token, secure)
    return me(db, id)
  }
}

function saveProgress(db, id, body) {
  const weeks = validateProgress(body)
  const { progress, revision } = body
  const { name, avatar, xp, streak } = progress
  // One compare-and-swap updates both the private snapshot and the small public projection.
  const saved = db.prepare(`
    UPDATE users SET progress = ?, revision = revision + 1, name = ?, avatar = ?, xp = ?, streak = ?, weeks = ?
    WHERE id = ? AND revision = ? RETURNING revision
  `).get(JSON.stringify(progress), name.trim(), avatar, xp, streak, JSON.stringify(weeks), id, revision)
  if (!saved) throw new ApiError(409, 'Der Lernstand wurde bereits geändert. Bitte lade ihn neu.')
  return saved
}

function community(db, id, week, url) {
  const q = new URL(url, 'http://localhost').searchParams.get('q')?.trim().toLowerCase() ?? ''
  if (q.length > 64) throw new ApiError(400, 'Der Suchbegriff ist zu lang.')
  const ranking = db.prepare(`
    SELECT u.id, username, COALESCE(name, username) AS name, avatar, xp, streak,
           COALESCE(json_extract(weeks, ?), 0) AS weekXp, f.target IS NOT NULL AS following
    FROM users u LEFT JOIN follows f ON f.target = u.id AND f.follower = ?
    ORDER BY weekXp DESC, xp DESC, username
  `).iterate(`$."${week}"`, id)
  const members = []
  let matches = 0
  for (const { id: memberId, following, ...member } of ranking) {
    const match = matches < 50 &&
      (member.username.toLowerCase().includes(q) || member.name.toLowerCase().includes(q))
    if (match) matches++
    if (match || memberId === id || following) {
      members.push({ ...member, following: !!following })
    }
  }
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
  if (!target) throw new ApiError(404, 'Dieses Konto wurde nicht gefunden.')
  if (target === id) throw new ApiError(400, 'Wähle ein anderes Konto aus.')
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
    throw new ApiError(400, 'Bitte gib an, ob du diesem Konto folgen möchtest.')
  }
  return { ok: true }
}

export function createApi({
  dbPath = defaultPath,
  now = Date.now,
  secureCookies = process.env.SECURE_COOKIES === '1',
} = {}) {
  const db = openDatabase(dbPath)
  const authenticate = createAuthenticator(db, now)
  const limit = rateLimiter()

  async function handle(req, res, path) {
    const secure = secureCookies || !!req.socket.encrypted
    checkOrigin(req, secure)
    const auth = path === '/api/register' || path === '/api/login'
    limit(req, res, now(), auth)
    if (!methods[path]) throw new ApiError(404, 'Unbekannte API-Adresse.')
    if (req.method !== methods[path]) {
      res.setHeader('Allow', methods[path])
      throw new ApiError(405, 'Diese Methode ist hier nicht erlaubt.')
    }
    const hash = sessionDigest(req)
    const needsLogin = !auth && path !== '/api/logout' && path !== '/api/me'
    if (needsLogin && !hash) throw new ApiError(401, 'Bitte melde dich an.')
    const body = req.method === 'GET' ? null : await readBody(req, path)
    if (auth) return authenticate(body, path === '/api/register', res, hash, secure)
    if (path === '/api/logout') {
      db.prepare('DELETE FROM sessions WHERE digest = ?').run(hash)
      setSession(res, '', secure)
      return { ok: true }
    }
    const time = now()
    const id = hash && db.prepare(
      'SELECT user_id FROM sessions WHERE digest = ? AND expires > ?'
    ).get(hash, time)?.user_id
    if (path === '/api/me') return me(db, id)
    if (!id) throw new ApiError(401, 'Bitte melde dich an.')
    if (path === '/api/progress') return saveProgress(db, id, body)
    const week = localWeek(time)
    if (path === '/api/community') return community(db, id, week, req.url)
    return socialAction(db, id, path, body, week)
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
      if (!req.complete) {
        res.setHeader('Connection', 'close')
        req.resume()
      }
      const known = error instanceof ApiError
      res.statusCode = known ? error.status : 500
      res.end(JSON.stringify({ error: known ? error.message : 'Serverfehler. Bitte versuche es später erneut.' }))
    }
  }
  api.close = () => db.close()
  return api
}
