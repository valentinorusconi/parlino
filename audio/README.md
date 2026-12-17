# Italian playback

`src/audio.ts` uses the browser's [Web Speech API](https://developer.mozilla.org/en-US/docs/Web/API/SpeechSynthesis). It selects only voices marked `localService: true`, preferring Italian (Italy) and enhanced voices. The app sends no text to a speech service and bundles no voice recordings, models or third-party code. No additional attribution is required.

- Call `speak(line.it)` or `speak(line.it, true)` directly from a listen button. The second form is slower. A new request replaces the previous one.
- Call `stopSpeech()` when changing exercises, leaving a conversation or starting microphone input. This also cancels pending voice discovery. Neither stopping nor replaying reports a failure.
- `hasSpeech()` reports whether a local Italian voice is available **right now**. A browser can initially return an empty voice list. Keep retry available; `speak()` waits up to one second for voices to load.

Register a `window` listener for `parlino:speech-error` before playback. The `CustomEvent` carries `detail: { text, reason }`, where `text` is the complete trimmed request, even if only one sentence failed. Match it to the current prompt, reveal the Italian transcript and allow the learner to continue. Remove the listener on unmount. Reasons include `unsupported`, `voice-unavailable`, `timeout` and native synthesis errors such as `not-allowed`.

On a device without an available Italian voice, the text is the fallback. Installing an offline Italian voice in the device's speech settings may enable playback. Keep a manual “Text anzeigen” control: the browser cannot detect a muted speaker.
