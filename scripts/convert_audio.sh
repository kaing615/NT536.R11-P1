#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
RAW="${ROOT}/audio/raw"
MIXED="${ROOT}/audio/mixed"
OUT8="${ROOT}/audio/asterisk"
OUT16="${ROOT}/audio/asterisk16"
DO16="${EXPORT_16KHZ:-0}"

mkdir -p "${MIXED}" "${OUT8}" "${OUT16}"

if ! command -v ffmpeg >/dev/null; then
  echo "Can ffmpeg" >&2
  exit 1
fi

shopt -s nullglob
files=("${RAW}"/*.wav)
if [ ${#files[@]} -eq 0 ]; then
  echo "Khong co file trong ${RAW}. Chay: python3 scripts/tts_draft.py" >&2
  exit 1
fi

# Chi cat silence DAU/CUOI (areverse). Khong dung stop_periods=1 de tranh cat giua cau.
TRIM_ENDS="silenceremove=start_periods=1:start_duration=0.08:start_threshold=-45dB:detection=peak,areverse,silenceremove=start_periods=1:start_duration=0.12:start_threshold=-45dB:detection=peak,areverse"
LOUD="loudnorm=I=-16:TP=-1.5:LRA=11"

for src in "${files[@]}"; do
  base="$(basename "${src}" .wav)"
  hi="${MIXED}/${base}_48k.wav"
  a8="${OUT8}/${base}.wav"
  a16="${OUT16}/${base}.wav"

  ffmpeg -y -hide_banner -loglevel error -i "${src}" \
    -af "${TRIM_ENDS},${LOUD}" \
    -ar 48000 -ac 1 -c:a pcm_s24le \
    "${hi}"

  ffmpeg -y -hide_banner -loglevel error -i "${hi}" \
    -ar 8000 -ac 1 -c:a pcm_s16le \
    "${a8}"

  if [ "${DO16}" = "1" ]; then
    ffmpeg -y -hide_banner -loglevel error -i "${hi}" \
      -ar 16000 -ac 1 -c:a pcm_s16le \
      "${a16}"
  fi

  dur=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "${a8}")
  echo "OK ${base} (${dur}s @8kHz)"
done

echo "Asterisk 8kHz -> ${OUT8}"
[ "${DO16}" = "1" ] && echo "16kHz -> ${OUT16}"
