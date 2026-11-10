#!/bin/bash
set -euo pipefail

EXTERNAL_IP="${EXTERNAL_IP:-127.0.0.1}"
LOCAL_NET="${LOCAL_NET:-127.0.0.0/8,10.0.0.0/8,172.16.0.0/12,192.168.0.0/16}"
TLS_SAN_IP="${TLS_SAN_IP:-$EXTERNAL_IP}"
TLS_SAN_DNS="${TLS_SAN_DNS:-localhost}"

echo "[orion] EXTERNAL_IP=${EXTERNAL_IP}"
echo "[orion] LOCAL_NET=${LOCAL_NET}"

mkdir -p /etc/asterisk /etc/asterisk/runtime /etc/asterisk/keys

if [ -d /opt/asterisk-stock ]; then
  for item in /opt/asterisk-stock/*; do
    base="$(basename "$item")"
    case "$base" in
      keys|runtime) continue ;;
    esac
    cp -a "$item" /etc/asterisk/
  done
fi

if [ -d /opt/escape/conf ]; then
  for item in /opt/escape/conf/*; do
    [ -e "$item" ] || continue
    base="$(basename "$item")"
    case "$base" in
      keys|runtime) continue ;;
    esac
    cp -a "$item" /etc/asterisk/
  done
fi

if [ -f /etc/asterisk/pjsip_transports.conf.template ]; then
  sed \
    -e "s|__EXTERNAL_IP__|${EXTERNAL_IP}|g" \
    -e "s|__LOCAL_NET__|${LOCAL_NET}|g" \
    /etc/asterisk/pjsip_transports.conf.template \
    > /etc/asterisk/runtime/pjsip_transports.conf
  cp /etc/asterisk/runtime/pjsip_transports.conf /etc/asterisk/pjsip_transports.conf
  echo "[orion] Đã render pjsip_transports.conf"
else
  echo "[orion] CẢNH BÁO: thiếu pjsip_transports.conf.template" >&2
fi

CERT=/etc/asterisk/keys/asterisk.crt
KEY=/etc/asterisk/keys/asterisk.key
PEM=/etc/asterisk/keys/asterisk.pem
if [ ! -f "$CERT" ] || [ ! -f "$KEY" ]; then
  echo "[orion] Tạo chứng chỉ self-signed (SAN IP=${TLS_SAN_IP}, DNS=${TLS_SAN_DNS})"
  TMPCNF="$(mktemp)"
  cat > "$TMPCNF" <<EOF
[req]
default_bits = 2048
prompt = no
default_md = sha256
distinguished_name = dn
x509_extensions = v3_req
[dn]
C = VN
O = Orion Escape
CN = ${TLS_SAN_DNS}
[v3_req]
subjectAltName = IP:${TLS_SAN_IP},IP:127.0.0.1,DNS:${TLS_SAN_DNS},DNS:localhost
basicConstraints = CA:FALSE
keyUsage = digitalSignature, keyEncipherment
extendedKeyUsage = serverAuth
EOF
  openssl req -x509 -nodes -newkey rsa:2048 \
    -keyout "$KEY" \
    -out "$CERT" \
    -days 825 \
    -config "$TMPCNF"
  rm -f "$TMPCNF"
  cat "$KEY" "$CERT" > "$PEM"
fi
if [ ! -f "$PEM" ]; then
  cat "$KEY" "$CERT" > "$PEM"
fi

chown -R asterisk:asterisk /etc/asterisk/keys /etc/asterisk/runtime 2>/dev/null || true
chmod 644 "$CERT" "$PEM" 2>/dev/null || true
chmod 600 "$KEY" 2>/dev/null || true

if [ ! -f /etc/asterisk/pjsip_users.conf ]; then
  echo "[orion] LỖI: thiếu /etc/asterisk/pjsip_users.conf" >&2
  echo "[orion] Chạy trên host: ./scripts/gen-accounts.sh" >&2
  exit 1
fi

if [ -x /usr/local/bin/entrypoint.sh ]; then
  exec /usr/local/bin/entrypoint.sh "$@"
fi
exec "$@"
