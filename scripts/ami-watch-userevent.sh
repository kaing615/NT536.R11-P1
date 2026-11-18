#!/usr/bin/env bash
# Nghe UserEvent EscapeEvent từ AMI (Giai đoạn 4B bước 1).
# Mặc định: docker exec vào container + nc localhost:5038 (không cần publish port).
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "${ROOT}"

if [ -f .env ]; then
  # shellcheck disable=SC1091
  set -a
  # Chỉ nạp key AMI_* / đơn giản — tránh source cả file nếu có ký tự lạ
  while IFS='=' read -r k v; do
    case "$k" in
      AMI_SECRET|AMI_HOST|AMI_PORT) export "$k=$v" ;;
    esac
  done < <(grep -E '^(AMI_SECRET|AMI_HOST|AMI_PORT)=' .env || true)
  set +a
fi

AMI_SECRET="${AMI_SECRET:-}"
AMI_HOST="${AMI_HOST:-127.0.0.1}"
AMI_PORT="${AMI_PORT:-5038}"
MODE="${1:-docker}" # docker | host

if [ -z "${AMI_SECRET}" ] || [ "${AMI_SECRET}" = "change-me-to-a-long-random-string" ]; then
  echo "Thiếu AMI_SECRET trong .env" >&2
  exit 1
fi

login_payload() {
  printf 'Action: Login\r\nUsername: bridge\r\nSecret: %s\r\nEvents: user\r\n\r\n' "${AMI_SECRET}"
}

echo "AMI watch → ${MODE} ${AMI_HOST}:${AMI_PORT} (Events: user). Ctrl+C để dừng."
echo "Gợi ý: docker compose exec -T asterisk asterisk -rx 'channel originate Local/sv01-101@test application Wait 25'"

if [ "${MODE}" = "host" ]; then
  {
    login_payload
    # Giữ kết nối mở
    while true; do sleep 3600; done
  } | nc -v "${AMI_HOST}" "${AMI_PORT}"
else
  DC=(docker compose)
  if ! docker info >/dev/null 2>&1; then
    DC=(sudo docker compose)
  fi
  # nc trong container (busybox/netcat)
  "${DC[@]}" exec -T asterisk sh -c "
    command -v nc >/dev/null || command -v netcat >/dev/null || {
      echo 'Container thiếu nc — cài tạm: apt-get update && apt-get install -y netcat-openbsd' >&2
      exit 1
    }
    NC=\$(command -v nc || command -v netcat)
    {
      printf 'Action: Login\\r\\nUsername: bridge\\r\\nSecret: %s\\r\\nEvents: user\\r\\n\\r\\n' '${AMI_SECRET}'
      while true; do sleep 3600; done
    } | \$NC -v 127.0.0.1 5038
  "
fi
