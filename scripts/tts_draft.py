#!/usr/bin/env python3
"""Sinh audio từ audio/script/orion_lines.yaml.

Mặc định: edge-tts (online) — vi-VN-HoaiMyNeural / vi-VN-NamMinhNeural.
Dự phòng offline: --engine piper.

Usage:
  python3 scripts/tts_draft.py
  python3 scripts/tts_draft.py --engine edge
  python3 scripts/tts_draft.py --engine piper --download-model
"""
from __future__ import annotations

import argparse
import shutil
import subprocess
import sys
import urllib.request
from pathlib import Path

try:
    import yaml
except ImportError:
    subprocess.check_call([sys.executable, "-m", "pip", "install", "--user", "-q", "pyyaml"])
    import yaml

ROOT = Path(__file__).resolve().parents[1]
SCRIPT = ROOT / "audio" / "script" / "orion_lines.yaml"
RAW = ROOT / "audio" / "raw"
MODEL_DIR = ROOT / "audio" / "models" / "piper" / "vi_VN-diemdam-medium"
MODEL_ONNX = MODEL_DIR / "vi_VN-diemdam-medium.onnx"
MODEL_CFG = MODEL_DIR / "vi_VN-diemdam-medium.onnx.json"
HF_ONNX = (
    "https://huggingface.co/vnhellboy/vietnamese-piper-voices/resolve/main/"
    "vits-piper-vi_VN-diemdam-medium/vi_VN-diemdam-medium.onnx?download=true"
)
HF_CFG = (
    "https://huggingface.co/vnhellboy/vietnamese-piper-voices/resolve/main/"
    "vits-piper-vi_VN-diemdam-medium/vi_VN-diemdam-medium.onnx.json?download=true"
)

EDGE_PRESET = {
    "orion_cold": {
        "voice": "vi-VN-HoaiMyNeural",
        "rate": "-12%",
        "pitch": "-4Hz",
    },
    "male_tired": {
        "voice": "vi-VN-NamMinhNeural",
        "rate": "-8%",
        "pitch": "-2Hz",
    },
    "machine": {
        "voice": "vi-VN-HoaiMyNeural",
        "rate": "+8%",
        "pitch": "-8Hz",
    },
    "male_urgent": {
        "voice": "vi-VN-NamMinhNeural",
        "rate": "+10%",
        "pitch": "+1Hz",
    },
}


def download_model() -> None:
    MODEL_DIR.mkdir(parents=True, exist_ok=True)
    if not MODEL_ONNX.exists() or MODEL_ONNX.stat().st_size < 1_000_000:
        print(f"Downloading {MODEL_ONNX.name} ...")
        urllib.request.urlretrieve(HF_ONNX, MODEL_ONNX)
    if not MODEL_CFG.exists() or MODEL_CFG.stat().st_size < 100:
        print(f"Downloading {MODEL_CFG.name} ...")
        urllib.request.urlretrieve(HF_CFG, MODEL_CFG)


def which_piper() -> str:
    p = shutil.which("piper") or str(Path.home() / ".local" / "bin" / "piper")
    if not Path(p).exists():
        raise SystemExit("piper not found. pip install --user piper-tts")
    return p


def synth_piper(text: str, out_wav: Path, length_scale: float = 1.0) -> None:
    piper = which_piper()
    download_model()
    out_wav.parent.mkdir(parents=True, exist_ok=True)
    cmd = [
        piper,
        "-m",
        str(MODEL_ONNX),
        "-c",
        str(MODEL_CFG),
        "-f",
        str(out_wav),
        "--length-scale",
        str(length_scale),
        "--sentence-silence",
        "0.35",
    ]
    subprocess.run(cmd, input=text.strip() + "\n", text=True, check=True)


def synth_edge(text: str, out_wav: Path, voice: str, rate: str, pitch: str) -> None:
    try:
        import edge_tts  # noqa: F401
    except ImportError:
        subprocess.check_call([sys.executable, "-m", "pip", "install", "--user", "-q", "edge-tts"])
    out_mp3 = out_wav.with_suffix(".mp3")
    out_wav.parent.mkdir(parents=True, exist_ok=True)
    cmd = [
        sys.executable,
        "-m",
        "edge_tts",
        "--voice",
        voice,
        f"--rate={rate}",
        f"--pitch={pitch}",
        "--text",
        text.strip(),
        "--write-media",
        str(out_mp3),
    ]
    subprocess.run(cmd, check=True)
    subprocess.run(
        ["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-i", str(out_mp3), str(out_wav)],
        check=True,
    )
    out_mp3.unlink(missing_ok=True)


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--engine", choices=["piper", "edge"], default="edge")
    ap.add_argument("--download-model", action="store_true")
    ap.add_argument("--only", default="", help="comma list of file ids")
    args = ap.parse_args()

    if args.download_model:
        download_model()

    data = yaml.safe_load(SCRIPT.read_text(encoding="utf-8"))
    only = {x.strip() for x in args.only.split(",") if x.strip()}
    RAW.mkdir(parents=True, exist_ok=True)

    for key, item in data["lines"].items():
        fid = item["file"]
        if only and fid not in only and key not in only:
            continue
        text = " ".join(item["text"].split())
        hint = item.get("voice_hint", "orion_cold")
        out = RAW / f"{fid}.wav"
        print(f"[{args.engine}] {fid} <- {item.get('speaker')} ({hint})")
        if args.engine == "piper":
            scale = 1.05 if hint == "orion_cold" else 1.0
            if hint == "machine":
                scale = 0.95
            if hint == "male_urgent":
                scale = 0.9
            synth_piper(text, out, length_scale=scale)
        else:
            preset = EDGE_PRESET.get(hint, EDGE_PRESET["orion_cold"])
            edge = item.get("edge", {})
            voice = edge.get("voice", preset["voice"])
            rate = edge.get("rate", preset["rate"])
            pitch = edge.get("pitch", preset["pitch"])
            synth_edge(text, out, voice, rate, pitch)
        print(f"  -> {out}")

    print(f"Done. Raw WAV in {RAW}")
    print("Next: ./scripts/convert_audio.sh && ./scripts/deploy_audio.sh")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
