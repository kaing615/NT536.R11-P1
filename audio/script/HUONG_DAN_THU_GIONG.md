# Hướng dẫn thu giọng thật — Tòa nhà đóng cửa

## Phòng thu tạm
- Tủ quần áo đầy quần áo, hoặc phòng nhỏ trải chăn/màn dày.
- Tắt điều hòa ồn; tắt quạt hướng vào micro.
- Điện thoại ở chế độ im lặng.

## Micro & khoảng cách
- Micro USB/condensers: 15–25 cm miệng → capsule, lệch 10–15° (tránh gió bật).
- Pop filter hoặc tất mỏng bịt micro nếu không có lọc gió.
- Một người một take; không đi lại trong lúc ghi.

## Định dạng thu
- 48 kHz, 24-bit WAV (mono hoặc stereo → về mono lúc biên tập).
- Đặt tên: `raw/<file>__takeNN__YYYYMMDD.wav`  
  Ví dụ: `guard_clue1__take03__20261110.wav`

## Checklist mỗi take
- [ ] Đo thử 3 giây (không clip; peak khoảng -12 đến -6 dBFS)
- [ ] Nói đúng lời trong `orion_lines.yaml`
- [ ] Giữ diễn xuất (giọng/tốc độ/khoảng lặng) theo mục `acting`
- [ ] Không ho, không đụng micro, không ghế kêu
- [ ] Nghe lại ngay; ghi note take tốt nhất

## Biên tập
1. Cắt đầu/đuôi; loại tiếng thở thừa (không cắt hết nếu nhân vật mệt).
2. EQ nhẹ: high-pass ~80 Hz; cắt hộp thoại 200–400 Hz nếu đục.
3. Nén nhẹ (ratio 2:1–3:1), makeup để thoại rõ.
4. Xuất bản chất lượng cao vào `audio/mixed/` (48 kHz), rồi chạy `convert_audio.sh`.

## Trộn ambient / SFX (Audacity hoặc ffmpeg)
- Audacity: import voice + SFX; hạ SFX -12 đến -18 dB; Envelope để duck khi có lời.
- ffmpeg sidechain (gợi ý):
```bash
ffmpeg -i voice.wav -i sfx.wav -filter_complex \
"[1:a]volume=0.25[sfx];[0:a]asplit=2[vc][sc];\
[sfx][sc]sidechaincompress=threshold=0.02:ratio=6:attack=50:release=300[ducked];\
[vc][ducked]amix=inputs=2:duration=first[out]" \
-map "[out]" mixed.wav
```

## Vai diễn gợi ý (3 người)
- Người A: ORION (intro, door_*, ending*, invalid)
- Người B: chú Khải + giọng máy kho
- Người C: Minh (friend_clue3, friend_refuse)
