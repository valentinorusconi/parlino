import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { cleanReport, flushReports, sendReport, type Entry } from './outbox'

const disk = new Map<string, string>()
const request = vi.fn<typeof fetch>()
const json = (data: unknown, status = 200) => Response.json(data, { status })
const offline = () => new TypeError('Failed to fetch')
const report = (exercise: string): Entry => ({
  course: 'de-it', exercise, reason: 'accept', prompt: 'Guten Morgen!', expected: 'Buongiorno!', answer: 'Buon giorno!', comment: '',
})
const [a, b, c, d] = ['a', 'b', 'c', 'd'].map(report)
const outbox = 'parlino:reports:v1'
const queued = () => JSON.parse(disk.get(outbox) ?? '[]')
const sent = () => request.mock.calls.map(([, init]) => JSON.parse(String(init?.body)).exercise)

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
  vi.unstubAllGlobals()
})

it('drops reports the server refuses, so they never hold back later ones', async () => {
  disk.set(outbox, JSON.stringify([a, b, c, d]))
  request.mockResolvedValueOnce(json({ error: 'invalid' }, 400))
    .mockResolvedValueOnce(json({ ok: true }))
    .mockResolvedValueOnce(json({ error: 'too large' }, 413))
    .mockResolvedValueOnce(json({ ok: true }))
  await flushReports()
  expect(sent()).toEqual(['a', 'b', 'c', 'd'])
  expect(disk.has(outbox)).toBe(false)
})

it('keeps a report and the ones after it, in order, after a network or server error or a rate limit', async () => {
  disk.set(outbox, JSON.stringify([a, b, c, d]))
  request.mockResolvedValueOnce(json({ ok: true })).mockResolvedValueOnce(json({ error: 'busy' }, 503))
  await flushReports()
  expect(queued()).toEqual([b, c, d])
  request.mockResolvedValueOnce(json({ ok: true })).mockResolvedValueOnce(json({ error: 'later' }, 429))
  await flushReports()
  request.mockRejectedValueOnce(offline())
  await flushReports()
  expect(queued()).toEqual([c, d])
  request.mockImplementation(async () => json({ ok: true }))
  await flushReports()
  expect(sent()).toEqual(['a', 'b', 'b', 'c', 'c', 'c', 'd'])
  expect(disk.has(outbox)).toBe(false)
})

it('queues a report from the dialog only when sending it later can help', async () => {
  request.mockRejectedValueOnce(offline())
  expect(await sendReport(a)).toBe(false)
  request.mockResolvedValueOnce(json({ error: 'Die Meldung ist ungültig.' }, 400))
  await expect(sendReport(b)).rejects.toThrow('Die Meldung ist ungültig.')
  expect(queued()).toEqual([a])
  // Once a report gets through, the queued ones follow.
  request.mockImplementation(async () => json({ ok: true }))
  expect(await sendReport(c)).toBe(true)
  await flushReports()
  expect(sent()).toEqual(['a', 'b', 'c', 'a'])
  expect(disk.has(outbox)).toBe(false)
})

it('keeps a report queued while a flush is waiting for the server', async () => {
  disk.set(outbox, JSON.stringify([a]))
  let respond = (_: Response) => {}
  request.mockImplementationOnce(() => new Promise<Response>(resolve => { respond = resolve }))
    .mockRejectedValueOnce(offline())
  const flushing = flushReports()
  await vi.waitFor(() => expect(request).toHaveBeenCalledTimes(1))
  expect(await sendReport(b)).toBe(false)
  respond(json({ ok: true }))
  await flushing
  expect(queued()).toEqual([b])
})

it('sends each report once when two tabs flush at the same time', async () => {
  let held = Promise.resolve()
  const locks = {
    request: vi.fn((_: string, task: () => Promise<void>) => {
      const run = held.then(task)
      held = run.catch(() => {})
      return run
    }),
  }
  vi.stubGlobal('navigator', { locks })
  disk.set(outbox, JSON.stringify([a, b]))
  request.mockImplementation(async () => json({ ok: true }))
  // A fresh module instance stands for the second tab, which shares the storage and the locks.
  vi.resetModules()
  const other = await import('./outbox')
  await Promise.all([flushReports(), other.flushReports()])
  expect(sent()).toEqual(['a', 'b'])
  expect(locks.request).toHaveBeenCalledWith('parlino:reports', expect.any(Function))
})

it('cleans text the way the server checks it and counts code points', () => {
  const pizza = '🍕'
  const entry = cleanReport({
    ...a, prompt: '\u200eCiao\u2028mondo\t!\u202e', expected: `${pizza.repeat(499)}x${pizza}`, answer: `\ud83d${'x'.repeat(9)}`,
    comment: ' Zeile 1\r\nZeile 2\u2029\u0085Zeile\u00003 ',
  })
  expect(entry).toEqual({
    ...a, prompt: 'Ciao mondo !', expected: `${pizza.repeat(499)}x`, answer: `\uFFFD${'x'.repeat(9)}`,
    comment: 'Zeile 1\nZeile 2\n\nZeile 3',
  })
  // readReport in server/input.mjs; \p{Cs} stands for its isWellFormed() check.
  const hidden = /[\p{Cc}\p{Zl}\p{Zp}\p{Bidi_Control}\p{Cs}]/u
  for (const [field, text] of Object.entries(entry)) {
    expect(hidden.test(field === 'comment' ? text.replaceAll('\n', '') : text), field).toBe(false)
  }
})
