"""Compile the Italian course to indexed, independently decodable MP3 clips."""

import argparse
import hashlib
import json
from pathlib import Path
import re
import subprocess

import lameenc
import numpy as np
import onnxruntime
from piper_tts import PiperVoice, SynthesisConfig

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "public" / "voice"
SETTINGS = SynthesisConfig(length_scale=1.15, volume=0.85)


def encode(voice, text):
    rate = voice.config.sample_rate
    chunks = []
    for chunk in voice.synthesize(text.replace("’", "'"), SETTINGS):
        samples = chunk.audio_float_array
        if not np.isfinite(samples).all() or np.max(np.abs(samples)) < 0.01:
            raise ValueError(f"Invalid audio for {text!r}")
        chunks.append(chunk.audio_int16_bytes)
    if not chunks:
        raise ValueError(f"No speech for {text!r}")

    # Each clip starts a new MP3 stream. The player needs no HTTP range or
    # timestamp seeking, and never decodes the next phrase by accident.
    encoder = lameenc.Encoder()
    encoder.set_in_sample_rate(rate)
    encoder.set_channels(1)
    encoder.set_bit_rate(48)
    encoder.set_quality(2)
    pause = bytes(round(rate * 0.12) * 2)
    return encoder.encode(pause.join(chunks)) + encoder.flush()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("model", type=Path, help="path to it_IT-paola-medium.onnx")
    model = parser.parse_args().model
    for path, digest in (
        (model, "f9b8658aa8c01f8280aa88488f6e7643a639b6225a81514c40440a01f6364a20"),
        (Path(f"{model}.json"), "10e46e8534dd2d4051f1534ba6542f189f854454acea44a6d45ff464a83260fa"),
    ):
        if hashlib.sha256(path.read_bytes()).hexdigest() != digest:
            raise ValueError(f"Unexpected model file: {path}. See audio/README.md.")

    groups = json.loads(subprocess.check_output(["node", "audio/phrases.mjs"], cwd=ROOT))
    onnxruntime.set_seed(42)
    voice = PiperVoice.load(model)
    index = {}
    files = {}
    for group, lines in groups.items():
        if not re.fullmatch("[a-z0-9-]+", group):
            raise ValueError(f"Invalid group name: {group!r}")
        data = bytearray()
        for text in lines:
            start = len(data)
            data.extend(encode(voice, text))
            index[text] = [group, start, len(data)]
        files[f"{group}.mp3"] = data
        print(f"{group}: {len(lines)} clips, {len(data):,} bytes", flush=True)

    # Render everything before replacing any of the working pack.
    files["index.json"] = (json.dumps(index, ensure_ascii=False, indent=2) + "\n").encode()
    size = sum(map(len, files.values()))
    if size > 10_000_000:
        raise ValueError(f"Voice pack exceeds 10 MB: {size:,} bytes")
    OUTPUT.mkdir(exist_ok=True)
    for name, content in files.items():
        (OUTPUT / name).write_bytes(content)
    print(f"{len(index)} phrases, {size:,} bytes including index")


if __name__ == "__main__":
    main()
