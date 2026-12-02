# ORION design world

## Direction
**Văn phòng ca đêm, minh họa 2D noir tiết chế** — navy, hổ phách đèn bàn, teal LCD. Cảnh dùng SVG với các mặt phẳng phối cảnh, nét có phân cấp, bóng đổ rõ và chi tiết gắn với câu chuyện. Không dùng hình giả ảnh chụp, khuôn mặt sinh bằng AI hoặc chất liệu nhiễu. Tọa độ đồ vật khớp hotspot; ưu tiên nhận ra điện thoại, giấy, tủ và cửa. Bộ cảnh hiện hành nằm ở `web/public/assets/art/noir`, tái tạo bằng `npm run gen:noir` trong thư mục `web`.

## Tokens
- Ink `#111e25` · Panel solid · Fog text · Amber `#dfb779` · Teal signal · Alarm coral · Paper `#e8ddc4`
- Typography: **Arial** throughout headings, UI, dialogue and numeric data. Do not load external fonts or use serif/monospace display faces. Separate labels with spacing or plain sentences, without bullet separators.
- Radius: 2–4px (khung panel) · Shadow offset cứng (`7px 9px 0`) · Materials: solid ink border, không glass/blur

## Surfaces
- Cảnh chơi không viền trang trí; ánh sáng và vật thể dẫn điểm nhìn. Điện thoại/câu đố giữ sheet nền đặc.
- Màn đầu là bìa hồ sơ giấy; có save thì Tiếp tục là hành động chính. Tạo ván mới phải xác nhận trước khi ghi đè.
- Dialogue: giấy kem + đuôi bong bóng
- HUD: thanh mực đặc, nhóm vật dụng và nhóm hỗ trợ riêng; chữ chức năng tối thiểu 14px ở tỉ lệ 1 và theo `--font-scale`. Chiều cao header/HUD được đo để không che cảnh.
- Hotspot: trong suốt trên art; chỉ hiện nét mực khi hover/focus

## Motion
Press translate+scale · Sheets rise · Panel reveal ease-out · `prefers-reduced-motion` → cắt animation

## Ban
Purple gradients · Nested cards · Prop label boxes đè scene · Glass `backdrop-filter` overlays · `transition: all` · Emoji-as-icon
