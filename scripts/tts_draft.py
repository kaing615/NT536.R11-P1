#!/usr/bin/env python3
"""Sinh audio từ audio/script/orion_lines.yaml.

Mặc định: Vibi TTS — giọng Việt theo nhân vật (ORION / Khải / Máy kho / Minh).
edge-tts chỉ có 2 Neural vi-VN; Máy kho + Minh dùng Multilingual + FX để tách timbre.
Dự phòng offline: --engine piper.

Usage:
  python3 scripts/tts_draft.py
  python3 scripts/tts_draft.py --engine vibi --publish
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

# 4 giọng nhân vật — mỗi speaker một voice Neural + FX riêng.
# ORION/Khải: vi-VN native. Máy kho/Minh: Multilingual (edge chỉ có 2 voice VI).
EDGE_BY_SPEAKER = {
    "ORION": {
        "voice": "vi-VN-HoaiMyNeural",
        "rate": "-12%",
        "pitch": "-4Hz",
        "fx": (
            "highpass=f=140,lowpass=f=5200,"
            "acompressor=threshold=-20dB:ratio=3:attack=15:release=180:makeup=2,"
            "volume=1.05"
        ),
    },
    "Chu_Khai": {
        "voice": "vi-VN-NamMinhNeural",
        "rate": "-10%",
        "pitch": "-3Hz",
        "fx": (
            "highpass=f=70,equalizer=f=220:t=q:w=1:g=-3,"
            "equalizer=f=3500:t=q:w=1:g=-1,"
            "acompressor=threshold=-22dB:ratio=2.5:attack=25:release=250:makeup=1.5,"
            "volume=1.0"
        ),
    },
    "May_kho": {
        "voice": "en-US-EmmaMultilingualNeural",
        "rate": "-15%",
        "pitch": "-8Hz",
        "fx": (
            "aresample=48000,asetrate=48000*0.94,aresample=48000,atempo=1.06,"
            "highpass=f=450,lowpass=f=2600,"
            "aphaser=in_gain=0.35:out_gain=0.65:delay=2.2:decay=0.35:speed=0.45,"
            "acompressor=threshold=-18dB:ratio=4:attack=5:release=80:makeup=3,"
            "volume=0.95"
        ),
    },
    "Minh": {
        "voice": "en-US-BrianMultilingualNeural",
        "rate": "+10%",
        "pitch": "+1Hz",
        "fx": (
            "highpass=f=160,equalizer=f=2800:t=q:w=1:g=3.5,"
            "equalizer=f=180:t=q:w=1:g=-2,"
            "acompressor=threshold=-18dB:ratio=3.5:attack=10:release=120:makeup=2.5,"
            "volume=1.08"
        ),
    },
}

# voice_hint → speaker preset (YAML vẫn dùng hint).
HINT_TO_SPEAKER = {
    "orion_cold": "ORION",
    "male_tired": "Chu_Khai",
    "machine": "May_kho",
    "male_urgent": "Minh",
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


def resolve_edge_preset(item: dict) -> tuple[str, dict]:
    speaker = str(item.get("speaker") or "ORION")
    hint = item.get("voice_hint", "")
    key = speaker if speaker in EDGE_BY_SPEAKER else HINT_TO_SPEAKER.get(hint, "ORION")
    preset = dict(EDGE_BY_SPEAKER[key])
    edge = item.get("edge") or {}
    for k in ("voice", "rate", "pitch", "fx"):
        if k in edge and edge[k] is not None:
            preset[k] = edge[k]
    return key, preset


def synth_edge(text: str, out_wav: Path, voice: str, rate: str, pitch: str, fx: str) -> None:
    try:
        import edge_tts  # noqa: F401
    except ImportError:
        subprocess.check_call([sys.executable, "-m", "pip", "install", "--user", "-q", "edge-tts"])
    out_mp3 = out_wav.with_suffix(".mp3")
    tmp_wav = out_wav.with_suffix(".rawtts.wav")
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
    last_err: Exception | None = None
    for attempt in range(1, 5):
        try:
            subprocess.run(cmd, check=True, capture_output=True, text=True)
            last_err = None
            break
        except subprocess.CalledProcessError as exc:
            last_err = exc
            err = (exc.stderr or "")[-300:]
            print(f"  retry {attempt}/4 edge_tts: {err}")
            import time

            time.sleep(1.2 * attempt)
    if last_err is not None:
        raise last_err
    subprocess.run(
        ["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-i", str(out_mp3), str(tmp_wav)],
        check=True,
    )
    out_mp3.unlink(missing_ok=True)
    af = fx if fx else "anull"
    subprocess.run(
        [
            "ffmpeg",
            "-y",
            "-hide_banner",
            "-loglevel",
            "error",
            "-i",
            str(tmp_wav),
            "-af",
            af,
            "-ar",
            "48000",
            "-ac",
            "1",
            "-c:a",
            "pcm_s24le",
            str(out_wav),
        ],
        check=True,
    )
    tmp_wav.unlink(missing_ok=True)


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--engine", choices=["vibi", "piper", "edge"], default="vibi")
    ap.add_argument("--publish", action="store_true", help="Validate and publish the complete Vibi voice pack")
    ap.add_argument("--dry-run", action="store_true", help="Check Vibi model and estimate credits without synthesis")
    ap.add_argument("--download-model", action="store_true")
    ap.add_argument("--only", default="", help="comma list of file ids")
    args = ap.parse_args()

    if args.download_model:
        download_model()

    data = yaml.safe_load(SCRIPT.read_text(encoding="utf-8"))
    only = {x.strip() for x in args.only.split(",") if x.strip()}
    if args.engine == "vibi":
        from vibi_tts import generate
        generate(data, only, args.publish, args.dry_run)
        return 0
    if args.publish or args.dry_run:
        ap.error("--publish / --dry-run require --engine vibi")
    RAW.mkdir(parents=True, exist_ok=True)

    print("4 giọng edge:")
    for sp, p in EDGE_BY_SPEAKER.items():
        print(f"  {sp:10} -> {p['voice']}  rate={p['rate']} pitch={p['pitch']}")

    for key, item in data["lines"].items():
        fid = item["file"]
        if only and fid not in only and key not in only:
            continue
        text = " ".join(item["text"].split())
        out = RAW / f"{fid}.wav"
        if args.engine == "piper":
            hint = item.get("voice_hint", "orion_cold")
            print(f"[piper] {fid} <- {item.get('speaker')} ({hint})")
            scale = 1.05 if hint == "orion_cold" else 1.0
            if hint == "machine":
                scale = 0.95
            if hint == "male_urgent":
                scale = 0.9
            synth_piper(text, out, length_scale=scale)
        else:
            sp_key, preset = resolve_edge_preset(item)
            print(
                f"[edge] {fid} <- {item.get('speaker')} [{sp_key}] "
                f"{preset['voice']} {preset['rate']} {preset['pitch']}"
            )
            synth_edge(
                text,
                out,
                preset["voice"],
                preset["rate"],
                preset["pitch"],
                preset.get("fx", ""),
            )
        print(f"  -> {out}")

    print(f"Done. Raw WAV in {RAW}")
    print("Next: ./scripts/convert_audio.sh && ./scripts/deploy_audio.sh")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
