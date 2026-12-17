import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { courseOf, fresh, inCourse, loseHeart, type Progress } from '../progress'
import { api } from './api'
import { createLearner } from './learner'

const disk = new Map<string, string>()
const request = vi.fn<typeof fetch>()
const json = (data: unknown, status = 200) => Response.json(data, { status })
const session = (username: string, progress: Progress | null = null, revision = 0) =>
  json({ user: { username }, progress, revision })

beforeEach(() => {
  disk.clear()
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => disk.get(key) ?? null,
    setItem: (key: string, value: string) => disk.set(key, value),
    removeItem: (key: string) => disk.delete(key),
  })
  vi.stubGlobal('fetch', request.mockReset())
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

it('starts synchronously, survives reload before /me resolves and tolerates blocked storage', () => {
  const learner = createLearner()
  const { ready, update } = learner.getSnapshot()
  expect(ready).toBe(true)
  update(p => ({ ...p, xp: p.xp + 10 }))
  update(p => ({ ...p, xp: p.xp + 20 }))
  expect(createLearner().getSnapshot().p.xp).toBe(30)
  vi.stubGlobal('localStorage', undefined)
  const blocked = createLearner()
  blocked.getSnapshot().update(p => ({ ...p, xp: 5 }))
  expect(blocked.getSnapshot().p.xp).toBe(5)
  expect(blocked.getSnapshot().status).toBe('temporary')
})

it('uses cookie-based JSON requests and reports German server and transport errors', async () => {
  request.mockResolvedValueOnce(json({ members: [] }))
    .mockResolvedValueOnce(json({ error: 'Benutzername oder Passwort ist falsch.' }, 401))
    .mockRejectedValueOnce(new TypeError('Failed to fetch'))
  expect(await api('/api/community')).toEqual({ members: [] })
  expect(request.mock.calls[0]).toMatchObject(['/api/community', { method: 'GET', credentials: 'same-origin' }])
  const { login } = createLearner().getSnapshot()
  await expect(login('Anna', 'passphrase')).rejects.toThrow('Passwort ist falsch')
  expect(request.mock.calls[1]).toMatchObject(['/api/login', {
    method: 'POST', body: JSON.stringify({ username: 'Anna', password: 'passphrase' }),
  }])
  await expect(login('Anna', 'passphrase')).rejects.toThrow('offline')
  expect([...disk.values()].join('')).not.toContain('passphrase')
})

it('rejects damaged server progress rather than saving a blank profile over it', async () => {
  request.mockResolvedValueOnce(session('Anna', { ...fresh(), xp: -1 }, 1))
  const learner = createLearner()
  await expect(learner.getSnapshot().login('Anna', 'passphrase')).rejects.toThrow('progress')
  expect(learner.getSnapshot().username).toBeNull()
  expect(request).toHaveBeenCalledTimes(1)
})

// Simulate another device changing the same revision or another tab changing
// the browser cookie. A PUT targets whoever owns the cookie at dispatch time.
function backend() {
  const server = {
    user: null as string | null,
    records: new Map<string, { p: Progress, revision: number }>(),
    offline: false,
    beforePut: () => {},
    afterPut: () => {},
  }
  request.mockImplementation(async (path, init) => {
    if (server.offline) throw new TypeError('Network offline')
    const body = JSON.parse(String(init?.body ?? '{}'))
    if (path === '/api/login' || path === '/api/register') server.user = body.username
    if (path === '/api/logout') {
      server.user = null
      return json({ ok: true })
    }
    const { user, records } = server
    if (path === '/api/progress' && user) {
      server.beforePut()
      if (body.revision !== (records.get(user)?.revision ?? 0)) return json({ error: 'Konflikt' }, 409)
      const revision = body.revision + 1
      records.set(user, { p: body.progress, revision })
      server.afterPut()
      return json({ revision })
    }
    if (!user) return json({ user: null })
    const record = records.get(user)
    return session(user, record?.p, record?.revision)
  })
  return server
}

