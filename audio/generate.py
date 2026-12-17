"""Compile one course to indexed, independently decodable MP3 clips.

    python audio/generate.py --course de-it [--models DIR] [--fresh]

The voice follows the language being learned. Missing voice files are downloaded
from a pinned revision of rhasspy/piper-voices into DIR. Every file is checked
against its pinned SHA-256 before use. Clips whose voice, settings and spoken
text are unchanged are copied from the existing pack; --fresh renders them all.
The pack is written to public/voice/<course>/ and verified with
audio/phrases.mjs --check.
"""

import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
from typing import NamedTuple
import urllib.request

import lameenc
import numpy as np
import onnxruntime
from piper_tts import PiperVoice, SynthesisConfig
from piper_tts.phonemize_espeak import split_raw_phonemes

ROOT = Path(__file__).resolve().parents[1]
LIMIT = 10_000_000  # bytes per course, including index.json
MODELS = Path(os.environ.get("XDG_CACHE_HOME") or Path.home() / ".cache") / "parlino-voices"
REVISION = "614fc090ceb399b07c52e6c9e4c8cc6523a44b9f"  # rhasspy/piper-voices on Hugging Face
VOLUME = 0.85
BIT_RATE = 48  # kbit/s
QUALITY = 2  # LAME's algorithm quality, 0 is best
PAUSE = 0.12  # seconds between sentences


class Voice(NamedTuple):
    path: str  # in the repository, without .onnx
    onnx: str  # SHA-256 of the .onnx file
    config: str  # SHA-256 of the .onnx.json file
    length_scale: float = 1.15  # > 1 is slower than the voice's natural pace


# One voice per language being learned.
VOICES = {
    "de": Voice(
        "de/de_DE/thorsten/medium/de_DE-thorsten-medium",
        "fd270eb3d1ebf91d763f8a0f949b1b1bebdfefaea18c3aaf8577dd34536e064f",
        "e5bb7410dcbbcc0be6f4544f6bc66612b315ab5cb3099ec44bb46d860bc7cca9",
    ),
    "en": Voice(
        "en/en_US/ljspeech/medium/en_US-ljspeech-medium",
        "6f52a751e2349abe7a76735eb09dc1875298c77ea2342ffd2fef79ff81b87f22",
        "141d612cc0a95ed7efc1ca936b845c2364967f2e9217c5dbfcf69fc4d6c65860",
    ),
    # Already a calm speaker: at its natural pace, about as many words per minute as paola.
    "es": Voice(
        "es/es_MX/ald/medium/es_MX-ald-medium",
        "6ca4b9bc22b3fa19792c212822186fa0f34cb73c1bdced6be83e4038aa946e10",
        "94bd0137c7736b2b13ec5c04943e4a0a121b2793ad4bf20c64d625365839edc9",
        length_scale=1.0,
    ),
    "it": Voice(
        "it/it_IT/paola/medium/it_IT-paola-medium",
        "f9b8658aa8c01f8280aa88488f6e7643a639b6225a81514c40440a01f6364a20",
        "10e46e8534dd2d4051f1534ba6542f189f854454acea44a6d45ff464a83260fa",
    ),
}

