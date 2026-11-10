#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT_CONF="${ROOT}/asterisk/conf/pjsip_users.conf"
OUT_CSV="${ROOT}/accounts.csv"
COUNT="${1:-20}"

if ! command -v openssl >/dev/null 2>&1; then
  echo "Cần openssl để sinh mật khẩu." >&2
  exit 1
fi

umask 077
: > "${OUT_CONF}"

echo "softphone_user,webrtc_user,password,callerid_num,callerid_name,sip_server,sip_port,wss_url" > "${OUT_CSV}"

gen_password() {
  openssl rand -base64 24 | tr -d '=+/_' | tr -d '\n' | cut -c1-20
}

for num in $(seq 1 "${COUNT}"); do
  id=$(printf 'sv%02d' "${num}")
  wid=$(printf 'sv%02dw' "${num}")
  pw="$(gen_password)"

  cat >> "${OUT_CONF}" <<EOF
[${id}](softphone-endpoint)
auth=${id}
aors=${id}
callerid="${id}" <${id}>

[${id}](softphone-auth)
username=${id}
password=${pw}

[${id}](softphone-aor)

[${wid}](webrtc-endpoint)
auth=${wid}
aors=${wid}
callerid="${id}" <${id}>

[${wid}](webrtc-auth)
username=${wid}
password=${pw}

[${wid}](webrtc-aor)

EOF

  echo "${id},${wid},${pw},${id},${id},HOST_IP,5060,wss://HOST_IP:8089/ws" >> "${OUT_CSV}"
done

chmod 600 "${OUT_CONF}" "${OUT_CSV}"
echo "Đã ghi: ${OUT_CONF}"
echo "Đã ghi: ${OUT_CSV}"
echo "Nhớ thay HOST_IP trong accounts.csv bằng EXTERNAL_IP thật trước khi phát cho người chơi."
