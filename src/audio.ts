let cancelPlayback: (() => void) | undefined
type ClipIndex = Record<string, [file: string, start: number, end: number]>

/** The speech pack of a course, with its cached files, and the locale for installed voices. */
interface Selection {
  course: string
  locale: string
  index?: ClipIndex
  /** Until then the pack counts as missing, so speech starts with an installed voice right away. */
  retryAt?: number
  packs: Map<string, Blob>
}
let selected: Selection = { course: 'de-it', locale: 'it-IT', packs: new Map() }
// Try a missing pack again when the connection comes back.
if (typeof window !== 'undefined') window.addEventListener('online', () => { selected.retryAt = undefined })

/**
 * Speak the phrases of a course with its pack in /voice/<course>/ and fall back to installed
 * voices for `locale`, e.g. selectVoice('en-es', 'es-MX'). Call it before speaking a course's
 * phrases. Repeating the current selection does nothing. A change stops speech and releases the
 * cached clips of the previous course.
 */
export function selectVoice(course: string, locale: string): void {
  if (course === selected.course && locale === selected.locale) return
  stopSpeech()
  selected = { course, locale, packs: new Map() }
}

// Requests keep their own selection, so a late response never fills the cache of another course.
async function clipFor(text: string, signal: AbortSignal, voice: Selection) {
  if (!/^[a-z0-9-]+$/.test(voice.course)) return
  const base = `/voice/${voice.course}/`
  const index = voice.index ?? await loadIndex(base, signal, voice)
  if (!index || !Object.hasOwn(index, text)) return
  const [file, start, end] = index[text]
  if (!/^[a-z0-9-]+$/.test(file)) return
  let pack = voice.packs.get(file)
  if (!pack) {
    const response = await fetch(`${base}${file}.mp3`, { signal })
    if (!response.ok) return
    pack = await response.blob()
    voice.packs.set(file, pack)
  }
  // Each slice is a complete MP3, even on offline servers without range support.
  if (start >= 0 && end > start && end <= pack.size) return pack.slice(start, end, 'audio/mpeg')
}

// A course without a speech pack, or no connection: don't ask again for a few minutes.
async function loadIndex(base: string, signal: AbortSignal, voice: Selection) {
  if (Date.now() < (voice.retryAt ?? 0)) return
  try {
    const response = await fetch(`${base}index.json`, { signal })
    if (response.ok) return voice.index = await response.json() as ClipIndex
  } catch {
    // Stopped by the learner or the playback timeout, not a missing pack.
    if (signal.aborted) return
  }
  voice.retryAt = Date.now() + 5 * 60_000
}

function player() {
  if (typeof window === 'undefined' || typeof window.Audio !== 'function') return
  const audio = new window.Audio()
  if (audio.canPlayType('audio/mpeg')) return audio
}

function engine() {
  try {
    if (typeof window === 'undefined' || typeof window.SpeechSynthesisUtterance !== 'function') return
    const synth = window.speechSynthesis
    if (typeof synth?.speak === 'function' && typeof synth.cancel === 'function'
      && typeof synth.getVoices === 'function') return synth
  } catch {
    // Access can be blocked by the browser even when the API is present.
  }
}

/** The best on-device voice for a locale like es-MX: same language required, same region preferred. */
function localVoice(synth: SpeechSynthesis, locale: string) {
  const [language, region] = locale.toLowerCase().split(/[-_]/)
  let best: SpeechSynthesisVoice | undefined
  let bestScore = -1
  try {
    for (const voice of synth.getVoices()) {
      const [lang, area] = voice.lang.toLowerCase().split(/[-_]/)
      // Remote voices would send the phrase text to a speech service.
      if (!voice.localService || !language || lang !== language) continue
      const enhanced = /premium|enhanced|natural|neural|migliorat|erweitert|mejorad/i.test(voice.name)
      const score = (region && area === region ? 4 : 0) + (enhanced ? 2 : 0) + (voice.default ? 1 : 0)
      if (score > bestScore) {
        best = voice
        bestScore = score
      }
    }
  } catch {
    return undefined
  }
  return best
}

/** Can play the course pack or use an installed voice for the selected locale. */
export function hasSpeech(): boolean {
  if (player()) return true
  const synth = engine()
  return !!synth && !!localVoice(synth, selected.locale)
}

