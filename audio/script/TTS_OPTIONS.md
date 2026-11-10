# TTS — so sánh nhanh

| | **edge-tts (mặc định, 4 giọng)** | **Piper (offline dự phòng)** |
|---|---|---|
| Mạng | Cần Internet khi gen | Offline sau khi tải model |
| Giọng | 4 Neural theo nhân vật (bảng dưới) | `vi_VN-diemdam-medium` |
| Cảm xúc | `rate` / `pitch` + FX theo speaker | `length-scale` |
| Demo mất mạng | Gen trước, giữ `audio/asterisk/` | Gen lại được offline |
| Lệnh | `python3 scripts/tts_draft.py` | `python3 scripts/tts_draft.py --engine piper` |

## 4 giọng nhân vật (edge-tts)

| Nhân vật | Voice Neural | Vai |
|---|---|---|
| **ORION** | `vi-VN-HoaiMyNeural` | Hệ thống an ninh (nữ, lạnh) |
| **Chu_Khai** | `vi-VN-NamMinhNeural` | Bảo vệ (nam, mệt) |
| **May_kho** | `en-US-EmmaMultilingualNeural` | Máy kho (robotic + FX bandpass) |
| **Minh** | `en-US-BrianMultilingualNeural` | Bạn hacker (nam, gấp) |

Ghi chú: Microsoft Edge chỉ có **2** Neural `vi-VN`. Máy kho và Minh dùng Multilingual Neural + FX ffmpeg để đủ **4** timbre tách biệt; manh mối số vẫn đọc tiếng Việt.

Model Piper: `audio/models/` (gitignore).
