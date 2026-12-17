export class ApiError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

export async function readBody(req, path) {
  const length = Number(req.headers['content-length'] ?? 0)
  if (path === '/api/logout' && !length && !req.headers['transfer-encoding']) return {}
  const type = req.headers['content-type']?.split(';', 1)[0].trim().toLowerCase()
  if (type !== 'application/json') throw new ApiError(415, 'Bitte sende JSON-Daten.')
  const limit = path === '/api/progress' ? 1024 * 1024 : 4096
  const tooLarge = new ApiError(413, 'Die gesendeten Daten sind zu groß.')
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
  throw new ApiError(400, 'Bitte sende ein gültiges JSON-Objekt.')
}

export function readUsername(value) {
  if (typeof value !== 'string' || !/^[A-Za-z0-9_]{3,24}$/.test(value)) {
    throw new ApiError(400, 'Benutzername: 3–24 Zeichen aus A–Z, a–z, 0–9 und _.')
  }
  return value
}

export function readPassword(value) {
  if (typeof value !== 'string' || !value.isWellFormed() || !value.trim() ||
      !/^.{8,128}$/su.test(value)) {
    throw new ApiError(400, 'Das Passwort muss 8–128 Zeichen lang sein und darf nicht nur Leerzeichen enthalten.')
  }
  return value
}

function isCount(value) {
  return Number.isSafeInteger(value) && value >= 0
}

function isLabel(value, max) {
  return typeof value === 'string' && value.length <= max && value.isWellFormed() &&
    !/[\u0000-\u001f\u007f]/u.test(value)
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

// Use UTC arithmetic on date-only labels, never on local midnight timestamps.
function monday(date) {
  const offset = (date.getUTCDay() + 6) % 7
  return new Date(date.getTime() - offset * 86_400_000).toISOString().slice(0, 10)
}

export function localWeek(time) {
  const date = new Date(time)
  return monday(new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate())))
}

// Only the public fields have a schema here. The client owns the remaining state.
export function validateProgress({ progress, revision }) {
  if (!isCount(revision)) throw new ApiError(400, 'Die Versionsnummer fehlt oder ist ungültig.')
  if (!isObject(progress) || !isLabel(progress.name, 30) || !progress.name.trim() ||
      !isLabel(progress.avatar, 32) || !isCount(progress.xp) || !isCount(progress.streak) ||
      !isObject(progress.days) || !safeTree(progress)) {
    throw new ApiError(400, 'Der Lernstand ist ungültig.')
  }
  const weeks = {}
  for (const [day, stats] of Object.entries(progress.days)) {
    const date = new Date(day)
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || !Number.isFinite(date.getTime()) ||
        date.toISOString().slice(0, 10) !== day || !isObject(stats) ||
        !isCount(stats.xp) || !isCount(stats.lessons)) {
      throw new ApiError(400, 'Die Tageswerte im Lernstand sind ungültig.')
    }
    const week = monday(date)
    weeks[week] = (weeks[week] ?? 0) + stats.xp
    if (!isCount(weeks[week])) throw new ApiError(400, 'Die Wochenpunkte sind zu hoch.')
  }
  return weeks
}
