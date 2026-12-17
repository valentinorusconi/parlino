# Speech packs

Every course has a pre-rendered speech pack in `public/voice/<course>/`, for example `public/voice/de-it/` for German speakers learning Italian. Packs work without an installed voice or a speech service. Only the MP3 files and their indexes ship to learners. Normal builds need neither Python nor the voice models.

## Playback

- Call `selectVoice(course.id, locales[course.to])` when a course becomes active, before speaking its phrases. It switches to `/voice/<course>/`, stops speech and releases the clips cached for the previous course. Repeating the current selection does nothing. Until the first call, `de-it` and `it-IT` apply.
- Call `speak(line.phrase)` or `speak(line.phrase, true)` from a listen button. The second form requests 0.7× playback with pitch preservation. A new request replaces the previous one.
- `stopSpeech()` cancels downloads, playback and pending voice discovery. Call it before starting microphone input or changing exercises.
- `hasSpeech()` indicates MP3 playback support or an available local voice for the selected locale. It cannot guarantee that a specific asset is cached, autoplay is allowed or speakers are unmuted.

The player loads the course's `index.json` and the relevant same-origin pack on demand. Each entry maps the exact, trimmed, NFC-normalized text to `[file stem, start byte, exclusive end byte]` in the same directory, optionally followed by a fingerprint that the player ignores (see [Regenerate](#regenerate-after-content-changes)). Each slice is an independent 48 kbit/s mono MP3 at 22,050 Hz. Byte offsets avoid seek drift and work without HTTP range support. Deploy each index together with its packs. For fully offline use, let the production service worker finish caching the site first.

Unlisted phrases or playback failures fall back to a browser voice marked `localService: true` for the selected locale. The voice must speak the same language. A voice from the same region (es-MX rather than es-ES) is preferred, then enhanced and default voices. No phrase text is sent to a speech service. If both paths fail, `window` receives `parlino:speech-error` with `detail: { text, reason }`. Reveal the transcript and keep manual replay available: a browser may block autoplay until a user gesture. Intentional stops and replays do not report errors.

## Voices

