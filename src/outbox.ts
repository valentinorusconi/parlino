import { api, ApiError } from './account/api'

export const reasons = ['accept', 'audio', 'translation', 'other'] as const
export type Reason = typeof reasons[number]
export interface Entry {
  course: string; exercise: string; reason: Reason; prompt: string; expected: string; answer: string; comment: string
}

// The server rejects control characters, line and paragraph separators, bidi controls and
// broken surrogates, and counts code points (readReport in server/input.mjs).
function line(text: string) {
  return text.replace(/\p{Cs}/gu, '\uFFFD').replace(/\p{Bidi_Control}/gu, '').replace(/[\p{Cc}\p{Zl}\p{Zp}]+/gu, ' ')
}
function cut(text: string, length: number) {
  return [...text.trim()].slice(0, length).join('')
}

/** A report the server accepts. Only the comment keeps line breaks. */
export function cleanReport(entry: Entry): Entry {
  return {
    ...entry, exercise: cut(line(entry.exercise), 128), prompt: cut(line(entry.prompt), 500),
    expected: cut(line(entry.expected), 500), answer: cut(line(entry.answer), 500),
    comment: cut(entry.comment.split(/\r\n?|[\n\u0085\u2028\u2029]/).map(line).join('\n'), 1000),
  }
}

const outbox = 'parlino:reports:v1'
function queued(): Entry[] {
  try {
    const entries = JSON.parse(localStorage.getItem(outbox) ?? '[]')
    return Array.isArray(entries) ? entries : []
  } catch {
    return []
  }
}
function store(entries: Entry[]) {
  try {
    if (entries.length) localStorage.setItem(outbox, JSON.stringify(entries.slice(-50)))
    else localStorage.removeItem(outbox)
  } catch { /* Reports are best effort. */ }
}
/** Remove one sent report, keeping any that were queued in the meantime. */
function remove(entry: Entry) {
  const entries = queued()
  const i = entries.findIndex(other => JSON.stringify(other) === JSON.stringify(entry))
  if (i >= 0) store(entries.filter((_, j) => j !== i))
}

// Network and server errors, timeouts and rate limits may pass later. Any other rejection
// would fail again and hold back every later report.
function temporary(error: unknown) {
  const status = error instanceof ApiError ? error.status : 0
  return status === 0 || status === 408 || status === 429 || status >= 500
}

/**
 * Send a report, or queue it when the network or the server fails. Resolves to whether
 * it was sent; rejects when the server refused it for good.
 */
export async function sendReport(entry: Entry) {
  try {
    await api('/api/report', entry)
  } catch (error) {
    if (!temporary(error)) throw error
    store([...queued(), entry])
    return false
  }
  // The server is reachable: send what was queued before.
  void flushReports()
  return true
}

let previous = Promise.resolve()
// Web Locks keep tabs from sending the same report twice; without them, at least this tab sends it once.
async function exclusive(task: () => Promise<void>) {
  const locks = globalThis.navigator?.locks
  if (locks) return await locks.request('parlino:reports', task)
  const run = previous.then(task)
  previous = run.catch(() => {})
  return await run
}

/** Send queued reports, oldest first, until the server is out of reach again. */
export function flushReports() {
  return exclusive(async () => {
    // Read the queue only now: another tab may have sent part of it while this one waited.
    for (const entry of queued()) {
      try {
        await api('/api/report', entry)
      } catch (error) {
        if (temporary(error)) return
      }
      remove(entry)
    }
  })
}
