# Giai đoạn C — Tích hợp Asterisk (SIP.js + event-bridge)

## Thành phần

| Thành phần | Vai trò |
|---|---|
| `web` + **sip.js 0.21.2** | Đăng ký WSS (`svXXw`), gọi 0/101/102/103/100/113 |
| `services/account-lease` | Lease tài khoản còn rảnh; heartbeat; thu hồi khi đóng tab |
| `public/accounts.json` | Pool tối thiểu (random) nếu lease lỗi |
| `services/event-bridge` | AMI → WS: `DOOR_WRONG`, `END`, `CLIP_START`, `SCENE_ENTER` |
| Offline fallback | Mất WSS/mạng → WAV local + mock cửa; nhãn **Chế độ ngoại tuyến** |

## Luồng nghiệm thu

1. Start game → bootstrap SIP → **tự gọi ext 0** (reset AstDB) một lần (`ast_reset_done`)  
2. Sau câu đố → mở khóa speed-dial 101 / 102 / 103  
3. Cửa → tự gọi **100**, DTMF từng phím (RFC 4733); Asterisk `Read()`; bridge `DOOR_WRONG` / `END`  
4. **113** → `END POLICE` (không xác nhận)  
5. Reload có save: **không** gọi lại ext 0; «Chơi lại» thì reset

## Cấu hình Vite

```bash
# web/.env.local (không commit secret)
VITE_LEASE_URL=http://127.0.0.1:8790
VITE_BRIDGE_WS=ws://127.0.0.1:8788/ws/events
VITE_BRIDGE_TOKEN=…
VITE_FORCE_OFFLINE=0
VITE_DOOR_CLIENT_FALLBACK=1   # mock hash khi offline / demo không Asterisk
```

Self-signed WSS: mở `https://[host]:8089/ws` chấp nhận chứng chỉ trước.

## Docker

```bash
docker compose up -d --build asterisk event-bridge account-lease
curl -s http://127.0.0.1:8790/healthz
curl -s http://127.0.0.1:8788/healthz
```

## Bảo mật (rủi ro credential client)

- Pool WebRTC chỉ context **`[escape]`**, không outbound trunk.  
- `max_contacts` hạn chế; AMI bridge chỉ `Events: user`, bind nội bộ.  
- **Giảm rủi ro:** dùng lease backend (password không nằm cố định trong bundle nếu rotate); vẫn coi demo LAN — không deploy Internet với password trong `accounts.json`.  
- Event-bridge **không** gửi Code/Digits xuống client (`normalize.js` chặn).  
- Dự phòng client-validated (hash) chỉ khi offline / `VITE_DOOR_CLIENT_FALLBACK=1` — ghi rõ chỉ để test.

## Lỗi tiếng Việt

Micro / HTTPS / WSS cert / Asterisk offline / hết lease / mất cuộc gọi — xem `web/src/phone/errors-vi.ts`.

## Kiểm thử

```bash
cd services/account-lease && npm test
cd web && npm run build
# Offline ép: VITE_FORCE_OFFLINE=1 npm run dev
# SIP smoke (cần compose asterisk+lease+bridge + Vite):
#   node scripts/sip-smoke.mjs
```
