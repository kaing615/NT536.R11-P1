#!/usr/bin/env bash
# Cloud Agent / host có cả iptables-nft và iptables-legacy: Docker đôi khi
# chỉ ghi rule FORWARD cho bridge custom vào nft, còn legacy FORWARD policy DROP
# → container↔container (AMI 5038, healthcheck nội bộ…) timeout.
# Chạy trên host (cần sudo), không trong container.
set -euo pipefail

if [[ "${EUID:-$(id -u)}" -ne 0 ]]; then
  echo "Cần root: sudo $0" >&2
  exit 1
fi

if ! command -v iptables-legacy >/dev/null 2>&1; then
  echo "Không có iptables-legacy — bỏ qua." >&2
  exit 0
fi

mapfile -t BRIDGES < <(ip -o link show type bridge 2>/dev/null | awk -F': ' '{print $2}' | grep -E '^br-' || true)
if [[ ${#BRIDGES[@]} -eq 0 ]]; then
  echo "Không tìm thấy bridge docker br-*." >&2
  exit 0
fi

for BR in "${BRIDGES[@]}"; do
  iptables-legacy -C DOCKER-FORWARD -i "$BR" -j ACCEPT 2>/dev/null \
    || iptables-legacy -A DOCKER-FORWARD -i "$BR" -j ACCEPT
  iptables-legacy -C DOCKER-BRIDGE -o "$BR" -j DOCKER 2>/dev/null \
    || iptables-legacy -A DOCKER-BRIDGE -o "$BR" -j DOCKER
  iptables-legacy -C DOCKER-CT -o "$BR" -m conntrack --ctstate RELATED,ESTABLISHED -j ACCEPT 2>/dev/null \
    || iptables-legacy -A DOCKER-CT -o "$BR" -m conntrack --ctstate RELATED,ESTABLISHED -j ACCEPT
  echo "OK legacy FORWARD cho $BR"
done
