import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { enablePush } from './push'

const request = vi.fn<typeof fetch>()
const json = (data: unknown, status = 200) => Response.json(data, { status })
const requestPermission = vi.fn(async () => 'granted')
const subscribe = vi.fn(async () => ({ toJSON: () => ({ endpoint: 'https://push.example/1' }) }))
const key = Buffer.from([4, ...Array(64).fill(7)]).toString('base64url')

beforeEach(() => {
  vi.stubEnv('PROD', true)
  const Notification = { requestPermission: requestPermission.mockClear() }
  vi.stubGlobal('window', { PushManager: class {}, Notification })
  vi.stubGlobal('Notification', Notification)
  vi.stubGlobal('navigator', {
    userAgent: '',
    serviceWorker: { ready: Promise.resolve({ pushManager: { getSubscription: async () => null, subscribe: subscribe.mockClear() } }) },
  })
  vi.stubGlobal('fetch', request.mockReset())
})
afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

it('asks for permission only once the server has a key for reminders', async () => {
  // A static deployment answers with its HTML page.
  request.mockResolvedValueOnce(new Response('<!doctype html>', { status: 404 }))
  await expect(enablePush('18:00', 'de')).rejects.toThrow('unsupported')
  expect(requestPermission).not.toHaveBeenCalled()

  request.mockResolvedValueOnce(json({ key })).mockResolvedValueOnce(json({ ok: true }))
  await enablePush('18:00', 'de')
  expect(requestPermission).toHaveBeenCalledTimes(1)
  expect(request.mock.calls.map(([path]) => path)).toEqual(['/api/push', '/api/push', '/api/push/subscribe'])
  expect(JSON.parse(String(request.mock.calls[2][1]?.body))).toMatchObject({ time: '18:00', lang: 'de' })
})

it('reports a refused permission as blocked and doesn’t subscribe', async () => {
  requestPermission.mockResolvedValueOnce('denied')
  request.mockResolvedValueOnce(json({ key }))
  await expect(enablePush('18:00', 'de')).rejects.toThrow('blocked')
  expect(subscribe).not.toHaveBeenCalled()
})
