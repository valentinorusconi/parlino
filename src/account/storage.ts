import { fresh, parseProgress, refresh, type Progress } from '../progress'

export type Remote = { username: string, p: Progress, revision: number }
export type Account = Remote & { base: Progress, sent?: Progress }
export type Profile = Account | { username: null, p: Progress }

// Every storage format has its own keys, so a tab still running an older version
// never reads, and never overwrites, progress it doesn't understand. Version 1
// entries are copied once and then left untouched.
const guestKey = 'parlino:guest:v2'
const accountKey = 'parlino:account:v2'
const keyFor = (profile: Profile) => profile.username === null ? guestKey : `parlino:pending:v2:${profile.username}`
const legacy = (key: string) => key.replace(/:v2(?=:|$)/, ':v1')

export function createStorage() {
  const last = new Map<string, string | null>()
  /** Keys kept in this tab's memory because storage failed. */
  const temporary = new Set<string>()
  /** Keys holding data this version can't read. They are never written. */
  const unreadable = new Set<string>()

  function read(key: string, initial: boolean) {
    const raw = localStorage.getItem(key)
    if (raw !== null || !initial) return raw
    const old = localStorage.getItem(legacy(key))
    if (old !== null) {
      try {
        localStorage.setItem(key, old)
      } catch {
        temporary.add(key)
      }
    }
    return old
  }

  // Share a single outbox per account. Read through before editing or accepting
  // a PUT: another tab can append changes even while we hold the network lock.
  function pull(profile: Profile, initial = false) {
    const key = keyFor(profile)
    const previous = last.get(key)
    let raw = previous
    try {
      if (!temporary.has(key) && !unreadable.has(key)) raw = read(key, initial)
      if (!initial && raw === previous) return
      last.set(key, raw ?? null)
      const data = raw && JSON.parse(raw)
      if (profile.username === null) {
        const p = parseProgress(data)
        if (raw && !p) unreadable.add(key)
        profile.p = refresh(p ?? fresh())
      } else if (!raw && previous && !initial) {
        // Another tab signed out after uploading the shared queue.
        profile.base = profile.p
        profile.sent = undefined
      } else if (data && Number.isSafeInteger(data.revision) && data.revision >= 0) {
        const base = parseProgress(data.base)
        const p = data.p === null ? base : parseProgress(data.p)
        if (p && base) {
          // A synchronised entry stores no progress of its own: `p === base` means nothing is pending.
          profile.base = base
          profile.p = p === base || JSON.stringify(p) === JSON.stringify(base) ? base : p
          profile.revision = data.revision
          profile.sent = parseProgress(data.sent) ?? undefined
        } else unreadable.add(key)
      } else if (raw) unreadable.add(key)
    } catch {
      // A corrupted entry or unavailable storage must not prevent startup.
      if (raw) unreadable.add(key)
      else temporary.add(key)
    }
  }
  function write(key: string, value: object | null) {
    if (unreadable.has(key)) return false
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
  /** The account this device was last signed in to, from its saved copy, so it also opens offline. */
  function account(): Account | null {
    let username: string | null = null
    try {
      username = localStorage.getItem(accountKey)
    } catch {
      return null
    }
    if (!username || !/^[A-Za-z0-9_]{3,24}$/.test(username)) return null
    const blank = fresh()
    const profile: Account = { username, p: blank, base: blank, revision: -1 }
    pull(profile, true)
    return profile.revision >= 0 && !unreadable.has(keyFor(profile)) ? profile : null
  }
  function save(profile: Profile) {
    if (profile.username === null) return write(guestKey, profile.p)
    const { p, base, revision, sent } = profile
    return write(keyFor(profile), { p: p === base ? null : p, base, revision, sent })
  }
  /** Open this account on the next start, or nothing but the guest profile. */
  function remember(username: string | null) {
    try {
      if (username) localStorage.setItem(accountKey, username)
      else localStorage.removeItem(accountKey)
    } catch {
      // Without storage the next start opens the guest profile and checks the session.
    }
  }
  /** Remove the device copy of a signed-out or deleted account. */
  function forget(profile: Account) {
    remember(null)
    write(keyFor(profile), null)
  }
  return {
    guest, account, pull, save, remember, forget,
    get guestTemporary() { return temporary.has(guestKey) || unreadable.has(guestKey) },
    clearGuest: () => write(guestKey, null),
  }
}
