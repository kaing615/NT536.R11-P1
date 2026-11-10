# Runbook — Orion Escape Asterisk (laptop / WSL2)

## Symptoms nhanh

| Triệu chứng | SEV | Hướng xử lý |
|-------------|-----|-------------|
| Container `unhealthy` / không start | SEV1 | Xem Triage → Rollback image/conf |
| Softphone không REGISTER | SEV2 | Port 5060/udp, EXTERNAL_IP, accounts.csv |
| Có tiếng nhưng DTMF/Read lỗi | SEV2 | DTMF RFC4733, RTP 10000-10100 |
| WebRTC không kết nối WSS | SEV2 | Cert self-signed, mở https://IP:8089/ws |
| RTP one-way / im lặng | SEV2 | EXTERNAL_IP, firewall Windows, local_net |

## Triage (≤5 phút)

```bash
docker compose ps
docker inspect --format '{{.State.Health.Status}}' orion-asterisk
docker compose logs --tail=120 asterisk
docker compose exec asterisk asterisk -rx "pjsip show transports"
docker compose exec asterisk asterisk -rx "pjsip show endpoints"
docker compose exec asterisk asterisk -rx "pjsip show contacts"
```

## Rollback

### A) Rollback cấu hình (giữ data AstDB)

```bash
git fetch origin
git checkout <commit-hoặc-tag-ổn>
docker compose up -d --build --force-recreate
docker compose exec asterisk asterisk -rx "core show version"
```

### B) Rollback container / volume hỏng (MẤT AstDB nếu `-v`)

```bash
# An toàn hơn: chỉ recreate, giữ volume
docker compose up -d --force-recreate

# Chỉ khi cần sạch hoàn toàn (mất trạng thái game trong AstDB):
docker compose down
# docker compose down -v   # ← phá hủy asterisk-lib — hỏi nhóm trước
docker compose up -d --build
```

### C) Cert / tài khoản hỏng

```bash
./scripts/gen-certs.sh "$EXTERNAL_IP" localhost
./scripts/gen-accounts.sh          # tạo accounts.csv mới — phát lại cho người chơi
docker compose up -d --force-recreate
```

## Verification sau rollback

- [ ] `health` = healthy
- [ ] `pjsip show transports` có `transport-udp` + `transport-wss`
- [ ] `pjsip show endpoints` → Objects found: 40
- [ ] `python3 scripts/sip-register-smoke.py` → REGISTER 200
- [ ] Softphone Linphone đăng ký `sv01` → contact Avail/NonQual có mặt

## Demo offline (dự phòng)

1. Laptop WSL2 chạy `docker compose up -d` **trước** khi mất mạng.
2. Comment `stunaddr` trong `asterisk/conf/rtp.conf` nếu STUN bị chặn (cần recreate).
3. Softphone cùng máy / cùng LAN; `EXTERNAL_IP` = IP WSL (`hostname -I`).
4. USB/file dự phòng: repo + `accounts.csv` + keys (không commit keys lên git công khai).

## Liên hệ nhóm (điền tay)

- Phụ trách Asterisk: ___
- Phụ trách softphone/demo: ___
- Máy dự phòng `192.168.80.5`: chỉ khi laptop fail