The voice follows the language being learned, so `it-de` and `en-de` share the German voice. All voices come from [rhasspy/piper-voices](https://huggingface.co/rhasspy/piper-voices/tree/614fc090ceb399b07c52e6c9e4c8cc6523a44b9f) at revision `614fc090ceb399b07c52e6c9e4c8cc6523a44b9f`. `generate.py` pins the SHA-256 of each `.onnx` and `.onnx.json` file.

| Language | Piper voice | `length_scale` | Licence of the training data |
| --- | --- | --- | --- |
| Italian | [`it_IT-paola-medium`](https://huggingface.co/rhasspy/piper-voices/blob/614fc090ceb399b07c52e6c9e4c8cc6523a44b9f/it/it_IT/paola/medium/MODEL_CARD) | 1.15 | CC0, base model CC BY 4.0 (see below) |
| German | [`de_DE-thorsten-medium`](https://huggingface.co/rhasspy/piper-voices/blob/614fc090ceb399b07c52e6c9e4c8cc6523a44b9f/de/de_DE/thorsten/medium/MODEL_CARD) | 1.15 | CC0 |
| English | [`en_US-ljspeech-medium`](https://huggingface.co/rhasspy/piper-voices/blob/614fc090ceb399b07c52e6c9e4c8cc6523a44b9f/en/en_US/ljspeech/medium/MODEL_CARD) | 1.15 | public domain |
| Spanish | [`es_MX-ald-medium`](https://huggingface.co/rhasspy/piper-voices/blob/614fc090ceb399b07c52e6c9e4c8cc6523a44b9f/es/es_MX/ald/medium/MODEL_CARD) | 1.0 | Unlicense, base model CC0 |

A `length_scale` above 1 slows a voice below its natural pace for learners. Ald is a calm speaker: at its natural pace it says about as many words per minute as paola at 1.15. All voices are peak-normalized to the same level.

## Regenerate after content changes

`audio/phrases.mjs` loads every course module `src/course/<from>-<to>/index.ts` with Vite, so no build is needed. Per course, it collects unit words, exercise phrases, transcript lines, the answers of dialogue scenes, conversation turns, replies and closing lines, Pino's sayings and the words of the day. They form one `pino` group, one group per unit and one `talk-<scenario>` group per conversation. Each phrase is rendered once per course, in the first group that uses it. The pack covers authored lines in the language being learned, not arbitrary learner input or all accepted spelling variants.

Check coverage and clip boundaries without Python:

```sh
node audio/phrases.mjs --check                    # every course; fails if a course has no pack
node audio/phrases.mjs --check de-it              # one course
node audio/phrases.mjs --check --allow-missing    # what npm test runs
```

The check fails if a phrase has no clip, a clip is unused or stored in another group's file, a slice is not a complete MP3 stream in the format above, a file has stray bytes, a pack exceeds 10 MB including its index, or `public/voice/` contains files outside the course directories. `--allow-missing` only skips courses without a pack directory. Use it while a course is being written, and generate the pack before release. Without `--check`, the script prints the groups as JSON for `generate.py`.

To regenerate, use a disposable virtual environment **outside the project** with Python 3.11 or newer. The example pins the versions that produced the current packs (tested with Python 3.14). `generate.py` picks the voice for the course's language. It downloads missing model files from the pinned revision into `--models DIR` (default `~/.cache/parlino-voices`, which must be outside the project) and verifies both against their hashes. Downloads are only for developer setup; synthesis and encoding run locally.

```sh
work=$(mktemp -d)
python3 -m venv "$work/venv"
"$work/venv/bin/python" -m pip install --no-cache-dir 'piper-tts==1.9.2' 'lameenc==1.9.0' 'onnxruntime==1.32.0' 'numpy==2.5.5'
"$work/venv/bin/python" audio/generate.py --course de-it --models "$work/models"
```

Repeat the last line for every course whose text or pronunciation fixes changed, for example `--course en-es`. Only the clips that need it are rendered. Each index entry carries a fingerprint of the voice files, the voice settings, the encoder settings and the text the voice reads. Clips with an unchanged fingerprint are copied byte for byte from the existing pack, so an edit changes only the clips and group files it affects. New phrases are rendered, and clips and packs of removed phrases, units or conversations are dropped. A pack without fingerprints, such as the current `de-it`, is rendered completely on its next run. A whole course takes about a minute on a recent laptop. `--fresh` renders every clip, for example after changing how `encode()` works, which the fingerprint does not cover. The script builds the complete pack before replacing any file and finishes with the check. With the same library versions, a fresh run is byte-identical.

Review the generated `public/voice/<course>/` files together. Keep the models and the virtual environment out of the repository. Speech is synthetic; listen to new names, abbreviations and unusual punctuation before release.

### Pronunciation fixes

espeak, which turns text into the sounds a Piper voice reads, gets some words wrong. `PRONUNCIATIONS` in `generate.py` fixes them per language being learned, so a German fix applies to every course that teaches German. It maps a whole word, as written in the course (including a typographic or straight apostrophe), either to a respelling or to phonemes `[[…]]` in the voice's espeak notation. Only the audio changes: course text, index keys and the transcript stay as written.

| Language | Word | Read as | Why |
| --- | --- | --- | --- |
| German | Smith | `Smiss` (`smˈɪs`) | German has no English *th*. espeak's *Smitt* was heard as "Namens mit". |
| German | WLAN, WLAN-Passwort | `Wehlahn`, `Wehlahnpasswort` | Stress on the first syllable, as the courses teach, not on every syllable. |
| German | Einzelzimmer | `Ainzelzimmer` | Stressed like *Doppelzimmer*, not "Ein-**zel**-zimmer". |
| German | Sprichst | `Sprichßt` | *ich* sound, not *k*. |
| German | Hotel | `Hotell` | Stress on *-tel*. |
| German | Bergblick, Dresden, Fußball | `Berkblick`, `Dreesden`, `Fuhsball` | Final devoicing of *Berg-*; long *e*; long *u* as in *Fuß*. |
| German | Erdbeere(n), Erdgeschoss | `[[ˈeːɾtbeːrə]]`, `[[ˈeːɾtbeːrən]]`, `[[ˈeːɾtɡəʃˌɔs]]` | espeak stresses *Erd-* compounds as if *Erd-* were the prefix *er-*. |
| German | geradeaus, nebenan | `[[ɡərˌɑːdəˈaʊs]]`, `[[nˌeːbənˈan]]` | Stress on the last syllable. |
| German | Haltestelle, Bushaltestelle | `[[hˈaltəʃtˌɛlə]]`, `[[bˈʊshaltəʃtˌɛlə]]` | *Halte-stelle*, not "Halt-estelle". |
| German | Kartoffelsalat | `[[kaɾtˈɔfəlzalˌɑːt]]` | Main stress on the first part of the compound. |
| German | Buchhandlung, Handtuch | `[[bˈuːxhˌandlʊŋ]]`, `[[hˈanttˌuːx]]` | Long *u*, as in *Buch* and *Tuch*. |
| German | Bäckerei, Reisepass | `[[bˌɛkərˈaɪ]]`, `[[rˈaɪzəpˌas]]` | Schwa, not a long *e*. |
| German | Medaille | `[[meːdˈaljə]]` | Three syllables, *me-DAL-je*. |
| English | Jake’s | `Jakes` (`dʒˈeɪks`) | espeak voices the *'s* after a silent *e*: *Jake-z*. |
| Spanish | Firulais | `Firuláis` | The dog's name is said *fi-ru-LÁIS* in Mexico. |
| Spanish | Smith | `Esmit` (`esmˈit`) | Spanish has no initial *s* + consonant; Mexicans say *Esmit*. |
| Spanish | luego | `[[lwˈeɣo]]` | Two syllables, as espeak reads *fuego* and *juego*, not "lu-e-go". |

Prefer a respelling when one produces exactly the right sounds. Otherwise, write phonemes in the notation espeak uses for words it gets right: *Himbeere* is `hˈɪmbeːrə`, with the stress mark right before the stressed vowel. For phonemes, espeak still reads the whole sentence with the original word, so the words around it keep their normal stress and punctuation. Only that word's phonemes are then swapped, matched regardless of stress marks. If espeak reads the word differently in some sentence, `generate.py` stops and names it. To see what the voice will read, call `PiperVoice.load(model).phonemize(text)` in the virtual environment. Longer entries win over shorter ones (*WLAN-Passwort* over *WLAN*); list other inflected forms separately. The pack check cannot see this table, so rerun `generate.py` for the affected courses after editing it; only clips containing the word change.

### Very short phrases

Some voices squeeze a phrase of one or two syllables into a blip. The Spanish voice gave *hoy*, *Sí.* and *No.* about 0.1 s of audible speech, and *¡Hola!* 0.27 s. A slower pace barely helps when the phrase ends with `.` or `!`. After a pause mark (`,` `:`) the voice lengthens the last syllable. `PHRASES` in `generate.py` therefore maps a whole phrase to the same words with other punctuation, plus a pace for that phrase alone. `generate.py` rejects entries that change anything but punctuation, and the fingerprint includes the pace.

| Language | Phrase | Read as | Audible speech |
| --- | --- | --- | --- |
| Spanish | ¡Hola! | `¡Hola!` at `length_scale` 1.9 | 0.27 s → 0.47 s |
| Spanish | Sí. | `Sí:` at 1.3 | 0.11 s → 0.41 s |
| Spanish | No. | `No,` at 1.3 | 0.10 s → 0.54 s |
| Spanish | hoy | `hoy,` at 1.3 | 0.11 s → 0.43 s |

"Audible" counts 10 ms frames above −34 dBFS in the decoded clip. The pause marks give these words a continuing rather than a falling tone; *¡Hola!* keeps its exclamation. Rendering a word twice ("Hoy, hoy.") and cutting at the pause was not reliable: *No, no* left no detectable pause, and other pauses lasted only 20–90 ms.

## Source and licensing

The recordings are synthesized from Parlino's course text with the Piper voices listed above. No system-voice recordings are included. The [voice repository](https://huggingface.co/rhasspy/piper-voices/tree/614fc090ceb399b07c52e6c9e4c8cc6523a44b9f) is marked MIT. The model cards name these sources:

- **Italian:** paola is trained on the [OHF-Voice dataset](https://github.com/OHF-Voice/voice-datasets) under [CC0](https://creativecommons.org/publicdomain/zero/1.0/). It is fine-tuned from the [`hifi_tts_92` base model](https://huggingface.co/rhasspy/piper-voices/blob/614fc090ceb399b07c52e6c9e4c8cc6523a44b9f/en/en_US/hifi_tts_92/medium/MODEL_CARD), trained on reader 92 (Cori Samuel) of the [Hi-Fi Multi-Speaker English TTS Dataset](https://www.openslr.org/109/) by NVIDIA under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), which is built from LibriVox public-domain recordings. Parlino credits that dataset here as a precaution.
- **German:** thorsten is trained on [Thorsten-Voice](https://github.com/thorstenMueller/Thorsten-Voice) by Thorsten Müller under CC0. It is fine-tuned from the [`rdh` base model](https://huggingface.co/rhasspy/piper-voices/blob/614fc090ceb399b07c52e6c9e4c8cc6523a44b9f/nl/nl_BE/rdh/medium/MODEL_CARD), trained on [dutch-vl-tts](https://github.com/r-dh/dutch-vl-tts) under CC0.
- **English:** ljspeech is trained from scratch on the [LJ Speech Dataset](https://keithito.com/LJ-Speech-Dataset/), which is in the public domain.
- **Spanish:** ald is trained on the [Ald Mexican Spanish speech dataset](https://huggingface.co/datasets/rmcpantoja/Ald_Mexican_Spanish_speech_dataset) under the [Unlicense](https://unlicense.org/). It is fine-tuned from the CC0 `rdh` base model.

CC0, the Unlicense and the public domain do not require attribution.

[Piper](https://github.com/OHF-Voice/piper1-gpl) (GPL-3.0-or-later), [ONNX Runtime](https://github.com/microsoft/onnxruntime) (MIT) and [lameenc](https://github.com/chrisstaite/lameenc) (LGPL-3.0-or-later) are development tools. Neither those libraries nor the voice models are redistributed in the app.