# Words that espeak pronounces wrongly, per language being learned. A whole word as written in
# the course maps to a respelling or to phonemes [[...]] in the voice's espeak notation, with the
# stress mark right before the stressed vowel. Only the audio changes; course text and index keys
# stay as they are. Prefer respellings; see audio/README.md.
PRONUNCIATIONS = {
    "de": {
        "Bergblick": "Berkblick",  # final g of Berg- devoiced, as in Berg
        "Dresden": "Dreesden",  # long e
        "Einzelzimmer": "Ainzelzimmer",  # stressed like Doppelzimmer, not Ein-ZEL-zimmer
        "Fußball": "Fuhsball",  # long u, as in Fuß
        "Hotel": "Hotell",  # stress on -tel
        "Smith": "Smiss",  # German has no English "th"; "Smitt" was heard as "Namens mit"
        "Sprichst": "Sprichßt",  # ich sound, not k
        "WLAN": "Wehlahn",  # stress on the first syllable, as the courses teach
        "WLAN-Passwort": "Wehlahnpasswort",
        "Bäckerei": "[[bˌɛkərˈaɪ]]",  # schwa, not a long e
        "Buchhandlung": "[[bˈuːxhˌandlʊŋ]]",  # long u, as in Buch
        "Bushaltestelle": "[[bˈʊshaltəʃtˌɛlə]]",  # Halte-stelle, not Halt-estelle
        "Erdbeere": "[[ˈeːɾtbeːrə]]",  # espeak stresses Erd- compounds as if Erd- were the prefix er-
        "Erdbeeren": "[[ˈeːɾtbeːrən]]",
        "Erdgeschoss": "[[ˈeːɾtɡəʃˌɔs]]",
        "geradeaus": "[[ɡərˌɑːdəˈaʊs]]",  # stress on -aus
        "Haltestelle": "[[hˈaltəʃtˌɛlə]]",
        "Handtuch": "[[hˈanttˌuːx]]",  # long u, as in Tuch
        "Kartoffelsalat": "[[kaɾtˈɔfəlzalˌɑːt]]",  # main stress on the first part of the compound
        "Medaille": "[[meːdˈaljə]]",  # three syllables, me-DAL-je
        "nebenan": "[[nˌeːbənˈan]]",  # stress on -an
        "Reisepass": "[[rˈaɪzəpˌas]]",  # schwa, not a long e
    },
    "en": {
        "Jake’s": "Jakes",  # espeak voices 's after a silent e: "Jake-z"
    },
    "es": {
        "Firulais": "Firuláis",  # the dog's name is said fi-ru-LÁIS in Mexico
        "Smith": "Esmit",  # Spanish has no initial s + consonant; Mexicans say "Esmit"
        "luego": "[[lwˈeɣo]]",  # two syllables, as espeak reads fuego and juego
    },
}

# Whole phrases that a voice says too briefly on their own, per language being learned: the same
# words read with other punctuation and at a slower pace for that phrase only. A pause mark lets
# the voice lengthen the last syllable; after . or ! it keeps short phrases clipped at any pace.
PHRASES = {
    "es": {  # ald gave these 0.10-0.27 s of audible speech; now about 0.4-0.5 s
        "¡Hola!": ("¡Hola!", 1.9),
        "No.": ("No,", 1.3),
        "Sí.": ("Sí:", 1.3),
        "hoy": ("hoy,", 1.3),
    },
}
STRESS = {"ˈ", "ˌ"}
BREAKS = {" ", ".", ",", ":", ";", "!", "?", "…", "—", "-"}


def spoken(text, language, phonemes=True):
    """What the voice reads: respellings applied, phoneme fixes as [[...]] (or, for espeak to read
    in context before they are swapped in, as the original word)."""
    table = PRONUNCIATIONS.get(language)
    if table:
        # Longer words first, so WLAN-Passwort wins over WLAN.
        words = "|".join(map(re.escape, sorted(table, key=len, reverse=True)))

        def fix(match):
            sound = table[match[1]]
            return match[1] if sound.startswith("[[") and not phonemes else sound

        text = re.sub(rf"(?<!\w)({words})(?!\w)", fix, text)
    return text.replace("’", "'")


def splice(voice, sentence, word, sound):
    """Replace espeak's phonemes for a word in one sentence with fixed ones. Matching ignores stress
    marks, which espeak may shift in context."""
    plain = [p for p in voice.phonemize(word.replace("’", "'"))[0] if p not in STRESS]
    fixed = split_raw_phonemes(sound, vowel_clusters=voice.config.vowel_clusters)
    keep = [i for i, p in enumerate(sentence) if p not in STRESS]
    found = None
    for a in range(len(keep) - len(plain) + 1):
        b = a + len(plain)
        if ([sentence[i] for i in keep[a:b]] == plain and (a == 0 or sentence[keep[a - 1]] in BREAKS)
                and (b == len(keep) or sentence[keep[b]] in BREAKS)):
            found = a
            break
    if found is None:
        return None
    start, end = keep[found], keep[found + len(plain) - 1] + 1
    while start and sentence[start - 1] in STRESS:
        start -= 1
    rest = splice(voice, sentence[end:], word, sound) or sentence[end:]
    return sentence[:start] + fixed + rest


