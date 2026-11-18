# Art pipeline — Tòa nhà đóng cửa (Orion Escape)

Setup chọn cho sản phẩm: **graphic novel still-frame game** gắn Asterisk/điện thoại, không phải trailer Genjutsu.

## Quyết định

| Chọn | Lý do |
|------|--------|
| Ảnh khung trước, clip sau | Game cần hotspot / UI đè HTML lên still |
| Một model ảnh duy nhất sau style lock | Tránh lệch nét giữa phòng |
| Image-to-video nhẹ (camera only) | Intro/ending; giữ nét ink ổn định |
| **Không dùng Genjutsu** | Cần video motion + plate nhân vật; không khớp workflow 29 khung truyện |
| Chữ / số / SFX text bằng HTML | Prompt luôn `no text` |

Nguồn prompt đầy đủ: [`prompt_higgsfield_toa_nha_dong_cua.md`](./prompt_higgsfield_toa_nha_dong_cua.md)  
Manifest máy đọc được: [`../public/assets/art/scenes.json`](../public/assets/art/scenes.json)

## Higgsfield (đã tạo)

- Project: `Toa nha dong cua — Orion Escape`
- Workspace: Ultra private (đang chọn)
- Folders: `01-style-lock` → `02-characters` → `03-frames` → `04-clips`
- ID nằm trong `scenes.json` → `higgsfield`

## Thư mục local

```text
public/assets/art/
  scenes.json          # registry 29 frames + clips
  raw/                 # <id>_v1.png, <id>_v2.png từ Higgsfield
  selected/            # bản đã chọn (copy/rename từ raw)
  optimized/           # webp/avif + bản mobile (Giai đoạn E)
  characters/          # character sheets BAN / KHAI / MINH
  clips/               # mp4/webm intro + endings
  trailer/             # tùy chọn
```

## Thứ tự khi có credit / unlimited

1. Style lock: cùng 1 prompt office trên 2–3 model → chốt 1 → ghi `locked_model` vào `scenes.json` + `.cursor/rules/art-pipeline.mdc`
2. 3 character sheets → `characters/`
3. Priority frames × 2 variants: `office_hub` → `door` → `phone_device` → còn lại
4. Người chọn variant → copy vào `selected/<id>.png`
5. Image-to-video từ still đã chốt (không Genjutsu)
6. Overlay chữ / hotspot / keypad bằng code

## Prompt Cursor (MCP) khi đã mở generate

```text
Đọc docs/prompt_higgsfield_toa_nha_dong_cua.md và public/assets/art/scenes.json.
Hôm nay chỉ làm các khung: office_hub, door, phone_device.
Dùng folder_id frames trong scenes.json.higgsfield.folders.frames.
2 biến thể / khung, model đã chốt. Lưu public/assets/art/raw/<id>_vN.png.
KHÔNG generate_video. KHÔNG Genjutsu. Dừng chờ chọn biến thể.
```

## Blocker hiện tại

Workspace Ultra **0 credit**; banner MCP Free Trial **Claimed** nhưng API báo unlimited chưa spendable. MCP đã kết nối; chỉ generate bị chặn billing. Khi credit/unlimited Active → nhắn “thử lại”.
