# PROMPT HIGGSFIELD: "TÒA NHÀ ĐÓNG CỬA" (graphic novel)

Tài liệu này gom mọi thứ nên làm trên Higgsfield (gói Ultra): khóa phong cách, tạo nhân vật, ảnh các khung truyện, clip intro/kết thúc, vòng lặp tiêu đề. Prompt viết bằng tiếng Anh để dán thẳng vào công cụ tạo ảnh/video. Tên chức năng trên giao diện Higgsfield có thể khác theo phiên bản (character/ID, image-to-video, start frame/end frame, camera control...): hãy tìm mục tương đương.

---

## 0. Việc nào làm trên Higgsfield, việc nào KHÔNG

**Làm trên Higgsfield:**
- Khóa phong cách + chọn 1 model ảnh duy nhất
- 3 nhân vật (BẠN, CHÚ KHẢI, MINH) dạng character
- 29 ảnh khung/vật thể (mục 3)
- 4 clip intro, 3 clip kết thúc, 1 vòng lặp tiêu đề (mục 4)
- (Tùy chọn) 6 cảnh trailer (mục 5)

**KHÔNG làm trên Higgsfield (làm bằng code hoặc công cụ khác):**
- Chữ: thoại, tiếng động (BÍP!, RẦM!), mốc giờ trên CCTV, tên phòng, số trên phím → tất cả HTML/CSS đè lên ảnh. Vì vậy mọi prompt đều yêu cầu "no text".
- Câu đố nối dây, bàn phím cửa, kéo thả mảnh giấy, giao diện điện thoại (nút bấm, màn LCD) → code/SVG.
- Giọng nói, SFX, nhạc → pipeline âm thanh riêng (Giai đoạn 3 và D).
- Ghép clip intro, thêm âm thanh, phụ đề → phần dựng của nhóm (DaVinci/CapCut/Kdenlive).
- Hotspot (vùng bấm được) → công cụ căn hotspot ở Giai đoạn E.

---

## 1. Quy trình và thứ tự (để không đốt credit)

1. **Khóa phong cách (mục 2):** thử cùng 1 prompt trên 2-3 model ảnh, chọn model hợp nét graphic novel nhất rồi **dùng duy nhất model đó** cho toàn bộ ảnh. Trộn model sẽ làm hình lệch phong cách.
2. **Tạo 3 nhân vật (mục 2)** và lưu thành character/ảnh tham chiếu.
3. **Ảnh khung (mục 3):** làm theo thứ tự ưu tiên: `office_hub` → `door` → `phone_device` → các màn còn lại → 3 kết thúc → intro → tiêu đề. Làm 2 biến thể mỗi khung, chọn 1.
4. **Clip (mục 4):** chỉ làm sau khi ảnh khung đã chốt (clip dùng ảnh khung làm khung hình đầu). Thử 1 clip trước, ghi lại credit/clip rồi mới chạy hàng loạt.
5. **Ngân sách:** thử 1 ảnh và 1 clip, ghi số credit, rồi nhân: 29 ảnh × ~2 biến thể + 8 clip × ~2 lần thử. Gói Ultra cho phép nhiều lượt tạo song song, nên xếp hàng nhiều khung một lúc.

**Quy ước đặt tên file khi tải về:** `<id>_v<số>.png`, ví dụ `office_hub_v1.png`. Giữ bản gốc, không ghi đè.

---

## 2. Khóa phong cách và nhân vật

**Khối STYLE** (dán vào CUỐI mọi prompt ảnh; ký hiệu `{STYLE}`):

```text
graphic novel illustration, bold black ink outlines, flat cel shading, subtle halftone dot texture, limited palette of deep navy, near-black and teal with a single warm orange accent, dramatic noir lighting, high contrast, clean composition, empty space left for speech bubbles, no text, no lettering, no numbers, no logos, no watermark, 16:9
```

**Khối nhân vật** (ký hiệu `{BAN}`, `{KHAI}`, `{MINH}`; nếu có chức năng character thì gắn character, nếu không thì dán mô tả):

