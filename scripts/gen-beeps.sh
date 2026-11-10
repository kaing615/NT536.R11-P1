#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="${ROOT}/asterisk/sounds/custom"
mkdir -p "${OUT}"

if ! command -v ffmpeg >/dev/null 2>&1; then
  echo "Can ffmpeg" >&2
  exit 1
fi

mk() {
  local name="$1" freq="$2" dur="$3"
  ffmpeg -y -hide_banner -loglevel error \
    -f lavfi -i "sine=frequency=${freq}:duration=${dur}" \
    -ar 8000 -ac 1 -c:a pcm_mulaw -f mulaw \
    "${OUT}/${name}.ulaw"
  ffmpeg -y -hide_banner -loglevel error \
    -f lavfi -i "sine=frequency=${freq}:duration=${dur}" \
    -ar 8000 -ac 1 \
    "${OUT}/${name}.wav"
  echo "OK ${name} (${freq}Hz ${dur}s)"
}

mk intro 440 1.2
mk clue101 520 0.8
mk clue102 560 0.8
mk clue103 600 0.8
mk friend_refuse 300 1.0
mk door_prompt 660 0.6
mk door_wrong 220 0.7
mk door_hint 700 0.5
mk ending1_escape 880 1.5
mk ending2_alarm 180 1.5
mk ending3_police 150 1.5
mk invalid_line 250 0.8

ls -la "${OUT}"
