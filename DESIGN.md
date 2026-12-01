# ORION design world

## Direction
**Emergency night office, simple 2D illustration** — navy, hổ phách đèn khẩn cấp, teal LCD. Cảnh dùng SVG hình khối phẳng và đường nét rõ, không dùng hình giả ảnh chụp, khuôn mặt sinh bằng AI hoặc chất liệu nhiễu. Tọa độ đồ vật trong SVG khớp hotspot; ưu tiên nhận ra điện thoại, giấy, tủ và cửa.

## Tokens
- Ink `#070b12` · Panel solid · Fog text · Amber accent · Teal signal · Alarm coral · Paper `#efe6d8`
- Typography: **Arial** throughout headings, UI, dialogue and numeric data. Do not load external fonts or use serif/monospace display faces. Separate labels with spacing or plain sentences, without bullet separators.
- Radius: 2–4px (khung panel) · Shadow offset cứng (`7px 9px 0`) · Materials: solid ink border, không glass/blur

## Surfaces
- Page stage + puzzle/phone sheets: viền `#05070b`, shadow offset, double-line amber nhạt
- Dialogue: giấy kem + đuôi bong bóng
- HUD: thanh mực đặc, nút vuông — không pill glass
- Hotspot: trong suốt trên art; chỉ hiện nét mực khi hover/focus

## Motion
Press translate+scale · Sheets rise · Panel reveal ease-out · `prefers-reduced-motion` → cắt animation

## Ban
Purple gradients · Nested cards · Prop label boxes đè scene · Glass `backdrop-filter` overlays · `transition: all` · Emoji-as-icon
