# Giai đoạn B — Màn chơi + câu đố (audio local)

## Phạm vi

- 4 module câu đố: `directory_torn`, `cctv_timeline`, `terminal_password`, `cable_patch`
- Mỗi module: trạng thái, UI, thắng, gợi ý 3 cấp, bỏ qua, sự kiện hoàn thành
- Điện thoại: **Nghe thử** WAV local; **113** → KẾT 3 (không xác nhận)
- Cửa: keypad + **mock server** SHA-256 (hash cấu hình, không plaintext mã)
- 3 trang kết + sao + Chơi lại / Thử kết thúc khác
- Dữ liệu: `dialogue.json`, `hints.json`, `ui-strings.json`, `scenes.json`

## Cây thư mục bổ sung

```text
web/src/
  puzzles/{types,hint-ui,directory,cctv,terminal,cables,index}.ts
  door/{mock-server,keypad}.ts
  phone/index.ts
  ui/{overlay-host,ending}.ts
  data/ui-strings.json
  styles/puzzles.css
web/public/assets/audio/*.wav
web/scripts/phase-b-tests.mjs
docs/PHASE_B.md
```

## Mock cửa (test only)

```text
SHA-256("739") =
40962624bfc236888ff8a68a74b0c30166b7245423520bb28196b67f57d5e332
```

Client gửi 3 chữ số; `mockDoorCheck` so hash. Production = Asterisk (Giai đoạn C).

## Chạy

```bash
cd web
npm install
npm run test:phase-b
npm run build
npm run dev
# http://127.0.0.1:5173/  (?debug=1 để nhảy màn)
```

## Lượt chơi nghiệm thu → KẾT 1

1. Tiêu đề → Bắt đầu → Space hết intro → Văn phòng  
2. Nhặt 3 mảnh (bàn phím / cốc / khung) → Ghép danh bạ  
3. Cửa phụ → CCTV sắp giờ → mở tủ → cassette; Nghe thử 101  
4. Kho → terminal tên **Khải** → Gọi/Nghe 102  
5. Kỹ thuật → nối 4 cáp → Nghe 103  
6. Cửa → nhập mã đúng (mock) → KẾT 1 (điện thoại reo)

## Bảng test

| Hạng mục | Thắng | Sai | Gợi ý 1–3 | Bỏ qua | Chuột / cảm ứng / phím |
|---|---|---|---|---|---|
| Danh bạ | ✓ | đặt sai ô | ✓ | ✓ | Tab / Enter / kéo |
| CCTV | ✓ | sai thứ tự | ✓ | ✓ | ↑↓ / kéo |
| Terminal | Khải/KHAI | sai tên | ✓ (+chữ K) | ✓ | Enter |
| Nối dây | 4 cặp | sai cặp | ✓ | ✓ | kéo / chọn+Enter |
| Cửa mock | hash đúng | hết 3 → KẾT 2 | — | — | keypad |
| 113 | — | — | — | — | → KẾT 3 |
| Reload giữa chừng | Tiếp tục | | | | localStorage |
| Màn chưa mở | thoại khóa | | | | `canEnterStage` |
