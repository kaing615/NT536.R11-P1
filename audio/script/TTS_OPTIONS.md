# TTS nháp — so sánh nhanh

| | **Piper (mặc định)** | **edge-tts** |
|---|---|---|
| Mạng | Offline sau khi tải model | Cần Internet |
| Giọng VI | `vi_VN-diemdam-medium` (HF) | `vi-VN-HoaiMyNeural` / `NamMinhNeural` |
| Chất lượng | Đủ test dialplan | Tự nhiên hơn |
| Demo mất mạng | Ổn | Rủi ro |
| Lệnh | `python3 scripts/tts_draft.py` | `python3 scripts/tts_draft.py --engine edge` |

Model Piper lưu tại `audio/models/` (gitignore). Lần đầu script tự tải.