export function stopSpeech(): void {
  cancelPlayback?.()
}

/** Call from the listen button. A new request replaces both queued and playing speech. */
export function speak(text: string, slow = false): void {
  stopSpeech()
  text = text.trim().normalize('NFC')
  if (!text || typeof window === 'undefined') return
  const voice = selected
  const audio = player()
  if (!audio) return speakNative(text, slow, voice.locale)

  const request = new AbortController()
  const cancel = () => {
    if (cancelPlayback !== cancel) return
    cancelPlayback = undefined
    clearTimeout(timer)
    request.abort()
    audio.onended = audio.onerror = null
    audio.pause()
    if (audio.src) URL.revokeObjectURL(audio.src)
  }
  const fallback = () => {
    if (cancelPlayback !== cancel) return
    cancel()
    speakNative(text, slow, voice.locale)
  }
  cancelPlayback = cancel
  let timer = setTimeout(fallback, 6000)
  void clipFor(text, request.signal, voice).then(async clip => {
    if (request.signal.aborted) return
    if (!clip) return fallback()
    audio.onended = cancel
    audio.onerror = fallback
    audio.src = URL.createObjectURL(clip)
    audio.playbackRate = slow ? 0.7 : 1
    audio.preservesPitch = true
    await audio.play()
    if (request.signal.aborted) return
    clearTimeout(timer)
    const duration = Number.isFinite(audio.duration) ? audio.duration : 15
    timer = setTimeout(fallback, 3000 + duration * 1000 / audio.playbackRate)
  }).catch(fallback)
}

function speakNative(text: string, slow: boolean, locale: string) {
  const report = (reason: string) => {
    window.dispatchEvent(new CustomEvent('parlino:speech-error', { detail: { text, reason } }))
  }
  const synth = engine()
  if (!synth) return report('unsupported')

  // Keep each utterance short so engines don't cut off longer stories.
  const sentences = text.split(/(?<=[.!?…])\s+|[\r\n]+/u).map(part => part.trim()).filter(Boolean)
  let utterance: SpeechSynthesisUtterance | undefined
  let timer: ReturnType<typeof setTimeout> | undefined

  const cancel = () => {
    // Invalidate callbacks before cancel(), which can fire an error synchronously.
    cancelPlayback = undefined
    clearTimeout(timer)
    synth.removeEventListener?.('voiceschanged', startIfReady)
    if (utterance) {
      utterance = undefined
      try {
        synth.cancel()
      } catch {
        // There is no further way to stop a failed native speech engine.
      }
    }
  }
  const fail = (reason: string) => {
    if (cancelPlayback !== cancel) return
    cancel()
    report(reason)
  }
  const watch = (ms: number) => {
    clearTimeout(timer)
    timer = setTimeout(() => fail('timeout'), ms)
  }

  const next = (voice: SpeechSynthesisVoice) => {
    const sentence = sentences.shift()
    if (!sentence) return cancel()
    try {
      const line = new window.SpeechSynthesisUtterance(sentence)
      utterance = line
      line.voice = voice
      line.lang = voice.lang.replace('_', '-')
      line.rate = slow ? 0.65 : 0.92
      line.onstart = () => {
        if (utterance === line) watch(6000 + sentence.length * 150 / line.rate)
      }
      line.onerror = event => {
        if (utterance === line) fail(event.error || 'synthesis-failed')
      }
      line.onend = () => {
        if (utterance !== line) return
        utterance = undefined
        next(voice)
      }
      watch(4000)
      if (synth.paused) synth.resume()
      synth.speak(line)
    } catch {
      fail('synthesis-failed')
    }
  }

  const startIfReady = () => {
    if (cancelPlayback !== cancel || utterance) return
    const voice = localVoice(synth, locale)
    if (!voice) return false
    synth.removeEventListener?.('voiceschanged', startIfReady)
    next(voice)
    return true
  }
  cancelPlayback = cancel
  if (startIfReady()) return
  // Recheck once even on engines that don't fire voiceschanged.
  timer = setTimeout(() => {
    if (!startIfReady()) fail('voice-unavailable')
  }, 1000)
  synth.addEventListener?.('voiceschanged', startIfReady)
}