```text
{BAN}: young office worker, short dark hair, oversized gray hoodie over a white shirt, ID lanyard badge, tired but determined expression
{KHAI}: elderly security guard, gray mustache, worn navy uniform jacket, kind weary eyes
{MINH}: young man, messy black hair, round glasses, dark hoodie, headset around his neck
```

**Bước 2.1: thử phong cách** (chạy trên 2-3 model, so sánh rồi chốt 1 model):

```text
wide view of an open office from behind a desk, an old black desk phone, a keyboard, a coffee mug, a framed photo, a locked emergency exit door at the back wall, rainy windows with metal shutters, no people, {STYLE}
```

Tiêu chí chọn: nét viền đậm rõ, bảng màu đúng (xanh navy/teal + một màu cam), không tự thêm chữ, vùng trống ở giữa/dưới cho bong bóng thoại.

**Bước 2.2: character sheet** (làm 3 lần, mỗi nhân vật một prompt, rồi lưu thành character):

```text
character design sheet of {BAN}, full body front view, side view and back view, plus three face expressions (neutral, worried, determined), plain light gray background, consistent proportions, graphic novel illustration, bold black ink outlines, flat cel shading, no text, no logos
```

```text
character design sheet of {KHAI}, full body front view, side view and back view, plus three face expressions (neutral, worried, kind), plain light gray background, consistent proportions, graphic novel illustration, bold black ink outlines, flat cel shading, no text, no logos
```

```text
character design sheet of {MINH}, full body front view, side view and back view, plus three face expressions (neutral, panicked, relieved), plain light gray background, consistent proportions, graphic novel illustration, bold black ink outlines, flat cel shading, no text, no logos
```

Lưu ý: nhân vật là hư cấu, không giống người thật. Nếu dùng ảnh thật của bạn bè làm tham chiếu thì phải được họ đồng ý, và tốt nhất không dùng.

---

## 3. Ảnh khung (29 ảnh)

Mỗi prompt kết thúc bằng `{STYLE}`. Với khung có nhân vật, thêm `{BAN}`/`{KHAI}`/`{MINH}` hoặc gắn character. Cỡ ảnh 16:9, độ phân giải 2K (đủ cho 1920x1080). Chủ thể nên nằm trong khung giữa để cắt dọc 9:16 cho điện thoại không mất nội dung.

### Tiêu đề
```text
[title_01] dark open-plan office at night, an old black desk phone glowing faintly in the foreground, rain streaking down tall windows, a red emergency light at the far end, empty center-third of the frame for the game title, no people, {STYLE}
```

### Truyện mở màn (4 khung)
```text
[intro_01] extreme close-up of a laptop screen glowing in a dark office at late night, {BAN} face lit by the screen, tired eyes, no readable text on the screen, {STYLE}
```
```text
[intro_02] whole office floor plunged into darkness, only red emergency lights on, heavy metal security shutters slamming down over the tall windows, {BAN} standing up from the desk in alarm, wide shot, {STYLE}
```
```text
[intro_03] low-angle shot of a ceiling speaker grille with a small glowing blue status light, ominous mood, faint red glow on the ceiling, no people, {STYLE}
```
```text
[intro_04] {BAN} standing beside the desk looking at an old black desk phone whose small screen is glowing, red emergency light and cold rain light on the face, medium shot, {STYLE}
```

### Văn phòng (hub)
```text
[office_hub] wide view of an open office from behind a desk, an old black desk phone, a keyboard, a coffee mug, a framed photo on the desk, a locked steel emergency exit door at the back wall, a smaller side door on the left, rainy windows covered by metal shutters, clear separate objects so they can be clicked, no people, {STYLE}
```

