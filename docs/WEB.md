# Giai đoạn 4 — Website softphone

## Vì sao Vite + SIP.js 0.21

| Lựa chọn | Lý do |
|---|---|
| **Vite** (không thuần HTML rời) | Dev server HTTPS + proxy `/api`, build ES module, tách chunk `sip.js`, preview LAN. Vẫn ra static `dist/` phục vụ offline. |
| **SIP.js 0.21.2** (không JsSIP) | API Session hiện đại; `sessionDescriptionHandler.sendDtmf()` gọi `RTCRtpSender.dtmf.insertDTMF` → **RFC 4733** đúng với `dtmf_mode=rfc4733` / `Read()` ext 100. Pin + vendor trong `web/public/vendor/sip.js-0.21.2/`. |

## Chạy

```bash
# 1) Pool tài khoản → accounts.json (chỉ sv01..sv20)
./scripts/gen-accounts.sh          # nếu chưa có accounts.csv
node scripts/gen-accounts-json.mjs

# 2) Asterisk
docker compose up -d

# 3) Lease server (khuyến nghị) + web
cd web
npm install
npm run lease                      # :8787
npm run dev:https                  # :5173 HTTPS, proxy /api
```

Build + HTTPS LAN:

```bash
cd web
npm run build
npm run lease &
npm run serve:https                # :5443 — dùng cert asterisk/keys nếu có
```

Mở `https://<IP-LAN>:5173` (dev) hoặc `:5443` (build). Chấp nhận cert self-signed. Với WSS Asterisk: mở trước `https://<IP>:8089/ws` rồi Proceed.

## Cấu hình

`web/public/config.json`:

- `wssUrl` rỗng → `wss://<hostname-trang>:8089/ws`
- `sipDomain` rỗng → hostname trang
- `useLease: true` → ưu tiên `/api/lease`, fallback random `accounts.json`

## Softphone — DTMF

Trong cuộc gọi (ext 100), bàn phím gọi `sendDtmf(tone)` → RTP telephone-event (RFC 4733), Asterisk `Read()` nhận mã 3 số.

## Bảo mật

- Pool chỉ endpoint WebRTC `svXXw` → context `[escape]`, `max_contacts=1`, không trunk.
- **Rủi ro:** `accounts.json` phía client lộ mật khẩu pool. Giảm rủi ro bằng lease server (credential theo phiên, TTL, thu hồi khi đóng tab) + không commit `accounts.csv` / `accounts.json` lên remote công khai nếu repo public.

## Hạn chế trình duyệt

| Trình duyệt | Ghi chú |
|---|---|
| Chrome / Edge | Đầy đủ (khuyến nghị demo) |
| Firefox | OK; có thể hỏi micro/WSS rõ hơn |
| Safari (iOS/macOS) | Cần HTTPS; autoplay video bị hạn chế (đã không autoplay tiếng); WebRTC ổn trên bản mới |

## Kịch bản nghiệm thu LAN

1. Điện thoại + laptop cùng Wi-Fi, mở softphone HTTPS.
2. Kết nối → Đã đăng ký.
3. Gọi `0` → nghe intro.
4. `101` → `102` → `103` → ghi sổ tay.
5. `100` → DTMF `739` → nghe **KẾT 1** (`ending1_escape`).

## Checklist lỗi (mục 3)

| Tình huống | Thông báo VI | Cách tái hiện |
|---|---|---|
| Không HTTPS | Cần HTTPS… | Mở qua `http://` (không phải localhost) |
| Chặn micro | Chưa cấp quyền micro… | Block microphone |
| WSS / cert | Không kết nối được WSS… | Chưa accept `https://host:8089/ws` |
| Asterisk down | Asterisk offline… | `docker compose stop asterisk` rồi Gọi |
| Hết lease | Hết tài khoản rảnh… | Chiếm 20 lease hoặc mock 503 |
| Softphone fail | Fallback demo video | Sau lỗi → khối “Xem demo” hiện |

## Lighthouse

Sau `npm run build && npm run preview`, chạy Lighthouse mobile trên trang tĩnh. Mục tiêu ≥ 85 Performance / Accessibility / Best Practices.
