# Giọng đọc Vibi TTS

Bộ giọng hiện tại dùng Vibi, model `eleven_v4_turbo`, ngôn ngữ `vi`. Giọng được tạo trước khi đóng gói; người chơi không gọi API và không cần khóa hay credit.

| Nhân vật | Giọng Việt | Cách đọc |
|---|---|---|
| ORION | Vita | Nữ, rõ, đều, trung tính |
| Khải | Quyet Nguyen | Nam trầm, chậm vừa |
| Lưu trữ | Mai Anh | Nữ, đọc bản trích xuất |
| Minh | Huy | Nam tự nhiên, lời chứng đã ghi âm |

Tạo `.env.local` tại gốc repository (được Git bỏ qua):

```dotenv
VIBI_API_KEY=your-key
VIBI_MODEL=eleven_v4_turbo
```

Có thể ghi đè ID giọng bằng `VIBI_VOICE_ORION`, `VIBI_VOICE_CHU_KHAI`, `VIBI_VOICE_MAY_KHO`, `VIBI_VOICE_MINH`. Không đặt khóa vào biến `VITE_*` hoặc thư mục `web/public`.

Trong thư mục gốc, dùng Python có PyYAML và FFmpeg/FFprobe trong PATH:

```sh
python scripts/tts_draft.py --engine vibi --dry-run
python scripts/tts_draft.py --engine vibi --publish
```

Windows có virtualenv của dự án: `.venv\Scripts\python.exe scripts/tts_draft.py --engine vibi --publish`.

Lệnh kiểm tra model hỗ trợ tiếng Việt và ước tính credit trước khi tạo. Các yêu cầu được ghi nhận theo nội dung, giọng và model trong `audio/raw/vibi-cache/` (không commit), để chạy lại không tạo trùng task. Không tự gửi lại POST khi timeout; kiểm tra lịch sử task rồi chạy lại để tiếp tục.

Sau khi toàn bộ bộ giọng được tạo và kiểm tra thời lượng thành công, lệnh xuất WAV mono PCM 16-bit 48 kHz vào `web/public/assets/audio/`, cùng bản 8 kHz cho `audio/asterisk/` và hai thư mục âm thanh Asterisk trong repo. Container Asterisk đang chạy cần được triển khai lại âm thanh bằng quy trình backend hiện có; web dùng ngay file mới.

`web/src/data/phone-dialogue.json` là bản chép đúng lời đã đọc. `voice-manifest.json` ghi model, task, giọng, thời lượng và SHA-256; frontend dùng hash để tránh phát cache giọng cũ. Manifest không chứa khóa API.

Chỉ 14 clip điện thoại/hệ thống được lồng tiếng; các bong bóng suy nghĩ và lời dẫn vẫn dùng văn bản. Các hiệu ứng chuông, phím, mưa không thuộc TTS.

Bộ sinh cũ còn dùng được khi yêu cầu rõ `--engine edge` hoặc `--engine piper`; chúng không thay thế âm thầm giọng Vibi nếu API gặp lỗi.