### Phòng bảo vệ
```text
[security_room] cramped security booth, a wall of four CCTV monitors showing grainy static, a cassette recorder on the desk, a thermos of tea, a worn navy uniform jacket hanging on a chair, a small metal cabinet with numbered drawers on the right wall, no people, {STYLE}
```
Bốn khung CCTV (cùng góc máy, mốc giờ sẽ do HTML đè lên; tạo bằng cùng model, cùng ảnh tham chiếu để khung giống hệt nhau, chỉ khác nội dung):
```text
[cctv_01] fixed high-angle CCTV camera view looking down an empty office corridor on a dark floor, grainy monochrome with teal tint, a small metal cabinet on the right wall with all drawers closed, no people, identical framing in every frame, {STYLE}
```
```text
[cctv_02] fixed high-angle CCTV camera view looking down the same corridor, a silhouette of {KHAI} walking with a flashlight in the distance, same cabinet on the right wall with all drawers closed, grainy monochrome with teal tint, identical framing, {STYLE}
```
```text
[cctv_03] fixed high-angle CCTV camera view of the same corridor, {KHAI} standing at the small metal cabinet pulling open the third drawer, flashlight beam on it, grainy monochrome with teal tint, identical framing, {STYLE}
```
```text
[cctv_04] fixed high-angle CCTV camera view of the same corridor, empty now, the third drawer of the cabinet left slightly open, grainy monochrome with teal tint, identical framing, {STYLE}
```
```text
[cabinet_drawer] close-up of a small metal drawer cabinet with six numbered drawers (numbers not readable), the third drawer slightly ajar revealing the edge of a cassette tape, {STYLE}
```
Vật phẩm (sau khi tạo, xóa nền để làm PNG trong suốt; nếu tool không có xóa nền thì dùng công cụ ngoài):
```text
[cassette] a single old audio cassette tape with a blank handwritten-looking label, isolated, centered, on a plain flat light-gray background, no text, {STYLE}
```

### Kho lưu trữ
```text
[archive_room] narrow records archive aisle with tall steel shelves full of cardboard file boxes, a single green-glowing computer terminal on a desk at the end of the aisle, dust floating in a beam of light, no people, {STYLE}
```
```text
[terminal_closeup] close-up of an old green phosphor terminal screen with a blinking cursor and an empty login prompt, blurred archive shelves behind, no readable text, {STYLE}
```

### Phòng của Minh
```text
[minh_room] small cluttered room with several dark monitors, tangled cables hanging from a broken patch panel with four loose colored cables (red, blue, yellow, green), a desk phone, energy drink cans, a headset on the desk, no people, {STYLE}
```

### Cửa chính
```text
[door] heavy steel emergency exit door with a wall-mounted numeric keypad and three small indicator lamps glowing green, hazard stripes on the floor, cold light, no people, {STYLE}
```

### Điện thoại (UI) và danh bạ
```text
[phone_device] front view of an old-style black office desk phone, a small blank rectangular LCD display, a numeric keypad with BLANK keys (no numbers), handset cradle, plain dark background, centered, flat lighting, clean design to use as a UI element, {STYLE}
```
```text
[directory_page] one complete torn-edge sheet of paper that looks like an internal phone directory with blank ruled lines and tiny scribbles but NO readable text, on a plain gray background, {STYLE}
```
Mẹo cho `directory_page`: AI không tạo được 3 mảnh ghép khớp nhau chính xác. Hãy tạo **một tờ nguyên**, rồi tự cắt thành 3 mảnh theo đường xé bằng Photoshop/Figma/GIMP (hoặc script), sau đó game ghép lại. Chữ danh bạ do HTML đè lên.

### Kết thúc 1: Thoát
```text
[end_win_01] heavy steel door swinging open onto a bright white corridor, cold fog drifting in, {BAN} silhouette stepping toward the light, {STYLE}
```
```text
[end_win_02] {BAN} walking out into the white corridor, relieved expression, wide shot, {STYLE}
```
```text
[end_win_03] over {BAN}'s shoulder, the black desk phone in the dark office behind begins to ring, its small screen glowing, rain on the windows, ominous hook, {STYLE}
```

### Kết thúc 2: Báo động
```text
[end_alarm_01] corridor flooded with flashing red alarm light, {BAN} at the keypad with a panicked expression, shutters descending, {STYLE}
```
```text
[end_alarm_02] a long silhouette of a security guard at the far end of a red-lit corridor, menacing, {STYLE}
```
```text
[end_alarm_03] {BAN} sitting on the floor against the steel door, head down, red light sweeping across, defeated, {STYLE}
```

