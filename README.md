# ORION — Tòa nhà đóng cửa

Một game truyện tranh tương tác bằng tiếng Việt cho Project 1 — Sản xuất Đa phương tiện.
Bạn được hẹn tới lấy bản gốc của một báo cáo tai nạn. 22:47, tầng 7 bị khóa từ tài khoản quản trị. Dựng lại camera, đối chiếu hồ sơ và khôi phục bản ghi của Minh để tìm lối ra — và người đã sửa kết luận. Cốt truyện trinh thám thực tế, ba kết thúc theo kết quả điều tra; [ghi chú cốt truyện](docs/STORY.md) có tiết lộ nội dung.

14 đoạn thoại điện thoại/hệ thống dùng giọng Việt Vibi TTS, tạo sẵn để chơi không cần API. Cách tạo lại bộ giọng: [TTS_OPTIONS.md](audio/script/TTS_OPTIONS.md).

## Chơi thử

Cần Node.js 20+ và npm. Trong thư mục `web`:

```sh
npm ci
npm run dev -- --host 127.0.0.1
```

Mở http://127.0.0.1:5173. Khi chưa có tổng đài, game tự chuyển sang âm thanh ngoại tuyến. Không cần micro để chơi ngoại tuyến.

- **Dễ:** không giới hạn thời gian; phù hợp xem toàn bộ câu chuyện.
- **Thường:** 25 phút; nhập sai hoặc dùng gợi ý tốn thời gian.
- **Khó:** 15 phút, ít gợi ý hơn, không bỏ qua câu đố.
- **Quan sát:** đánh dấu các điểm tương tác thông thường. Hồ sơ ẩn vẫn cần tự khám phá.
- **Hồ sơ / Sổ tay:** ghi mã, xem chứng cứ đã tìm và nối các suy luận về «M.».
- Chạm **Tiếp tục** để đọc thoại; bàn phím hỗ trợ Tab, Enter, Space và Escape.
- Điện thoại dọc: vuốt ngang để nhìn quanh phòng. Tọa độ tương tác giữ đúng với tranh.

## Bản trình diễn

```sh
npm run build:demo
npm run preview -- --host 127.0.0.1
```

Mở http://127.0.0.1:4173. `web/dist` là sản phẩm tĩnh, có đủ tranh và âm thanh; giao diện dùng font tự host (`@fontsource`, đã đóng gói trong `web/dist`), không tải font từ CDN. Không có service worker: «ngoại tuyến» ở đây là chơi không cần tổng đài, không phải cam kết tải lần đầu khi mất Internet.

Để cố định bản demo không dùng SIP, đặt `VITE_FORCE_OFFLINE=1` trước khi build. PowerShell: `$env:VITE_FORCE_OFFLINE='1'`. Hướng dẫn tổng đài ở [docs/PHASE_C.md](docs/PHASE_C.md); cấu hình web hiện tại ở [docs/WEB.md](docs/WEB.md).

## Kiểm tra

Trong `web`: `npm run lint`, `npm run build:demo`, `npm run test:phase-b`, `npm run test:phase-c`, `npm run test:phase-d`.

Khi dev server đang chạy, dùng Chrome đã cài hoặc đặt `CHROME_PATH`:

```sh
npm run test:playthrough-b
npm run test:playthrough-d
npm run test:experience
npm run test:hotspot-labels
npm run test:text-layout
npm run test:bridge-contract
```

Test bridge cần chạy `npm ci` trong `services/event-bridge` trước. Screenshot được ghi vào `web/artifacts` (không commit). Hai bộ playthrough dùng debug để thiết lập một số trạng thái, sau đó thao tác UI; chúng không thay thế buổi chơi thử với người mới.

Backend: chạy `npm test` trong `services/account-lease`. Test event bridge cần `AMI_SECRET=test-ami` và `BRIDGE_TOKEN=test-bridge-token` trong môi trường, rồi `node --test test/*.test.js` tại `services/event-bridge`.

[Đánh giá và kết quả kiểm tra ngày 18/11/2026](docs/EXPERIENCE_REVIEW.md) ghi rõ phần đã làm và giới hạn của lượt kiểm tra.
