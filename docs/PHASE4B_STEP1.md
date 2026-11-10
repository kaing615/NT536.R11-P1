# Giai đoạn 4B — Bước 1: UserEvent + AMI

## Cây file (bước này)

```text
asterisk/conf/extensions.conf          # + UserEvent EscapeEvent (không lộ mã)
asterisk/conf/manager.conf.template    # AMI bind nội bộ, user bridge
asterisk/conf/manager.conf             # placeholder (enabled=no) — runtime do entrypoint render
docker/asterisk-entrypoint.sh          # render manager.conf từ AMI_* trong .env
.env.example                           # AMI_SECRET / AMI_BIND / AMI_PERMIT
scripts/ami-watch-userevent.sh         # Login AMI + in UserEvent
docs/PHASE4B_STEP1.md                  # tài liệu bước 1
```

## Chọn bindaddr / permit theo môi trường

| Môi trường | `AMI_BIND` | `AMI_PERMIT` | Publish port 5038? |
|---|---|---|---|
| Docker Compose (khuyến nghị): bridge cùng `orion-net` | `0.0.0.0` | subnet Docker, VD `172.16.0.0/255.240.0.0` | **Không** (chỉ mạng nội bộ container) |
| Bridge chạy *trong* container Asterisk (`network_mode: service:asterisk`) | `127.0.0.1` | chỉ `127.0.0.1` | Không |
| Dev trên host muốn `nc 127.0.0.1 5038` | `0.0.0.0` + compose `ports: ["127.0.0.1:5038:5038"]` tạm | IP docker-proxy / `172.16.0.0/12` | Chỉ `127.0.0.1:5038` — **không** `0.0.0.0:5038` |

WSL2/Windows: giữ AMI trong Docker network; softphone vẫn WSS `:8089`. Không mở AMI ra LAN demo.

## UserEvent (không lộ đáp án)

Header cho phép: `Player`, `Type`, `Ext`, `Clip`, `Variant`, `TriesLeft`, `Result`.  
**Không** gửi mã nhập, từng chữ số đúng/sai, hay `ESCAPE_CODE`. `escape.log` vẫn chỉ log loại sự kiện (như Giai đoạn 2).

## Bảng test case + UserEvent mong đợi

| TC | Hành động | AstDB / kết quả cũ | UserEvent mong đợi (thứ tự) |
|---|---|---|---|
| TC1 | `sv01` gọi 103 trước 101 | heard101=0, friend_refuse | `SCENE_ENTER Ext=103 Variant=locked` → `CLIP_START Clip=friend_refuse` |
| TC2 | `sv01` gọi 101 rồi 103 | heard101=1, heard103=1 | 101: `SCENE_ENTER 101`→`CLIP_START guard_clue1`; 103: `SCENE_ENTER 103 Variant=open`→`CLIP_START friend_clue3` |
| TC3 | `sv02` song song | AstDB tách CALLERID | Player=`sv02` trên sự kiện của sv02 |
| TC4 | sai cửa 3 lần | tries=3, END_ALARM | mỗi lần: `DOOR_WRONG TriesLeft=n`; hết lượt: `CLIP_START ending2_alarm`→`END Result=ALARM` |
| TC5 | đúng 739 | END_WIN | `CLIP_START ending1_escape`→`END Result=WIN` (trước Playback) |
| TC6 | gọi 113 | END_POLICE | `SCENE_ENTER 113`→`CLIP_START ending3_police`→`END Result=POLICE` |
| TC7 | số lạ | INVALID | `SCENE_ENTER Ext=invalid` |
| TC0 | gọi 0 | RESET + intro | `SCENE_ENTER Ext=0`→`CLIP_START Clip=intro` |
| TC100 | gọi 100 | prompt | `SCENE_ENTER Ext=100` trước `Read()` |

## Lệnh kiểm tra

```bash
# 1) Đặt secret (không commit)
grep -q '^AMI_SECRET=' .env 2>/dev/null || echo 'AMI_SECRET='"$(openssl rand -hex 24)" >> .env
# thêm AMI_BIND / AMI_PERMIT nếu thiếu (xem .env.example)

# 2) Recreate để entrypoint render manager.conf
docker compose up -d --force-recreate asterisk

# 3) Manager user
docker compose exec -T asterisk asterisk -rx "manager show users"
# Kỳ vọng: user bridge, read: user

# 4) Dialplan có UserEvent
docker compose exec -T asterisk asterisk -rx "dialplan show escape" | grep -i UserEvent | head

# 5) Nghe UserEvent (terminal A) — tạm publish localhost nếu cần:
#    (chỉ khi test tay; nhớ gỡ sau)
# ports: - "127.0.0.1:5038:5038"
./scripts/ami-watch-userevent.sh

# 6) Gọi thử (terminal B)
docker compose exec -T asterisk asterisk -rx \
  'channel originate Local/sv01-101@test application Wait 25'

# Kỳ vọng trong (5): khối Event: UserEvent / UserEvent: EscapeEvent /
#   Player: sv01 / Type: SCENE_ENTER / Ext: 101 rồi CLIP_START / Clip: guard_clue1

# 7) Hồi quy Giai đoạn 2
./scripts/dialplan-test.sh
```

## Lỗi thường gặp

| Triệu chứng | Nguyên nhân | Cách xử lý |
|---|---|---|
| `manager show users` trống / enabled=no | Chưa recreate sau template; AMI_SECRET trống | `docker compose up -d --force-recreate`; kiểm tra log entrypoint |
| `Permission denied` khi Login AMI | Sai secret hoặc IP không trong permit | So `.env` AMI_SECRET; kiểm tra IP bridge (`docker compose exec bridge hostname -i`) |
| Không thấy UserEvent | `Events:` không gồm user; hoặc filter sai | Login với `Events: user` (script đã đặt); `core set verbose 3` |
| Softphone vẫn chơi bình thường | Đúng — UserEvent chỉ thêm, không đổi AstDB | — |

## Chưa chắc (xác minh)

- Cú pháp `UserEvent(Name,Key: Val,...)` trên Asterisk 20: xác minh bằng `ami-watch-userevent.sh` + originate ở trên. Nếu header không tách, thử `UserEvent(EscapeEvent,Player=${cid}|Type=SCENE_ENTER|Ext=0)` và điều chỉnh bridge parser (bước 2).
- `write =` (rỗng) trên mọi bản AMI: xác nhận bằng `manager show user bridge` — quyền write phải trống.
