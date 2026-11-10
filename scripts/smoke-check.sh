#!/usr/bin/env bash
# Nghiệm thu Giai đoạn 1 — chạy sau: docker compose up -d
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "${ROOT}"

echo "== compose ps =="
docker compose ps

echo "== core show version =="
docker compose exec -T asterisk asterisk -rx "core show version"

echo "== pjsip show transports =="
docker compose exec -T asterisk asterisk -rx "pjsip show transports"

echo "== pjsip show endpoints (đếm sv) =="
docker compose exec -T asterisk asterisk -rx "pjsip show endpoints"

echo "== health =="
docker inspect --format '{{.State.Health.Status}}' orion-asterisk

echo
echo "Tiếp theo (thủ công): đăng ký Linphone bằng sv01 trong accounts.csv,"
echo "rồi chạy: docker compose exec asterisk asterisk -rx 'pjsip show contacts'"
echo "Kỳ vọng: contact sv01/... trạng thái Avail."