### Kết thúc 3: Cảnh sát
```text
[end_police_01] seen through a glass door, two flashlight beams cutting through darkness, red and blue reflections on the glass, silhouettes of two officers, {STYLE}
```
```text
[end_police_02] {BAN} with raised hands holding a desk phone receiver, bright flashlights from the front, startled, {STYLE}
```
```text
[end_police_03] close-up of handcuffs lying on a desk beside the black desk phone, red and blue light on the surface, {STYLE}
```

### Bảng đặt tên file (để khớp scenes.json)
`title_01`, `intro_01..04`, `office_hub`, `security_room`, `cctv_01..04`, `cabinet_drawer`, `cassette`, `archive_room`, `terminal_closeup`, `minh_room`, `door`, `phone_device`, `directory_page`, `end_win_01..03`, `end_alarm_01..03`, `end_police_01..03`. Tổng: 29 ảnh.

---

## 4. Clip (image-to-video)

**Nguyên tắc chung:** dùng ảnh khung đã chốt làm khung hình đầu (start frame). Chuyển động **chỉ nhẹ và chủ yếu là camera**, để nét vẽ không biến dạng. Tỉ lệ 16:9, 4-5 giây/clip. Tắt/không dùng âm thanh của clip (âm thanh làm riêng). **Dùng cùng một model video cho cả 4 clip intro** để đồng nhất. Mọi hiệu ứng ánh sáng nhấp nháy phải chậm (không quá 2 lần/giây).

Hậu tố dùng chung (`{VSTYLE}`):
```text
keep the graphic novel illustration style exactly, flat cel shading and bold ink outlines stay stable, no morphing, no warping of faces, no text, no flashing, slow smooth motion
```

### Intro (4 clip, ghép thành 15-20 giây)
```text
[v_intro_01] start frame: intro_01. Slow gentle push-in toward the laptop screen, the screen glow pulses softly, tiny dust particles drift in the air, {VSTYLE}
```
```text
[v_intro_02] start frame: intro_02. The red emergency light fades in, heavy metal shutters slide down smoothly over the windows, one slight camera shake at the end, {VSTYLE}
```
```text
[v_intro_03] start frame: intro_03. Slow tilt up toward the ceiling speaker, the small blue status light pulses slowly about once per second, a faint red glow shifts across the ceiling, {VSTYLE}
```
```text
[v_intro_04] start frame: intro_04. Slow push-in toward the glowing desk phone, rain streaks down the window, the red light shifts slightly, the character stays almost still apart from gentle breathing, {VSTYLE}
```

### Vòng lặp tiêu đề (5 giây, lặp liền mạch)
```text
[v_title_loop] start frame: title_01. Locked camera, very subtle motion only: rain streaks run down the windows, the phone screen glows gently, dust drifts slowly, seamless loop, {VSTYLE}
```
Nếu công cụ cho đặt khung cuối = khung đầu thì làm vậy để lặp liền mạch; nếu không, nối đuôi-đầu bằng cross-fade 0,5 giây trong phần mềm dựng.

### Kết thúc (3 clip, tùy chọn, 4 giây)
```text
[v_end_win] start frame: end_win_01. The steel door swings open slowly, cold fog rolls in, the silhouette steps forward into the white light, {VSTYLE}
```
```text
[v_end_alarm] start frame: end_alarm_01. A slow sweep of red alarm light across the corridor (not strobing), shutters descend steadily, the character's shadow stretches, {VSTYLE}
```
```text
[v_end_police] start frame: end_police_01. Two flashlight beams slowly sweep across the glass door and approach, red and blue reflections shift gently (no strobing), {VSTYLE}
```

### Hook kết thúc 1 (tùy chọn)
```text
[v_end_win_hook] start frame: end_win_03. Locked camera, the desk phone's small screen pulses slowly about once per second as if it is ringing, rain on the windows, {VSTYLE}
```

