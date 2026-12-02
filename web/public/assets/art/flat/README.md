# Minh họa 2D của ORION

Các cảnh SVG được sinh bởi `web/scripts/generate-flat-art.mjs`. Đây là hình vector chỉnh sửa được trong mã nguồn, không dùng ảnh chụp hoặc raster sinh bằng mô hình ảnh. Tranh dùng gradient SVG để tạo ánh sáng và chất liệu (gỗ, kim loại, giấy) thay cho các mảng màu phẳng.

Gồm 13 cảnh ngang, một cảnh tiêu đề dọc (`title_m.svg`) và bốn biểu tượng vật phẩm trong `props/`. Tọa độ đồ vật bám theo hotspot trong `web/src/data/scenes.json`. Thay đổi vị trí đồ vật cần kiểm tra lại vùng bấm ở cả máy tính và điện thoại.

Để tạo lại, chạy `node scripts/generate-flat-art.mjs` trong thư mục `web`. Script cũng cập nhật đường dẫn cảnh và biểu tượng trong `scenes.json` và `items.ts`. Các ảnh WebP cũ được giữ trong repository để tham khảo nhưng không dùng làm nền các cảnh đang chơi.

Hình không chứa lời giải mật mã hoặc đáp án nối dây. Chữ trong hình (biển cửa, nhãn bàn) dùng Arial vì SVG tải qua `<img>` không đọc được font tự host của trang.
