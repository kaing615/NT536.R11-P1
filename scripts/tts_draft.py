#!/usr/bin/env python3
"""Sinh audio nháp từ audio/script/orion_lines.yaml.

Phương án A (mặc định, offline): Piper + giọng vi_VN (diemdam-medium).
  Ưu: chạy LAN/offline khi demo; tái lập được; không phụ thuộc cloud.
  Nhược: chất lượng kém TTS neural online; cần tải model ~60MB lần đầu.

Phương án B (online): edge-tts (vi-VN-HoaiMyNeural / vi-VN-NamMinhNeural).
  Ưu: giọng tự nhiên hơn, không cần model local lớn.
  Nhược: cần Internet; rủi ro khi demo mất mạng; phụ thuộc dịch vụ Microsoft.

Usage:
  python3 scripts/tts_draft.py
  python3 scripts/tts_draft.py --engine edge
  python3 scripts/tts_draft.py --engine piper --download-model
"""
from __future__ import annotations

import argparse
import os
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

VOICE_EDGE = {
    "orion_cold": "vi-VN-HoaiMyNeural",
    "male_tired": "vi-VN-NamMinhNeural",
    "machine": "vi-VN-HoaiMyNeural",
    "male_urgent": "vi-VN-NamMinhNeural",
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


def synth_edge(text: str, out_wav: Path, voice: str) -> None:
    try:
        import edge_tts  # noqa: F401
    except ImportError:
        subprocess.check_call([sys.executable, "-m", "pip", "install", "--user", "-q", "edge-tts"])
    out_mp3 = out_wav.with_suffix(".mp3")
    out_wav.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run(
        [
            sys.executable,
            "-m",
            "edge_tts",
            "--voice",
            voice,
            "--text",
            text.strip(),
            "--write-media",
            str(out_mp3),
        ],
        check=True,
    )
    subprocess.run(
        ["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-i", str(out_mp3), str(out_wav)],
        check=True,
    )
    out_mp3.unlink(missing_ok=True)


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--engine", choices=["piper", "edge"], default="piper")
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
        out = RAW / f"{fid}.wav"
        print(f"[{args.engine}] {fid} <- {item.get('speaker')}")
        if args.engine == "piper":
            scale = 1.05 if item.get("voice_hint") == "orion_cold" else 1.0
            if item.get("voice_hint") == "machine":
                scale = 0.95
            synth_piper(text, out, length_scale=scale)
        else:
            voice = VOICE_EDGE.get(item.get("voice_hint", ""), "vi-VN-HoaiMyNeural")
            synth_edge(text, out, voice)
        print(f"  -> {out}")

    print(f"Done. Raw WAV in {RAW}")
    print("Next: ./scripts/convert_audio.sh && ./scripts/deploy_audio.sh")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
