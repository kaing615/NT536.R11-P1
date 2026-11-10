#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
DIR="${ROOT}/audio/asterisk"
fail=0
shopt -s nullglob
files=("${DIR}"/*.wav)
echo "Count: ${#files[@]}"
[ ${#files[@]} -ge 11 ] || { echo "Need >=11 wav"; exit 1; }
for f in "${files[@]}"; do
  info=$(ffprobe -v error -select_streams a:0 \
    -show_entries stream=sample_rate,channels,bits_per_raw_sample,sample_fmt,codec_name \
    -of csv=p=0 "${f}")
  echo "$(basename "$f"): ${info}"
  rate=$(ffprobe -v error -select_streams a:0 -show_entries stream=sample_rate -of csv=p=0 "${f}")
  ch=$(ffprobe -v error -select_streams a:0 -show_entries stream=channels -of csv=p=0 "${f}")
  if [ "${rate}" != "8000" ] || [ "${ch}" != "1" ]; then
    echo "FAIL format ${f}"
    fail=$((fail + 1))
  fi
done
[ "${fail}" -eq 0 ]
echo "verify_asterisk_audio: OK"
