#!/usr/bin/env bash
# Firewall tối thiểu (Linux/WSL nếu bật ufw). Trên Windows: mở cùng port trong Windows Defender Firewall.
set -euo pipefail

echo "Mở port Orion Escape (cần sudo)..."
sudo ufw allow 5060/udp comment 'Orion SIP UDP'
sudo ufw allow 8089/tcp comment 'Orion HTTPS/WSS'
sudo ufw allow 10000:10100/udp comment 'Orion RTP'
echo "Trạng thái:"
sudo ufw status | grep -E '5060|8089|10000' || true
echo
echo "Windows (PowerShell Admin) tương đương:"
echo "  New-NetFirewallRule -DisplayName 'Orion SIP' -Direction Inbound -Protocol UDP -LocalPort 5060 -Action Allow"
echo "  New-NetFirewallRule -DisplayName 'Orion WSS' -Direction Inbound -Protocol TCP -LocalPort 8089 -Action Allow"
echo "  New-NetFirewallRule -DisplayName 'Orion RTP' -Direction Inbound -Protocol UDP -LocalPort 10000-10100 -Action Allow"