it('imports only on registration and ignores an earlier session probe and old callbacks', async () => {
  const server = backend()
  let finish!: (response: Response) => void
  request.mockImplementationOnce(() => new Promise(resolve => { finish = resolve }))
  const learner = createLearner()
  const probe = learner.sync()
  const guest = learner.getSnapshot()
  guest.update(p => ({ ...p, xp: 42 }))
  await guest.register('Anna', 'passphrase')
  finish(session('Previous'))
  await probe
  expect(server.records.get('Anna')?.p).toMatchObject({ name: 'Anna', xp: 42 })
  const anna = learner.getSnapshot()
  expect(anna.username).toBe('Anna')
  await anna.logout()
  expect(learner.getSnapshot().p.xp).toBe(0)
  learner.getSnapshot().update(p => ({ ...p, xp: 7 }))
  await learner.getSnapshot().login('Bruno', 'passphrase')
  anna.update(p => ({ ...p, xp: 500 }))
  await anna.logout()
  expect(learner.getSnapshot()).toMatchObject({ username: 'Bruno', p: { xp: 0 } })
  expect(server.records.has('Bruno')).toBe(false)
  await learner.getSnapshot().logout()
  expect(learner.getSnapshot().p.xp).toBe(7)
})

it('rebases a 409 against the latest edit, including changes made during the first PUT', async () => {
  const server = backend()
  const learner = createLearner()
  await learner.getSnapshot().login('Anna', 'passphrase')
  const { update } = learner.getSnapshot()
  server.beforePut = () => {
    server.beforePut = () => {}
    update(p => ({ ...p, xp: p.xp + 20 }))
    server.records.set('Anna', { p: inCourse({ ...fresh(), xp: 40 }, 'de-it', c => ({ ...c, done: ['b'] })), revision: 1 })
  }
  update(p => inCourse({ ...p, xp: 10 }, 'de-it', c => ({ ...c, done: ['a'] })))
  await learner.sync()
  expect(learner.getSnapshot()).toMatchObject({ status: 'synced', p: { xp: 70 } })
  expect(server.records.get('Anna')).toEqual({ p: learner.getSnapshot().p, revision: 2 })
  expect([...courseOf(learner.getSnapshot().p).done].sort()).toEqual(['a', 'b'])
})

it('counts separate identical increments when a 409 proves our PUT was rejected', async () => {
  const server = backend()
  const learner = createLearner()
  await learner.getSnapshot().login('Anna', 'passphrase')
  server.beforePut = () => {
    server.beforePut = () => {}
    server.records.set('Anna', { p: { ...fresh(), name: 'Anna', xp: 10 }, revision: 1 })
  }
  learner.getSnapshot().update(p => ({ ...p, xp: p.xp + 10 }))
  await learner.sync()
  expect(server.records.get('Anna')?.p.xp).toBe(20)
})

it('recovers after a lost acknowledgement and reload without counting a lesson twice', async () => {
  const server = backend()
  const learner = createLearner()
  await learner.getSnapshot().login('Anna', 'passphrase')
  const { update } = learner.getSnapshot()
  server.afterPut = () => {
    server.afterPut = () => {}
    server.offline = true
    update(p => ({ ...p, xp: p.xp + 5 }))
    throw new TypeError('Response lost')
  }
  update(p => ({ ...p, xp: 20 }))
  await learner.sync()
  expect(server.records.get('Anna')?.p.xp).toBe(20)
  expect(learner.getSnapshot().status).toBe('pending')
  expect([...disk.values()].join('')).not.toContain('passphrase')
  server.offline = false
  const reloaded = createLearner()
  await reloaded.sync()
  expect(server.records.get('Anna')).toMatchObject({ revision: 2, p: { xp: 25 } })
  expect(reloaded.getSnapshot()).toMatchObject({ username: 'Anna', status: 'synced', p: { xp: 25 } })
})

