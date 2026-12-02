# ORION design world

## Direction
**Văn phòng ca đêm, minh họa 2D noir tiết chế** — navy, hổ phách đèn bàn, teal LCD. Cảnh dùng SVG với các mặt phẳng phối cảnh, nét có phân cấp, bóng đổ rõ và chi tiết gắn với câu chuyện. Không dùng hình giả ảnh chụp, khuôn mặt sinh bằng AI hoặc chất liệu nhiễu. Tọa độ đồ vật khớp hotspot; ưu tiên nhận ra điện thoại, giấy, tủ và cửa. Bộ cảnh hiện hành nằm ở `web/public/assets/art/noir`, tái tạo bằng `npm run gen:noir` trong thư mục `web`.

## Tokens
- Ink `#111e25` · Panel solid · Fog text · Amber `#dfb779` · Teal signal · Alarm coral · Paper `#e8ddc4`
- Typography: **Arial** for controls, dialogue and numeric data. The default **Hồ Sơ 0711** direction uses system Georgia for the title and Cambria (Times New Roman fallback) for notebook headings, with Arial body text; no external font requests. Cambria keeps compound Vietnamese accents intact where the installed Georgia does not. Separate labels with spacing or plain sentences, without bullet separators.
- Radius: 2–4px (khung panel) · Shadow offset cứng (`7px 9px 0`) · Materials: solid ink border, không glass/blur

## Surfaces
- Cảnh chơi không viền trang trí; ánh sáng và vật thể dẫn điểm nhìn. Điện thoại/câu đố giữ sheet nền đặc.
- Màn đầu là bìa hồ sơ giấy; có save thì Tiếp tục là hành động chính. Tạo ván mới phải xác nhận trước khi ghi đè.
- Hồ Sơ 0711 là giao diện mặc định: giấy kem `#eee3cf`, mực `#302b24`, dấu đỏ `#a1392c`. Giấy dành cho màn mở đầu và hồ sơ/sổ tay; điện thoại, câu đố và thanh công cụ giữ nền noir. Năm lựa chọn giao diện nằm trong Cài đặt, dùng chung bố cục và hình học cảnh, không thêm bộ chọn lên bìa hồ sơ.
- Dialogue: giấy kem + đuôi bong bóng
- HUD: thanh mực đặc, nhóm vật dụng và nhóm hỗ trợ riêng; chữ chức năng tối thiểu 14px ở tỉ lệ 1 và theo `--font-scale`. Chiều cao header/HUD được đo để không che cảnh.
- Hotspot: trong suốt trên art; chỉ hiện nét mực khi hover/focus

## Motion
Press translate+scale · Sheets rise · Panel reveal ease-out · `prefers-reduced-motion` → cắt animation

Mobile dọc dùng cuộn ngang native và nút nhìn trái/phải trên cùng một scroller; cửa bảo vệ luôn ở trái như lời hướng dẫn. Mưa ba lớp, mây và giọt kính bị giới hạn bởi mask cửa sổ. Tắt nhấp nháy phải chặn chớp cửa sổ, spark và pulse khẩn cấp; giảm chuyển động dừng mọi lớp hoạt ảnh.

## Ban
Purple gradients · Nested cards · Prop label boxes đè scene · Glass `backdrop-filter` overlays · `transition: all` · Emoji-as-icon
