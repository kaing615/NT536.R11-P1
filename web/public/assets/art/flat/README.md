# Minh họa 2D của ORION

Các cảnh SVG được dựng bằng hình khối và đường nét trong `web/scripts/generate-flat-art.mjs`. Đây là các hình vector có thể chỉnh sửa trong mã nguồn, không dùng ảnh chụp hoặc hình raster sinh bằng mô hình ảnh.

Gồm 13 cảnh ngang, một cảnh tiêu đề dọc và bốn biểu tượng vật phẩm. Tọa độ đồ vật bám theo hotspot trong `web/src/data/scenes.json`. Thay đổi vị trí đồ vật cần kiểm tra lại vùng bấm ở cả máy tính và điện thoại.

Để tạo lại, chạy `node scripts/generate-flat-art.mjs` trong thư mục `web`. Script cũng cập nhật đường dẫn cảnh và biểu tượng. Các ảnh WebP cũ được giữ trong repository để tham khảo nhưng không dùng làm nền các cảnh đang chơi.

Hình không chứa lời giải mật mã hoặc đáp án nối dây. Văn bản trong hình dùng Arial.
