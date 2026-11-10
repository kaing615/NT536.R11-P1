#!/usr/bin/env bash
# Tạo chứng chỉ TLS self-signed cho LAN (WebRTC/WSS)
# Usage:
#   ./scripts/gen-certs.sh                 # đọc .env nếu có
#   ./scripts/gen-certs.sh 192.168.80.5 laptop.local
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
KEYS="${ROOT}/asterisk/keys"
mkdir -p "${KEYS}"

if [ -f "${ROOT}/.env" ]; then
  # shellcheck disable=SC1091
  set -a; source "${ROOT}/.env"; set +a
fi

SAN_IP="${1:-${TLS_SAN_IP:-${EXTERNAL_IP:-127.0.0.1}}}"
SAN_DNS="${2:-${TLS_SAN_DNS:-localhost}}"
DAYS="${CERT_DAYS:-825}"

CNF="${KEYS}/openssl-san.cnf"
cat > "${CNF}" <<EOF
[req]
default_bits = 2048
prompt = no
default_md = sha256
distinguished_name = dn
x509_extensions = v3_req

[dn]
C = VN
O = Orion Escape
CN = ${SAN_DNS}

[v3_req]
subjectAltName = @alt_names
basicConstraints = CA:FALSE
keyUsage = digitalSignature, keyEncipherment
extendedKeyUsage = serverAuth

[alt_names]
IP.1 = ${SAN_IP}
IP.2 = 127.0.0.1
DNS.1 = ${SAN_DNS}
DNS.2 = localhost
EOF

openssl req -x509 -nodes -newkey rsa:2048 \
  -keyout "${KEYS}/asterisk.key" \
  -out "${KEYS}/asterisk.crt" \
  -days "${DAYS}" \
  -config "${CNF}"

cat "${KEYS}/asterisk.key" "${KEYS}/asterisk.crt" > "${KEYS}/asterisk.pem"
# Asterisk res_crypto từ chối key nếu group/other readable
chmod 600 "${KEYS}/asterisk.key"
chmod 644 "${KEYS}/asterisk.crt" "${KEYS}/asterisk.pem"

echo "OK: ${KEYS}/asterisk.crt + asterisk.key (+ pem)"
echo "SAN: IP=${SAN_IP} DNS=${SAN_DNS}"
echo
echo "=== WebRTC / trình duyệt ==="
echo "1) WebRTC BẮT BUỘC HTTPS trang web + WSS tới Asterisk (trình duyệt chặn WS/SIP không bảo mật)."
echo "2) Self-signed: mở một lần https://${SAN_IP}:8089/ws (hoặc https://${SAN_DNS}:8089/ws),"
echo "   bấm Advanced → Proceed / chấp nhận cert, rồi mới đăng ký SIP.js."
echo "3) Let's Encrypt (khi CÓ domain trỏ về máy):"
echo "   sudo apt install certbot"
echo "   sudo certbot certonly --standalone -d your.domain.tld"
echo "   sudo cp /etc/letsencrypt/live/your.domain.tld/fullchain.pem ${KEYS}/asterisk.crt"
echo "   sudo cp /etc/letsencrypt/live/your.domain.tld/privkey.pem ${KEYS}/asterisk.key"
echo "   cat ${KEYS}/asterisk.key ${KEYS}/asterisk.crt > ${KEYS}/asterisk.pem"
echo "   docker compose restart asterisk"
echo "   (Cổng 80 cần trống lúc certbot standalone; hoặc dùng DNS challenge.)"
