# TTS — so sánh nhanh

| | **edge-tts (mặc định)** | **Piper (offline dự phòng)** |
|---|---|---|
| Mạng | Cần Internet khi gen | Offline sau khi tải model |
| Giọng VI | HoaiMy (nữ/ORION/máy), NamMinh (Khải/Minh) | `vi_VN-diemdam-medium` |
| Cảm xúc | `rate` / `pitch` theo `voice_hint` | `length-scale` |
| Demo mất mạng | Gen trước, giữ `audio/asterisk/` | Gen lại được offline |
| Lệnh | `python3 scripts/tts_draft.py` | `python3 scripts/tts_draft.py --engine piper` |

Model Piper: `audio/models/` (gitignore).