def fingerprint(voice, text, length_scale):
    """Identifies a clip's audio: voice files, settings, encoder and the spoken text."""
    recipe = (voice.onnx, voice.config, length_scale, VOLUME, BIT_RATE, QUALITY, PAUSE, text)
    return hashlib.sha256("\n".join(map(str, recipe)).encode()).hexdigest()[:12]


def sha256(path):
    with open(path, "rb") as file:
        return hashlib.file_digest(file, "sha256").hexdigest()


def model(language, models):
    """Path to the verified .onnx file, downloading missing files first."""
    voice = VOICES[language]
    name = voice.path.rsplit("/", 1)[1]
    models.mkdir(parents=True, exist_ok=True)
    for suffix, digest in ((".onnx", voice.onnx), (".onnx.json", voice.config)):
        target = models / f"{name}{suffix}"
        if target.exists():
            if sha256(target) != digest:
                raise SystemExit(f"Unexpected model file {target}. Delete it to download the pinned version.")
            continue
        url = f"https://huggingface.co/rhasspy/piper-voices/resolve/{REVISION}/{voice.path}{suffix}"
        print(f"Downloading {url}", flush=True)
        part = target.with_name(f"{target.name}.part")
        try:
            with urllib.request.urlopen(url, timeout=60) as response, open(part, "wb") as file:
                shutil.copyfileobj(response, file)
            if sha256(part) != digest:
                raise SystemExit(f"{url} does not match its pinned SHA-256.")
            part.replace(target)
        finally:
            part.unlink(missing_ok=True)
    return models / f"{name}.onnx"


def load(language, models):
    onnx = model(language, models)
    onnxruntime.set_seed(42)
    voice = PiperVoice.load(onnx)
    if voice.config.sample_rate != 22050:
        raise SystemExit("Clips are 22,050 Hz MP3s. Choose a voice with that sample rate.")
    print(f"Voice: {onnx.stem} from rhasspy/piper-voices@{REVISION[:7]}", flush=True)
    return voice


def render(voice, phonemes, settings):
    """One sentence from phonemes, the way PiperVoice.synthesize renders it from text."""
    audio = voice.phoneme_ids_to_audio(voice.phonemes_to_ids(phonemes), settings)
    peak = np.max(np.abs(audio))
    audio = audio / peak if peak >= 1e-8 else np.zeros_like(audio)
    return np.clip(audio * settings.volume, -1.0, 1.0).astype(np.float32)


def encode(voice, text, language, settings):
    rate = voice.config.sample_rate
    said = spoken(text, language, phonemes=False)
    table = PRONUNCIATIONS.get(language, {})
    fixes = [word for word in sorted(table, key=len, reverse=True) if table[word].startswith("[[")
             and re.search(rf"(?<!\w){re.escape(word)}(?!\w)", said)]
    if fixes:
        # espeak reads the whole sentence, so the words around a fix keep their stress, and then
        # only the fixed words' phonemes are swapped.
        sentences = voice.phonemize(said)
        for word in fixes:
            spliced = [splice(voice, sentence, word, table[word][2:-2]) for sentence in sentences]
            if not any(spliced):
                raise ValueError(f"espeak reads {word!r} differently in {text!r}; check PRONUNCIATIONS")
            sentences = [new or old for new, old in zip(spliced, sentences)]
        audio = [render(voice, sentence, settings) for sentence in sentences if sentence]
        pcm = [np.clip(samples * 32767.0, -32767.0, 32767.0).astype(np.int16).tobytes() for samples in audio]
    else:
        chunks = list(voice.synthesize(said, settings))
        audio, pcm = [chunk.audio_float_array for chunk in chunks], [chunk.audio_int16_bytes for chunk in chunks]
    for samples in audio:
        if not np.isfinite(samples).all() or np.max(np.abs(samples)) < 0.01:
            raise ValueError(f"Invalid audio for {text!r}")
    if not pcm:
        raise ValueError(f"No speech for {text!r}")

    # Each clip starts a new MP3 stream. The player needs no HTTP range or
    # timestamp seeking, and never decodes the next phrase by accident.
    encoder = lameenc.Encoder()
    encoder.set_in_sample_rate(rate)
    encoder.set_channels(1)
    encoder.set_bit_rate(BIT_RATE)
    encoder.set_quality(QUALITY)
    pause = bytes(round(rate * PAUSE) * 2)
    return encoder.encode(pause.join(pcm)) + encoder.flush()


