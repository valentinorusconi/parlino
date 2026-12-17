import { parseProgress, refresh, type Progress, type Update } from '../progress'
import { api, ApiError, readAccount, withSession } from './api'
import { mergeProgress } from './merge'
import { createStorage, type Account, type Profile, type Remote } from './storage'

const local = 'Auf diesem Gerät gespeichert'
const temporary = 'Nur in diesem Tab gespeichert'
const synced = 'Synchronisiert'
const expired = 'Sitzung beendet. Bitte erneut anmelden.'
const busy = 'Bitte warte, bis der aktuelle Vorgang abgeschlossen ist.'

function reconcile(account: Account, remote: Remote) {
  if (remote.revision < account.revision) throw new Error('Veralteter Serverstand.')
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
      if (!valid) throw new Error('Die Lernstände konnten nicht zusammengeführt werden.')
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
  let profile = storage.guest()
  let status = storage.guestTemporary ? temporary : local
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
    return { p: profile.p, username: profile.username, ready: !changing, status, ...actions, login, register, retry }
  }
  let view = snapshot()
  function publish(message = status) {
    status = message
    view = snapshot()
    listeners.forEach(listener => listener())
  }
  function select(next: Profile, message: string) {
    profile = next
    actions = bind(next)
    publish(message)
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
      if (!remote) throw new Error('Anmeldung fehlgeschlagen.')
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
    if (account.p === account.base) return publish('Verbindung zum Server unterbrochen')
    const saved = storage.save(account)
    publish(`${saved ? local : temporary} · Synchronisierung ausstehend`)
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
          if (target.p !== target.base) throw new Error('Bitte synchronisiere zuerst deinen Lernstand.')
          const result = await api<{ ok: boolean }>('/api/logout', {})
          if (!result?.ok) throw new Error('Abmeldung fehlgeschlagen.')
        }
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
      if (remote?.username !== account.username) return select(storage.guest(), expired)
      storage.pull(account)
      reconcile(account, remote)
      requested = false
      if (account.p === account.base) break
      const { p: progress, revision } = account
      account.sent = progress
      storage.save(account)
      publish('Wird synchronisiert …')
      try {
        const result = await api<{ revision: number }>('/api/progress', { progress, revision }, 'PUT')
        if (!Number.isSafeInteger(result?.revision) || result.revision <= revision) {
          throw new Error('Die Speicherung konnte nicht bestätigt werden.')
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
          if (error instanceof ApiError && error.status === 401) return select(storage.guest(), expired)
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
        return publish('Der Lernstand konnte nicht geladen werden. Bitte erneut versuchen.')
      }
      if (account.p === account.base) return
    }
    if (saving) requested = true
    else saving = drain(account)
    await saving
  }
  function retry() { void sync() }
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
