let cancelPlayback: (() => void) | undefined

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

function italianVoice(synth: SpeechSynthesis) {
  let best: SpeechSynthesisVoice | undefined
  let bestScore = -1
  try {
    for (const voice of synth.getVoices()) {
      if (!voice.localService || !/^it(?:[-_]|$)/i.test(voice.lang)) continue
      const italy = /^it[-_]it(?:[-_]|$)/i.test(voice.lang)
      const enhanced = /premium|enhanced|natural|neural|migliorat|erweitert/i.test(voice.name)
      const score = (italy ? 4 : 0) + (enhanced ? 2 : 0) + (voice.default ? 1 : 0)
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

/** Snapshot only: some browsers populate their voice list asynchronously. */
export function hasSpeech(): boolean {
  const synth = engine()
  return !!synth && !!italianVoice(synth)
}

export function stopSpeech(): void {
  cancelPlayback?.()
}

/** Call from the listen button. A new request replaces both queued and playing speech. */
export function speak(text: string, slow = false): void {
  stopSpeech()
  text = text.trim()
  if (!text || typeof window === 'undefined') return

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
    const voice = italianVoice(synth)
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
