# Video hướng dẫn chơi, không tiết lộ đáp án

Video quay các thao tác thật trên web bằng một phiên trình duyệt riêng. Không quay màn hình máy tính cá nhân, không nhập mật mã cửa, không giải hoàn chỉnh câu đố, không nghe các đoạn thoại chứa chữ số và không chiếu kết thúc.

Nội dung theo thứ tự: mục tiêu chơi; chọn độ khó và đọc thoại; theo dõi «Làm tiếp»; bật Quan sát; nhặt và xem vật phẩm; thử đặt rồi gỡ một mảnh giấy; xem Sổ tay; sử dụng bàn phím điện thoại khi số còn khóa; mở Cài đặt; tải lại và Tiếp tục tiến trình.

Phần ghép giấy chỉ đặt tạm một mảnh ở vị trí chưa đúng rồi gỡ ra để minh họa thao tác. Bản quay có kiểm tra trạng thái cuối: chưa giải câu đố nào, chưa nghe manh mối mật mã, sổ tay chưa có chữ số và chưa mở kết thúc nào.

Kịch bản lời đọc và chú thích: `docs/tutorial/vi.json`. Lời hướng dẫn dùng Vibi TTS, được tạo và lưu trước khi dựng video. Phụ đề dùng Arial, nằm ở khoảng trống bên dưới màn hình game để không che nút điều khiển.

Tạo lại tại thư mục gốc:

```sh
.venv\Scripts\python.exe scripts/tutorial_voice.py
```

Khi web đang chạy ở cổng 5173, vào `web` và chạy:

```sh
node scripts/record-tutorial.mjs
```

Quay video bằng Playwright cần runtime `ffmpeg` của Playwright. Nếu thiếu, chạy `node_modules\.bin\playwright.cmd install ffmpeg` trong `web`. Sau đó về thư mục gốc:

```sh
.venv\Scripts\python.exe scripts/render_tutorial.py
```

Kết quả: `outputs/tutorial/ORION_Huong_dan_choi.mp4` và `ORION_Huong_dan_choi.srt`. MP4 dùng H.264, AAC, độ phân giải 1920 × 1080, có fast start để phát khi chia sẻ qua web. `recording.json` lưu mốc từng phần và kết quả kiểm tra không tiết lộ đáp án. Các tệp MP3, ảnh và WebM bên cạnh là nguồn dựng, không cần gửi cho người xem.
