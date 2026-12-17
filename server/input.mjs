import { createPublicKey } from 'node:crypto'
import { languages } from './i18n.mjs'
import { commonPasswords } from './passwords.mjs'

export class ApiError extends Error {
  /** `key` names an entry of `messages` in i18n.mjs; the API translates it per request. */
  constructor(status, key) {
    super(key)
    this.status = status
  }
}

function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

/** Progress snapshots of all five courses, fully studied, stay below 300 KiB. */
export const progressLimit = 512 * 1024

/** Call only after the session check: the large limit is for signed-in progress saves. */
export async function readBody(req, path, { signedIn = false } = {}) {
  const length = Number(req.headers['content-length'] ?? 0)
  if (path === '/api/logout' && !length && !req.headers['transfer-encoding']) return {}
  const type = req.headers['content-type']?.split(';', 1)[0].trim().toLowerCase()
  if (type !== 'application/json') throw new ApiError(415, 'json')
  const limit = path === '/api/progress' && signedIn ? progressLimit : path === '/api/report' ? 16 * 1024 : 4096
  const tooLarge = new ApiError(413, 'tooLarge')
  // Closing a socket mid-upload can turn a 413 into a transport error.
  // Discard modest overflows without storing them, but reject huge bodies early.
  if (length > limit * 2) throw tooLarge

  const chunks = []
  let bytes = 0
  for await (const chunk of req.iterator({ destroyOnReturn: false })) {
    bytes += chunk.length
    if (bytes > limit && !length) throw tooLarge
    if (length <= limit && bytes <= limit) chunks.push(chunk)
  }
  if (bytes > limit) throw tooLarge
  try {
    const text = new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(chunks))
    const body = JSON.parse(text)
    if (isObject(body)) return body
  } catch {
    // Use the same public error for malformed UTF-8 and JSON.
  }
  throw new ApiError(400, 'invalidJson')
}

export function readUsername(value) {
  if (typeof value !== 'string' || !/^[A-Za-z0-9_]{3,24}$/.test(value)) {
    throw new ApiError(400, 'username')
  }
  return value
}

export function readPassword(value) {
  if (typeof value !== 'string' || !value.isWellFormed() || !value.trim() ||
      !/^.{8,128}$/su.test(value)) {
    throw new ApiError(400, 'password')
  }
  return value
}

/** A password for a new account or a password change; existing ones are only checked with readPassword. */
export function readNewPassword(value, username) {
  const password = readPassword(value)
  const lower = password.toLowerCase()
  if (lower === username.toLowerCase()) throw new ApiError(400, 'passwordUsername')
  if (commonPasswords.has(lower) || new Set(password).size === 1) throw new ApiError(400, 'commonPassword')
  return password
}

function isCount(value, max = Number.MAX_SAFE_INTEGER) {
  return Number.isSafeInteger(value) && value >= 0 && value <= max
}

// Emoji sequences need ZWJ and variation selectors; ZWNJ shapes several scripts.
function isHidden(char) {
  const code = char.codePointAt(0)
  if (code === 0x200c || code === 0x200d || (code >= 0xfe00 && code <= 0xfe0f)) return false
  return code === 0x2800 || /[\p{Cc}\p{Cf}\p{Zl}\p{Zp}\p{Default_Ignorable_Code_Point}]/u.test(char)
}

/**
 * The version of a name or avatar other learners see: without control, format, bidirectional
 * and other invisible characters. The private snapshot keeps the text as sent, so a name
 * typed or pasted on any device never blocks synchronisation.
 */
export function publicLabel(value) {
  let text = ''
  for (const char of value.toWellFormed()) if (!isHidden(char)) text += char
  return text.trim()
}

const reserved = /^(?:__proto__|constructor|prototype|password|passwordHash|sessionToken|accessToken|refreshToken)$/i

function safeTree(value, depth = 0) {
  if (depth > 32) return false
  if (Array.isArray(value)) return value.every(item => safeTree(item, depth + 1))
  if (isObject(value)) {
    return Object.keys(value).every(key => !reserved.test(key) && safeTree(value[key], depth + 1))
  }
  return typeof value !== 'number' || Number.isFinite(value)
}

/** A real calendar date written as YYYY-MM-DD. */
function isDay(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const date = new Date(value)
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value
}

// Use UTC arithmetic on date-only labels, never on local midnight timestamps.
function monday(date) {
  const offset = (date.getUTCDay() + 6) % 7
  return new Date(date.getTime() - offset * 86_400_000).toISOString().slice(0, 10)
}

export function localWeek(time) {
  const date = new Date(time)
  return monday(new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate())))
}

/** The Monday after the week that starts on `week`. */
export function nextWeek(week) {
  return new Date(Date.parse(week) + 7 * 86_400_000).toISOString().slice(0, 10)
}

/**
 * Bounds for progress snapshots, far above what learners reach: the client keeps 400 days,
 * a day rarely brings more than a few thousand XP, and device clocks can be badly wrong,
 * so the calendar window is wide.
 */
export const progressBounds = Object.freeze({
  days: 500, firstDay: '1970-01-01', lastDay: '2199-12-31',
  dayXp: 100_000, dayLessons: 10_000, xp: 1_000_000_000, streak: 100_000,
})

/**
 * Only the public fields have a schema here. The client owns the remaining state.
 * Returns the XP of the ranking's week and of the following one, which becomes the
 * ranking's week at the next rollover; older and later weeks are never shown.
 */