it('never sends a pending save to a different cookie owner with the same revision', async () => {
  const server = backend()
  const learner = createLearner()
  await learner.getSnapshot().login('Anna', 'passphrase')
  server.offline = true
  learner.getSnapshot().update(p => ({ ...p, xp: 15 }))
  await learner.sync()
  await expect(learner.getSnapshot().logout()).rejects.toThrow('offline')
  expect(learner.getSnapshot().username).toBe('Anna')
  server.user = 'Bruno'
  server.offline = false
  await learner.sync()
  expect(server.records.size).toBe(0)
  expect(learner.getSnapshot().username).toBeNull()
  await learner.getSnapshot().login('Anna', 'passphrase')
  expect(server.records.get('Anna')?.p.xp).toBe(15)
  expect(server.records.has('Bruno')).toBe(false)
})

it('waits for in-flight edits before revoking the cookie', async () => {
  const server = backend()
  const learner = createLearner()
  await learner.getSnapshot().login('Anna', 'passphrase')
  const { update, logout } = learner.getSnapshot()
  server.afterPut = () => {
    server.afterPut = () => {}
    update(p => ({ ...p, xp: p.xp + 15 }))
  }
  update(p => ({ ...p, xp: 10 }))
  await logout()
  expect(server.records.get('Anna')).toMatchObject({ revision: 2, p: { xp: 25 } })
  expect(server.user).toBeNull()
  expect(learner.getSnapshot().username).toBeNull()
})

it('keeps the queue retryable when only the PUT fails during sign-out', async () => {
  const server = backend()
  const learner = createLearner()
  await learner.getSnapshot().login('Anna', 'passphrase')
  server.beforePut = () => { throw new TypeError('Network interrupted') }
  learner.getSnapshot().update(p => ({ ...p, xp: 15 }))
  await expect(learner.getSnapshot().logout()).rejects.toThrow('offline')
  expect(learner.getSnapshot().status).toBe('pending')
  server.beforePut = () => {}
  await learner.sync()
  expect(server.records.get('Anna')?.p.xp).toBe(15)
})

it('keeps guest and account data separate even when only tab memory is available', async () => {
  const server = backend()
  vi.stubGlobal('localStorage', undefined)
  const learner = createLearner()
  learner.getSnapshot().update(p => ({ ...p, xp: 15 }))
  await learner.getSnapshot().register('Anna', 'passphrase')
  await learner.getSnapshot().logout()
  expect(server.records.get('Anna')?.p.xp).toBe(15)
  expect(learner.getSnapshot().p.xp).toBe(0)
  expect(learner.getSnapshot().status).toBe('temporary')
})

it('retains both offline edits across tabs and a reload, and avoids replay after another tab syncs', async () => {
  const server = backend()
  server.user = 'Anna'
  const first = createLearner()
  const second = createLearner()
  await Promise.all([first.sync(), second.sync()])
  server.offline = true
  first.getSnapshot().update(p => ({ ...p, xp: p.xp + 10 }))
  second.getSnapshot().update(p => ({ ...p, xp: p.xp + 20 }))
  await Promise.all([first.sync(), second.sync()])
  server.offline = false
  await createLearner().sync()
  expect(server.records.get('Anna')?.p.xp).toBe(30)
  await first.sync()
  expect(server.records.get('Anna')?.p.xp).toBe(30)
})

it('deletes the account but keeps its progress as the guest profile', async () => {
  const server = backend()
  const learner = createLearner()
  await learner.getSnapshot().register('Anna', 'passphrase')
  learner.getSnapshot().update(p => ({ ...p, xp: 40 }))
  await learner.sync()
  request.mockImplementationOnce(async (path, init) => {
    expect(path).toBe('/api/delete')
    expect(JSON.parse(String(init?.body))).toEqual({ password: 'passphrase' })
    server.user = null
    return json({ ok: true })
  })
  await learner.getSnapshot().deleteAccount('passphrase')
  expect(learner.getSnapshot()).toMatchObject({ username: null, p: { xp: 40 } })
  expect(createLearner().getSnapshot()).toMatchObject({ username: null, p: { xp: 40 } })
})

