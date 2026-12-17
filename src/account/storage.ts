import { fresh, parseProgress, refresh, type Progress } from '../progress'

export type Remote = { username: string, p: Progress, revision: number }
export type Account = Remote & { base: Progress, sent?: Progress }
export type Profile = Account | { username: null, p: Progress }

const guestKey = 'parlino:guest:v1'
const keyFor = (profile: Profile) => profile.username === null ? guestKey : `parlino:pending:v1:${profile.username}`

export function createStorage() {
  const last = new Map<string, string | null>()
  const temporary = new Set<string>()

  // Share a single outbox per account. Read through before editing or accepting
  // a PUT: another tab can append changes even while we hold the network lock.
  function pull(profile: Profile, initial = false) {
    const key = keyFor(profile)
    const previous = last.get(key)
    let raw = previous
    try {
      if (!temporary.has(key)) raw = localStorage.getItem(key)
      if (!initial && raw === previous) return
      last.set(key, raw ?? null)
      const data = raw && JSON.parse(raw)
      if (profile.username === null) {
        profile.p = refresh(parseProgress(data) ?? fresh())
      } else if (!raw && previous && !initial) {
        // Another tab has acknowledged the shared queue.
        profile.base = profile.p
        profile.sent = undefined
      } else if (data && Number.isSafeInteger(data.revision) && data.revision >= 0) {
        const p = parseProgress(data.p)
        const base = parseProgress(data.base)
        if (p && base) {
          profile.p = p
          profile.base = base
          profile.revision = data.revision
          profile.sent = parseProgress(data.sent) ?? undefined
        }
      }
    } catch {
      // A corrupted entry or unavailable storage must not prevent startup.
      temporary.add(key)
    }
  }
  function write(key: string, value: object | null) {
    const raw = value && JSON.stringify(value)
    last.set(key, raw)
    try {
      if (raw) localStorage.setItem(key, raw)
      else localStorage.removeItem(key)
      temporary.delete(key)
      return true
    } catch {
      // Keep this tab's copy, including deletions, over any stale disk data.
      temporary.add(key)
      return false
    }
  }
  function guest(): Profile {
    const profile = { username: null, p: fresh() }
    pull(profile, true)
    return profile
  }
  function save(profile: Profile) {
    if (profile.username === null) return write(guestKey, profile.p)
    const { p, base, revision, sent } = profile
    return write(keyFor(profile), p === base ? null : { p, base, revision, sent })
  }
  return {
    guest, pull, save,
    get guestTemporary() { return temporary.has(guestKey) },
    clearGuest: () => write(guestKey, null),
  }
}
