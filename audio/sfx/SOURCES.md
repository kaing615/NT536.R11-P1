# SFX — nguồn miễn phí hợp lệ

Đặt file tải về vào `audio/sfx/` với tên bên dưới. Giữ file `CREDIT.txt` trong cùng thư mục khi giấy phép yêu cầu ghi công (CC-BY).

| ID file gợi ý | Mô tả | Nguồn gợi ý | Giấy phép | Credit |
|---|---|---|---|---|
| `ambient_hvac.wav` | Điều hòa / ù máy lạnh hành lang | [Freesound](https://freesound.org) tìm "hvac hum" / "air conditioner" filter CC0 | **CC0** ưu tiên | Không bắt buộc nếu CC0 |
| `ambient_fluorescent.wav` | Đèn huỳnh quang rè nhẹ | Freesound "fluorescent hum" CC0 | **CC0** | — |
| `rain_window.wav` | Mưa ngoài kính | Freesound / [Pixabay Sound Effects](https://pixabay.com/sound-effects/) "rain window" | Pixabay License (miễn phí dùng thương mại, không bán lại file gốc) | Không bắt buộc; ghi nguồn tốt |
| `door_lock.wav` | Khóa cửa / chốt điện | Freesound "electronic door lock" CC0 | **CC0** | — |
| `alarm_siren.wav` | Còi báo động | Freesound "alarm siren" **CC0** (tránh mẫu có giọng bản quyền) | **CC0** | — |
| `footsteps_hall.wav` | Bước chân hành lang | Freesound "footsteps concrete hall" CC0 | **CC0** | — |
| `phone_ring.wav` | Điện thoại reo (hook ending1) | Freesound "analog phone ring" CC0 | **CC0** | — |
| `keypad_beep.wav` | Beep bàn phím | Freesound "ui beep" / tự sinh `ffmpeg -f lavfi -i sine=f=880:d=0.08` | CC0 / tự tạo | — |

## Quy ước giấy phép
- **CC0**: dùng tự do, không cần credit (vẫn nên lưu URL trong `CREDIT.txt`).
- **CC-BY**: được dùng nếu **ghi rõ tên tác giả + link** trong `audio/sfx/CREDIT.txt` và trong credit đồ án/website.
- **Không** dùng nhạc/SFX có “no commercial” hoặc mẫu từ trailer phim.

## CREDIT.txt mẫu
```
phone_ring.wav — <tác giả> — <URL freesound> — CC0
alarm_siren.wav — <tác giả> — <URL> — CC0
```
