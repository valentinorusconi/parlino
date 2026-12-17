# Italian speech pack

`public/voice/` contains the pre-rendered Italian course. It works without an installed voice or a speech service. Only the MP3 files and their index ship to learners. Normal builds need neither Python nor the model.

## Playback

- Call `speak(line.it)` or `speak(line.it, true)` from a listen button. The second form requests 0.7× playback with pitch preservation. A new request replaces the previous one.
- `stopSpeech()` cancels downloads, playback and pending voice discovery. Call it before starting microphone input or changing exercises.
- `hasSpeech()` indicates MP3 playback support or an available local Italian voice. It cannot guarantee that a specific asset is cached, autoplay is allowed or speakers are unmuted.

The player loads `index.json` and the relevant same-origin pack on demand. Each entry maps the exact, trimmed, NFC-normalized text to `[file stem, start byte, exclusive end byte]`. Each slice is an independent 48 kbit/s mono MP3 at 22,050 Hz. Byte offsets avoid seek drift and work without HTTP range support. Deploy the index and packs together. For fully offline use, let the production service worker finish caching the site first.

Unlisted phrases or playback failures fall back to a browser voice marked `localService: true`, preferring Italian (Italy). No phrase text is sent to a speech service. If both paths fail, `window` receives `parlino:speech-error` with `detail: { text, reason }`. Reveal the transcript and keep manual replay available: a browser may block autoplay until a user gesture. Intentional stops and replays do not report errors.

## Regenerate after content changes

Run from the project root with the project's existing Node/Vite setup. `audio/phrases.mjs` reads course data and conversation branches, including generated turns and endings. Its short `pino` list also covers the map sayings and words of the day; update that list when editing `Path.tsx` or `Shell.tsx`. The pack covers authored Italian lines, not arbitrary learner input or all accepted spelling variants.

Check coverage and clip boundaries without Python:

```sh
node audio/phrases.mjs --check
```

To regenerate, use a disposable virtual environment **outside the project**. The example uses the tested Piper and LAME bindings. Downloads are only for developer setup; synthesis and encoding run locally. The script verifies both model files against pinned SHA-256 hashes.

```sh
work=$(mktemp -d)
python3 -m venv "$work/venv"
"$work/venv/bin/python" -m pip install --no-cache-dir 'piper-tts==1.9.2' 'lameenc==1.9.0'
base=https://huggingface.co/rhasspy/piper-voices/resolve/614fc090ceb399b07c52e6c9e4c8cc6523a44b9f/it/it_IT/paola/medium
model=it_IT-paola-medium.onnx
curl -fL "$base/$model" -o "$work/$model"
curl -fL "$base/$model.json" -o "$work/$model.json"
"$work/venv/bin/python" audio/generate.py "$work/$model"
node audio/phrases.mjs --check
```

Review the generated `public/voice/` files together. If you remove a unit or scenario, remove its obsolete pack too. Keep the model and virtual environment out of the repository. Speech is synthetic; listen to new names, abbreviations and unusual punctuation before release. A fixed seed reduces variation, but different inference or encoder versions may produce different bytes.

## Source and licensing

The recordings are synthesized from Parlino's Italian text with [Piper `it_IT-paola-medium`](https://huggingface.co/rhasspy/piper-voices/blob/614fc090ceb399b07c52e6c9e4c8cc6523a44b9f/it/it_IT/paola/medium/MODEL_CARD). Its model card credits the [OHF-Voice dataset](https://github.com/OHF-Voice/voice-datasets) under [CC0](https://creativecommons.org/publicdomain/zero/1.0/) and identifies the `hifi_tts_92` base model. The [voice repository](https://huggingface.co/rhasspy/piper-voices/tree/614fc090ceb399b07c52e6c9e4c8cc6523a44b9f) is marked MIT. CC0 does not require attribution. No system-voice recordings are included.

[Piper](https://github.com/OHF-Voice/piper1-gpl) (GPL-3.0-or-later), [ONNX Runtime](https://github.com/microsoft/onnxruntime) (MIT) and [lameenc](https://github.com/chrisstaite/lameenc) (LGPL-3.0-or-later) are development tools. Neither those libraries nor the voice model are redistributed in the app.