it('refreshes on a clock tick and persists the refreshed guest state', () => {
  vi.useFakeTimers()
  const learner = createLearner()
  learner.getSnapshot().update(loseHeart)
  expect(learner.getSnapshot().p.hearts).toBe(4)
  vi.advanceTimersByTime(30 * 60_000)
  learner.tick()
  expect(learner.getSnapshot().p.hearts).toBe(5)
  expect(JSON.parse([...disk.values()][0]).hearts).toBe(5)
})

it('keeps the account progress on deletion even when an older guest profile has progress', async () => {
  const server = backend()
  server.records.set('Anna', { p: { ...fresh(), name: 'Anna', xp: 300 }, revision: 1 })
  const learner = createLearner()
  learner.getSnapshot().update(p => ({ ...p, xp: 12 }))
  await learner.getSnapshot().login('Anna', 'passphrase')
  learner.getSnapshot().update(p => ({ ...p, xp: p.xp + 20 }))
  await learner.sync()
  request.mockImplementationOnce(async () => {
    server.user = null
    return json({ ok: true })
  })
  await learner.getSnapshot().deleteAccount('passphrase')
  expect(learner.getSnapshot()).toMatchObject({ username: null, p: { xp: 320 } })
  expect([...disk.keys()].filter(key => key.includes('Anna'))).toEqual([])
  expect(createLearner().getSnapshot()).toMatchObject({ username: null, p: { xp: 320 } })
})

it('opens the signed-in account from its saved copy, also offline, and forgets it on sign-out', async () => {
  const server = backend()
  const learner = createLearner()
  await learner.getSnapshot().login('Anna', 'passphrase')
  learner.getSnapshot().update(p => ({ ...p, xp: 40, welcomed: true }))
  await learner.sync()
  server.offline = true
  const offline = createLearner()
  expect(offline.getSnapshot()).toMatchObject({ username: 'Anna', p: { xp: 40, welcomed: true }, status: 'syncing' })
  await offline.sync()
  expect(offline.getSnapshot().status).toBe('offline')
  offline.getSnapshot().update(p => ({ ...p, xp: p.xp + 5 }))
  server.offline = false
  await offline.sync()
  expect(server.records.get('Anna')).toMatchObject({ p: { xp: 45 }, revision: 2 })
  await offline.getSnapshot().logout()
  expect([...disk.keys()].filter(key => key.includes('Anna') || key.includes('account'))).toEqual([])
  expect(createLearner().getSnapshot().username).toBeNull()
})

it('opens the guest profile when the saved session belongs to nobody any more', async () => {
  const server = backend()
  await createLearner().getSnapshot().login('Anna', 'passphrase')
  server.user = null
  const learner = createLearner()
  expect(learner.getSnapshot().username).toBe('Anna')
  await learner.sync()
  expect(learner.getSnapshot()).toMatchObject({ username: null, status: 'expired' })
  expect(createLearner().getSnapshot().username).toBeNull()
})

it('copies version 1 progress once and never writes over progress it cannot read', () => {
  const { version: _, settings, courses, course, welcomed, ...shared } = { ...fresh(), xp: 75 }
  const v1 = { ...shared, version: 1, course: 'de-it', settings: { ...settings, theme: undefined }, done: ['a'],
    mastered: [], chests: [], mistakes: [], favorites: [], review: {} }
  disk.set('parlino:guest:v1', JSON.stringify(v1))
  const migrated = createLearner()
  expect(migrated.getSnapshot().p).toMatchObject({ version: 2, xp: 75, welcomed: true })
  migrated.getSnapshot().update(p => ({ ...p, xp: 80 }))
  expect(JSON.parse(disk.get('parlino:guest:v1')!).xp).toBe(75)
  expect(JSON.parse(disk.get('parlino:guest:v2')!).xp).toBe(80)

  const newer = JSON.stringify({ version: 3, xp: 999 })
  disk.set('parlino:guest:v2', newer)
  const learner = createLearner()
  expect(learner.getSnapshot()).toMatchObject({ status: 'temporary', p: { xp: 0 } })
  learner.getSnapshot().update(p => ({ ...p, xp: 5 }))
  expect(learner.getSnapshot().p.xp).toBe(5)
  expect(disk.get('parlino:guest:v2')).toBe(newer)
})
