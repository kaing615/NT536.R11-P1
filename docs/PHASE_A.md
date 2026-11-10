# Giai đoạn A — Khung game + engine trang truyện tranh

## Cây thư mục

```text
web/
  package.json              # Vite 5.4.11 + TS + ESLint + Prettier
  vite.config.ts
  eslint.config.js
  index.html
  scripts/gen-placeholders.mjs
  public/assets/art/{pages,props,ui}/
  src/
    main.ts
    engine/                 # state machine, save, loader, inventory, …
    ui/                     # page, bubble, hud, settings, debug
    puzzles/index.ts        # stub B
    phone/index.ts          # stub C
    data/                   # scenes.json, dialogue.json, hints.json, scoring.json
    styles/
docs/PHASE_A.md
```

## Nghiệm thu

```bash
cd web
npm install
npm run gen:placeholders
npm run dev
# Mở http://127.0.0.1:5173/
# Vào game → Bắt đầu → Space hết thoại intro → Văn phòng
# Nhặt 3 mảnh giấy (hotspot); F5 → Tiếp tục
# Cài đặt → Giảm chuyển động
# Dev: http://127.0.0.1:5173/?debug=1
```

## Lỗi thường gặp

| Hiện tượng | Cách xử lý |
|---|---|
| Ảnh trống | `npm run gen:placeholders` (cần ffmpeg) |
| Không Tiếp tục | Phải chơi qua intro ít nhất một lần (save) |
| Debug không hiện | Chỉ `import.meta.env.DEV` + `?debug=1`; `npm run build:demo` loại panel |