class Previous:
    """Clips of the existing pack, reused when their fingerprint is unchanged."""

    def __init__(self, output, fresh):
        self.output = output
        self.files = {}
        try:
            self.index = {} if fresh else json.loads((output / "index.json").read_text())
        except FileNotFoundError:
            self.index = {}

    def clip(self, text, mark):
        entry = self.index.get(text)
        if not isinstance(entry, list) or len(entry) != 4 or entry[3] != mark:
            return None
        file, start, end = entry[:3]
        if not (re.fullmatch("[a-z0-9-]+", str(file)) and isinstance(start, int) and isinstance(end, int)):
            return None
        if file not in self.files:
            path = self.output / f"{file}.mp3"
            self.files[file] = path.read_bytes() if path.is_file() else b""
        data = self.files[file][start:end]
        return data if 0 < len(data) == end - start else None


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--course", required=True, help="course directory in src/course/, e.g. de-it")
    parser.add_argument("--models", type=Path, default=MODELS, help=f"voice model directory (default: {MODELS})")
    parser.add_argument("--fresh", action="store_true", help="render every clip instead of reusing unchanged ones")
    args = parser.parse_args()
    if not re.fullmatch("[a-z]{2}-[a-z]{2}", args.course):
        parser.error("--course takes a course ID such as de-it")
    models = args.models.expanduser().resolve()
    if models.is_relative_to(ROOT):
        parser.error("keep the voice models outside the project")

    listed = subprocess.run(["node", "audio/phrases.mjs", args.course], cwd=ROOT, stdout=subprocess.PIPE)
    if listed.returncode:
        raise SystemExit(listed.returncode)  # phrases.mjs explains the problem
    course = json.loads(listed.stdout)[args.course]
    language = course["to"]
    if language not in VOICES:
        raise SystemExit(f"No voice for the language {language!r}. Add one to VOICES.")
    phrases = PHRASES.get(language, {})
    for phrase, (source, _) in phrases.items():
        if re.findall(r"\w+", phrase.lower()) != re.findall(r"\w+", source.lower()):
            raise SystemExit(f"PHRASES may change punctuation only: {phrase!r} -> {source!r}")
    output = ROOT / "public" / "voice" / args.course
    previous = Previous(output, args.fresh)
    voice = None  # loaded on the first clip that needs rendering

    index = {}
    files = {}
    rendered = 0
    for group, lines in course["groups"].items():
        if not re.fullmatch("[a-z0-9-]+", group):
            raise ValueError(f"Invalid group name: {group!r}")
        data = bytearray()
        new = 0
        for text in lines:
            source, pace = phrases.get(text, (text, VOICES[language].length_scale))
            mark = fingerprint(VOICES[language], spoken(source, language), pace)
            clip = previous.clip(text, mark)
            if clip is None:
                voice = voice or load(language, models)
                clip = encode(voice, source, language, SynthesisConfig(length_scale=pace, volume=VOLUME))
                new += 1
            start = len(data)
            data.extend(clip)
            index[text] = [group, start, len(data), mark]
        files[f"{group}.mp3"] = data
        rendered += new
        print(f"{group}: {len(lines)} clips ({new} rendered), {len(data):,} bytes", flush=True)

    # Build everything before replacing any of the working pack. The index goes last.
    entries = (f"  {json.dumps(text, ensure_ascii=False)}: {json.dumps(entry)}" for text, entry in index.items())
    files["index.json"] = ("{\n" + ",\n".join(entries) + "\n}\n").encode()
    size = sum(map(len, files.values()))
    if size > LIMIT:
        raise ValueError(f"Voice pack exceeds 10 MB: {size:,} bytes")
    output.mkdir(parents=True, exist_ok=True)
    for old in output.glob("*.mp3"):
        if old.name not in files:
            old.unlink()  # a unit or conversation that no longer exists
    for name, content in files.items():
        (output / name).write_bytes(content)
    print(f"{len(index)} phrases ({rendered} rendered, {len(index) - rendered} kept), {size:,} bytes including index")
    if subprocess.run(["node", "audio/phrases.mjs", "--check", args.course], cwd=ROOT).returncode:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
