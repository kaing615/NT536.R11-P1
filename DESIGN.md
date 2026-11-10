# ORION design world

## Direction
**Emergency night office** — mực navy sâu, hổ phách đèn khẩn cấp, teal LCD. Composition graphic-novel: art vẽ sẵn là nguồn sự thật; UI chỉ khung mực, không đè prop giả.

## Tokens
- Ink `#070b12` · Panel solid · Fog text · Amber accent · Teal signal · Alarm coral · Paper `#efe6d8`
- Display: **Fraunces** · UI: **Be Vietnam Pro** · Data: **IBM Plex Mono**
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
