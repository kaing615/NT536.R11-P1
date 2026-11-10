#!/usr/bin/env bash
# Chạy gần giống CI trên máy local/WSL (Build → Smoke; Trivy nếu có)
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "${ROOT}"

cp -n .env.example .env 2>/dev/null || true
./scripts/gen-accounts.sh
./scripts/gen-certs.sh "${TLS_SAN_IP:-127.0.0.1}" "${TLS_SAN_DNS:-localhost}"

docker compose build
docker compose up -d

echo "Chờ healthy..."
for i in $(seq 1 40); do
  st=$(docker inspect --format '{{.State.Health.Status}}' orion-asterisk 2>/dev/null || echo missing)
  echo "health=$st"
  [ "$st" = "healthy" ] && break
  [ "$st" = "unhealthy" ] && docker compose logs --tail=80 asterisk && exit 1
  sleep 3
done

./scripts/smoke-check.sh
SIP_SERVER=127.0.0.1 SIP_CONTACT_IP=127.0.0.1 python3 scripts/sip-register-smoke.py

if command -v trivy >/dev/null 2>&1; then
  trivy image --severity CRITICAL,HIGH --exit-code 1 --ignore-unfixed orion-escape-asterisk:20.21.0
else
  echo "Bỏ qua Trivy (chưa cài). CI GitHub sẽ scan."
fi

echo "ci-local: OK"
