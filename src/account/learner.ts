import { parseProgress, refresh, type Progress, type Update } from '../progress'
import { api, ApiError, readAccount, withSession } from './api'
import { mergeProgress } from './merge'
import { createStorage, type Account, type Profile, type Remote } from './storage'

/** Keys of the `status` messages. */
export type Status = 'local' | 'temporary' | 'synced' | 'syncing' | 'pending' | 'pendingTemporary'
  | 'offline' | 'expired' | 'failed'
const local: Status = 'local'
const temporary: Status = 'temporary'
const synced: Status = 'synced'
const expired: Status = 'expired'
const busy = 'busy'

function reconcile(account: Account, remote: Remote) {
  if (remote.revision < account.revision) throw new Error('stale')
  let next = account.p
  if (next === account.base) next = remote.p
  else if (remote.revision > account.revision) {
    // The server may have committed a PUT whose response never arrived. Only
    // replay changes made *after* that snapshot, including after a reload.
    const server = JSON.stringify(remote.p)
    if (account.sent && server === JSON.stringify(parseProgress(account.sent))) {
      if (server === JSON.stringify(parseProgress(next))) next = remote.p
    } else {
      const merged = mergeProgress(refresh(account.base), refresh(next), refresh(remote.p))
      const valid = parseProgress(merged)
      if (!valid) throw new Error('merge')
      next = valid
    }
  }
  if (remote.revision !== account.revision) account.sent = undefined
  account.p = refresh(next)
  account.base = remote.p
  account.revision = remote.revision
}

