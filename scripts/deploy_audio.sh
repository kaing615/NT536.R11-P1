#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SRC="${ROOT}/audio/asterisk"
DEST_HOST="${ROOT}/asterisk/sounds/escape"
CONTAINER="${CONTAINER_NAME:-orion-asterisk}"

mkdir -p "${DEST_HOST}"
shopt -s nullglob
files=("${SRC}"/*.wav)
if [ ${#files[@]} -eq 0 ]; then
  echo "Thieu ${SRC}/*.wav — chay tts_draft.py + convert_audio.sh" >&2
  exit 1
fi

cp -f "${SRC}"/*.wav "${DEST_HOST}/"
chmod 644 "${DEST_HOST}"/*.wav

if docker ps --format '{{.Names}}' 2>/dev/null | grep -qx "${CONTAINER}" \
  || sudo docker ps --format '{{.Names}}' 2>/dev/null | grep -qx "${CONTAINER}"; then
  DC=(docker)
  docker info >/dev/null 2>&1 || DC=(sudo docker)
  "${DC[@]}" exec -u root "${CONTAINER}" mkdir -p /var/lib/asterisk/sounds/escape
  "${DC[@]}" cp "${DEST_HOST}/." "${CONTAINER}:/var/lib/asterisk/sounds/escape/"
  "${DC[@]}" exec -u root "${CONTAINER}" chown -R asterisk:asterisk /var/lib/asterisk/sounds/escape
  "${DC[@]}" exec -u root "${CONTAINER}" chmod -R a+rX /var/lib/asterisk/sounds/escape
  echo "Deployed vao container ${CONTAINER}:/var/lib/asterisk/sounds/escape"
else
  echo "Container chua chay — da copy toi ${DEST_HOST}"
fi

ls -la "${DEST_HOST}"