export function validateProgress({ progress, revision }, week) {
  const bounds = progressBounds
  if (!isCount(revision)) throw new ApiError(400, 'revision')
  if (!isObject(progress) || typeof progress.name !== 'string' || progress.name.length > 30 ||
      !progress.name.trim() || typeof progress.avatar !== 'string' || progress.avatar.length > 32 ||
      !isCount(progress.xp, bounds.xp) || !isCount(progress.streak, bounds.streak) ||
      !isObject(progress.days) || !safeTree(progress)) {
    throw new ApiError(400, 'progress')
  }
  const days = Object.entries(progress.days)
  if (days.length > bounds.days) throw new ApiError(400, 'days')
  const totals = { [week]: 0, [nextWeek(week)]: 0 }
  for (const [day, stats] of days) {
    if (!isDay(day) || day < bounds.firstDay || day > bounds.lastDay || !isObject(stats) ||
        !isCount(stats.xp, bounds.dayXp) || !isCount(stats.lessons, bounds.dayLessons)) {
      throw new ApiError(400, 'days')
    }
    const start = monday(new Date(day))
    if (Object.hasOwn(totals, start)) totals[start] += stats.xp
  }
  return totals
}

// Content reports end up in an operator's terminal or spreadsheet. Besides control
// characters (Cc), reject line/paragraph separators and bidirectional formatting
// characters, which can disguise text. Only the comment may contain line feeds.
const hidden = /[\p{Cc}\p{Zl}\p{Zp}\p{Bidi_Control}]/u
const reasons = ['accept', 'audio', 'translation', 'other']

function codePoints(value) {
  let count = 0
  for (const _ of value) count++
  return count
}

function isText(value, max, { optional = false, lines = false } = {}) {
  return typeof value === 'string' && value.isWellFormed() && (optional || !!value.trim()) &&
    codePoints(value) <= max && !hidden.test(lines ? value.replaceAll('\n', '') : value)
}

export function readReport({ course, exercise, reason, prompt, expected, answer, comment }) {
  if (typeof course !== 'string' || !/^[a-z]{2}-[a-z]{2}$/.test(course) ||
      !isText(exercise, 128) || !isText(prompt, 500) || !isText(expected, 500) ||
      !isText(answer, 500, { optional: true })) {
    throw new ApiError(400, 'report')
  }
  if (!reasons.includes(reason)) throw new ApiError(400, 'reportReason')
  if (!isText(comment, 1000, { optional: true, lines: true })) throw new ApiError(400, 'reportComment')
  return { course, exercise, reason, prompt, expected, answer, comment }
}

/** Push endpoints are capability URLs; they are stored and compared exactly as sent. */
export function readEndpoint(value) {
  if (typeof value !== 'string' || !value || value.length > 2048 || /[\s\p{Cc}]/u.test(value)) {
    throw new ApiError(400, 'subscription')
  }
  return value
}

// DER prefix of a P-256 SubjectPublicKeyInfo for an uncompressed point.
const spkiPrefix = Buffer.from('3059301306072a8648ce3d020106082a8648ce3d030107034200', 'hex')

function isPublicPoint(value) {
  if (typeof value !== 'string' || !/^[\w-]{87}=?$/.test(value)) return false
  const point = Buffer.from(value, 'base64url')
  if (point.length !== 65 || point[0] !== 4) return false
  try {
    // OpenSSL rejects points that are not on the curve.
    createPublicKey({ key: Buffer.concat([spkiPrefix, point]), format: 'der', type: 'spki' })
    return true
  } catch {
    return false
  }
}

/**
 * Whether the server may post to this URL: HTTPS on the default port, without
 * credentials, at one of the push service hosts or a subdomain of one.
 */
export function isPushEndpoint(url, hosts) {
  const { hostname } = url
  return url.protocol === 'https:' && !url.username && !url.password && !url.port &&
    hosts.some(host => hostname === host || hostname.endsWith(`.${host}`))
}

/** Validates a PushSubscription JSON object; returns its endpoint. */
export function readSubscription(value, hosts) {
  if (!isObject(value) || !isObject(value.keys)) throw new ApiError(400, 'subscription')
  const endpoint = readEndpoint(value.endpoint)
  let url
  try {
    url = new URL(endpoint)
  } catch {
    throw new ApiError(400, 'subscription')
  }
  if (!isPushEndpoint(url, hosts)) throw new ApiError(400, 'pushService')
  const { p256dh, auth } = value.keys
  if (!isPublicPoint(p256dh) || typeof auth !== 'string' || !/^[\w-]{22}(?:==)?$/.test(auth)) {
    throw new ApiError(400, 'subscription')
  }
  return endpoint
}

/** Reminders stop at 23:00 local time, so later times could never fire. */
export function readTime(value) {
  if (typeof value !== 'string' || !/^(?:[01]\d|2[0-2]):[0-5]\d$/.test(value)) {
    throw new ApiError(400, 'reminderTime')
  }
  return value
}

/** Returns the canonical IANA name, e.g. `europe/rome` becomes `Europe/Rome`. */
export function readZone(value) {
  if (typeof value !== 'string' || value.length > 64 ||
      !/^[A-Za-z][\w+-]*(?:\/[\w+-]+)*$/.test(value)) {
    throw new ApiError(400, 'timeZone')
  }
  try {
    return new Intl.DateTimeFormat('en-US', { timeZone: value }).resolvedOptions().timeZone
  } catch {
    throw new ApiError(400, 'timeZone')
  }
}

export function readLanguage(value) {
  if (!languages.includes(value)) throw new ApiError(400, 'language')
  return value
}

/** A learner's local day is never more than a day away from the UTC date; allow some clock skew. */
export function readDay(value, time) {
  const today = Date.parse(new Date(time).toISOString().slice(0, 10))
  if (!isDay(value) || Math.abs(Date.parse(value) - today) > 2 * 86_400_000) {
    throw new ApiError(400, 'day')
  }
  return value
}