// One store per mounted learner. Updates are synchronous, including persistence;
// only the transport is asynchronous, never a React state updater or effect.
export function createLearner() {
  const storage = createStorage()
  const listeners = new Set<() => void>()
  // A signed-in device opens its saved copy of the account at once, also offline;
  // the first sync confirms the session.
  const cached = storage.account()
  let profile: Profile = cached ?? storage.guest()
  let status: Status = cached ? cached.p === cached.base ? 'syncing' : 'pending' : storage.guestTemporary ? temporary : local
  let changing = false
  let probe = 0
  let saving: Promise<void> | undefined
  let requested = false

  function bind(target: Profile) {
    const update: Update = fn => {
      // A delayed lesson callback still belongs to the profile it started on.
      if (profile !== target) return
      storage.pull(target)
      const next = fn(target.p)
      if (next === target.p) return
      target.p = next
      const saved = storage.save(target)
      publish(saved ? local : temporary)
      if (target.username !== null) retry()
    }
    return { update, logout: () => logout(target) }
  }
  let actions = bind(profile)
  const login = (u: string, p: string) => authenticate('login', u, p)
  const register = (u: string, p: string) => authenticate('register', u, p)
  function snapshot() {
    return {
      p: profile.p, username: profile.username, ready: !changing, status, ...actions, login, register, retry,
      changePassword, deleteAccount,
    }
  }
  let view = snapshot()
  function publish(message: Status = status) {
    status = message
    view = snapshot()
    listeners.forEach(listener => listener())
  }
  function select(next: Profile, message: Status) {
    profile = next
    actions = bind(next)
    publish(message)
  }
  /** The session ended elsewhere. Unsent changes stay queued for the next sign-in. */
  function expire() {
    storage.remember(null)
    select(storage.guest(), expired)
  }

  function open(remote: Remote, guest?: Progress) {
    const account: Account = { ...remote, base: remote.p }
    if (guest) {
      account.p = refresh({ ...guest, name: guest.name === 'Gast' ? remote.username : guest.name })
    } else {
      storage.pull(account, true)
      reconcile(account, remote)
    }
    const saved = storage.save(account)
    if (guest && saved) storage.clearGuest()
    storage.remember(account.username)
    select(account, account.p === account.base ? synced : saved ? local : temporary)
    return account
  }

  async function authenticate(mode: 'login' | 'register', username: string, password: string) {
    if (changing || profile.username !== null) throw new Error(busy)
    changing = true
    probe++
    publish()
    let account: Account
    try {
      const remote = await withSession(() => readAccount(`/api/${mode}`, { username: username.trim(), password }))
      if (!remote) throw new Error('login')
      storage.pull(profile)
      account = open(remote, mode === 'register' ? profile.p : undefined)
    } finally {
      changing = false
      publish()
    }
    if (account.p !== account.base) await sync()
    if (mode === 'register' && storage.guestTemporary && account.p === account.base) storage.clearGuest()
  }

  function pending(account: Account) {
    storage.pull(account)
    if (account.p === account.base) return publish('offline')
    const saved = storage.save(account)
    publish(saved ? 'pending' : 'pendingTemporary')
  }

  async function logout(target: Profile) {
    if (target !== profile || target.username === null) return
    if (changing) throw new Error(busy)
    changing = true
    publish()
    try {
      await saving
      if (target !== profile) return
      await withSession(async () => {
        storage.pull(target)
        if (target.p !== target.base) await upload(target)
        if (target !== profile) return
        const remote = await readAccount()
        if (remote?.username === target.username) {
          storage.pull(target)
          if (target.p !== target.base) throw new Error('unsynced')
          const result = await api<{ ok: boolean }>('/api/logout', {})
          if (!result?.ok) throw new Error('logout')
        }
        // Everything is uploaded: remove the account's copy from this device.
        if (target.p === target.base) storage.forget(target)
        else storage.remember(null)
        select(storage.guest(), storage.guestTemporary ? temporary : local)
      })
    } catch (error) {
      if (target === profile && target.p !== target.base) pending(target)
      throw error
    } finally {
      changing = false
      publish()
    }
  }

  async function upload(account: Account) {
    for (let attempt = 0; ; attempt++) {
      const remote = await readAccount()
      if (account !== profile) return
      if (remote?.username !== account.username) return expire()
      storage.pull(account)
      reconcile(account, remote)
      requested = false
      if (account.p === account.base) break
      const { p: progress, revision } = account
      account.sent = progress
      storage.save(account)
      publish('syncing')
      try {
        const result = await api<{ revision: number }>('/api/progress', { progress, revision }, 'PUT')
        if (!Number.isSafeInteger(result?.revision) || result.revision <= revision) {
          throw new Error('unconfirmed')
        }
        storage.pull(account)
        if (account.revision === revision) {
          account.revision = result.revision
          account.base = progress
          account.sent = undefined
        }
        break
      } catch (error) {
        if (!(error instanceof ApiError) || error.status !== 409) throw error
        // A 409 proves this wasn't a lost acknowledgement, even if both
        // devices happened to earn exactly the same XP.
        storage.pull(account)
        account.sent = undefined
        storage.save(account)
        if (attempt >= 2) throw error
      }
    }
    storage.save(account)
    if (account === profile && account.p === account.base) publish(synced)
  }

  async function drain(account: Account) {
    try {
      do {
        requested = false
        try {
          await withSession(() => upload(account))
          if (account.p !== account.base) requested = true
        } catch (error) {
          if (account !== profile) return
          if (error instanceof ApiError && error.status === 401) return expire()
          pending(account)
        }
      } while (requested && profile === account)
    } finally {
      saving = undefined
    }
  }

  async function sync(): Promise<void> {
    if (changing) return
    let account = profile
    if (account.username === null) {
      const id = ++probe
      const before = account.p
      const remote = await readAccount().catch(() => null)
      if (!remote || id !== probe || account.p !== before) return
      try {
        account = open(remote)
      } catch {
        return publish('failed')
      }
      if (account.p === account.base) return
    }
    if (saving) requested = true
    else saving = drain(account)
    await saving
  }
  function retry() { void sync() }

  async function changePassword(current: string, password: string) {
    if (profile.username === null) throw new Error('account')
    await withSession(() => api<{ ok: boolean }>('/api/password', { current, password }))
  }

  /** Delete the account on the server. The learning progress stays on this device as the guest profile. */
  async function deleteAccount(password: string) {
    const target = profile
    if (target.username === null) throw new Error('account')
    if (changing) throw new Error(busy)
    changing = true
    publish()
    try {
      await saving
      await withSession(async () => {
        const result = await api<{ ok: boolean }>('/api/delete', { password })
        if (!result?.ok) throw new Error('request')
      })
      storage.pull(target)
      // The account's progress replaces any older guest profile on this device.
      const kept = target.p
      storage.forget(target)
      const guest = storage.guest()
      guest.p = kept
      storage.save(guest)
      select(guest, storage.guestTemporary ? temporary : local)
    } finally {
      changing = false
      publish()
    }
  }
  function tick() {
    actions.update(refresh)
    // Daily counters can change at midnight without a persisted field changing.
    publish()
    if (profile.username !== null && !saving) retry()
  }
  function subscribe(listener: () => void) {
    listeners.add(listener)
    return () => {
      listeners.delete(listener)
      if (!listeners.size) probe++
    }
  }
  return { getSnapshot: () => view, subscribe, sync, tick }
}
