import { afterEach, beforeEach, expect, it, vi } from 'vitest'

const request = vi.fn<typeof fetch>()
const reasons: string[] = []
let page: EventTarget

beforeEach(() => {
  reasons.length = 0
  // A browser that plays MP3 but has no installed voices, so every fallback reports an error.
  page = Object.assign(new EventTarget(), { Audio: class { canPlayType() { return 'maybe' } pause() {} } })
  page.addEventListener('parlino:speech-error', event => reasons.push((event as CustomEvent).detail.reason))
  vi.stubGlobal('window', page)
  vi.stubGlobal('fetch', request.mockReset())
  vi.resetModules()
})
afterEach(() => {
  vi.unstubAllGlobals()
})

async function speaking() {
  const { selectVoice, speak } = await import('./audio')
  selectVoice('de-xx', 'de-DE')
  return async (text: string) => {
    const before = reasons.length
    speak(text)
    await vi.waitFor(() => expect(reasons).toHaveLength(before + 1))
  }
}

it('falls back to installed voices at once while a course has no speech pack', async () => {
  request.mockImplementation(async () => new Response('Not found', { status: 404 }))
  const say = await speaking()
  await say('Hallo')
  await say('Tschüss')
  expect(request).toHaveBeenCalledTimes(1)
  page.dispatchEvent(new Event('online'))
  await say('Hallo')
  expect(request).toHaveBeenCalledTimes(2)
  expect(reasons).toEqual(['unsupported', 'unsupported', 'unsupported'])
})

it('asks again after a request that was stopped', async () => {
  request.mockImplementationOnce((_, init) => new Promise((_, reject) => {
    init?.signal?.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')))
  })).mockImplementation(async () => new Response('Not found', { status: 404 }))
  const say = await speaking()
  const { speak, stopSpeech } = await import('./audio')
  speak('Hallo')
  stopSpeech()
  await new Promise(resolve => setTimeout(resolve))
  await say('Hallo')
  expect(request).toHaveBeenCalledTimes(2)
})