### Quy trình dựng intro (ngoài Higgsfield)
1. Ghép 4 clip theo thứ tự `v_intro_01..04`, cắt gọn mỗi clip còn 3-4 giây.
2. Thêm giọng ORION (từ pipeline âm thanh), ambient (mưa, điều hòa), SFX (RẦM! khi cửa cuốn hạ), nhạc nền thấp.
3. Phụ đề và bong bóng thoại: tùy chọn đặt trong video hoặc để game hiện bằng HTML (khuyên để game hiện để dễ sửa).
4. Xuất mp4 H.264 + webm, tối đa khoảng 8 MB, kèm ảnh poster (lấy từ `intro_01`).

---

## 5. (Tùy chọn) Trailer 6 cảnh

Nếu muốn trailer giữ phong cách truyện tranh thay vì quay thật, tạo 6 ảnh rồi biến thành clip 3-4 giây bằng `{VSTYLE}`:

```text
[tr_01] wide shot of Orion Tower at night from the street, rain, one lit window on the seventh floor, {STYLE}
```
```text
[tr_02] {BAN} running down a dark corridor toward a steel door, red emergency light pulsing slowly, low angle, {STYLE}
```
```text
[tr_03] extreme close-up of a finger pressing a key on an old black desk phone, shallow depth of field, {STYLE}
```
```text
[tr_04] CCTV monitors with grainy static reflecting in a dark room, a cassette tape on the desk, {STYLE}
```
```text
[tr_05] a numeric keypad with three green lamps turning amber then red one by one, {STYLE}
```
```text
[tr_06] the steel door slightly open with white light spilling through, {BAN} silhouette in front, {STYLE}
```
Kết trailer bằng chữ "Bạn sẽ gọi số nào?" và địa chỉ website (chữ do phần mềm dựng thêm).

---

## 6. Kiểm tra chất lượng (trước khi đưa vào game)

- [ ] Cùng một model cho toàn bộ ảnh; nét viền, bảng màu đồng nhất.
- [ ] Nhân vật nhất quán giữa các khung (tóc, áo, kính, ria).
- [ ] Không có chữ/số/logo lạ lọt vào ảnh (nếu có: inpaint hoặc tạo lại).
- [ ] Bàn tay, mặt, đồ vật không bị biến dạng.
- [ ] Vùng trống cho bong bóng thoại ở các khung có thoại.
- [ ] Chủ thể nằm trong khung giữa để cắt dọc 9:16.
- [ ] Clip: không nhấp nháy mạnh, không biến hình, không giật cục; độ sáng không đổi đột ngột.
- [ ] Màu giữa các ảnh/clip khớp nhau (nếu lệch, chỉnh cùng một LUT trong phần mềm dựng).
- [ ] Đã ghi credit công cụ AI trong game, README và báo cáo; đã hỏi giảng viên về việc dùng nội dung AI.
- [ ] Không có người thật hoặc thương hiệu thật.

Sau khi chốt, dùng script tối ưu ở Giai đoạn E của file `prompt_game_storyboard_giai_do.md` để chuyển PNG sang avif/webp và tạo bản mobile.

---

## 7. (Tùy chọn) Điều khiển hàng loạt qua Cursor + Higgsfield MCP

Nếu đã kết nối MCP, dán đoạn này vào Cursor (kèm file rule `.cursor/rules/art-pipeline.mdc`):

```text
Đọc file docs/prompt_higgsfield_toa_nha_dong_cua.md. Hôm nay chỉ làm các khung: [DANH SÁCH ID, ví dụ office_hub, door, phone_device].
Với mỗi khung: ghép prompt với khối STYLE (và khối nhân vật nếu prompt có {BAN}/{KHAI}/{MINH}), gọi generate_image đúng 2 biến thể bằng model đã chốt: [TÊN MODEL].
Lưu về public/assets/art/raw/<id>_v1.png và <id>_v2.png, rồi báo lại: tên file, prompt đã dùng, số credit còn lại nếu tool cho biết.
KHÔNG gọi generate_video. KHÔNG tạo thêm khung ngoài danh sách. Dừng lại chờ tôi chọn biến thể.
```
