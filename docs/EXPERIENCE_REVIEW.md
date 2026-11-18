# Đánh giá ORION — 18/11/2026

Mốc gốc: `88bd01c`. Thay đổi nằm trên nhánh `codex/orion-experience`.

## Đối chiếu Project 1

Sản phẩm phù hợp loại game/website đa phương tiện trong đề được cung cấp: có chủ đề tầng 7 bị khóa, kịch bản mở đầu và ba kết thúc, tranh dựng cảnh, thoại, âm thanh, biên tập nhịp chơi và tương tác. Đề không cung cấp thang điểm chi tiết nên báo cáo không suy ra điểm số.

Nền tảng đã chạy được, nhưng trước lượt này trải nghiệm còn giống một demo cơ chế: tiêu đề bị nhốt trong hộp nhỏ, nút bắt đầu rời khỏi phần giới thiệu, HUD nhiều nút trắng lớn, thao tác đọc thoại chủ yếu dựa vào bàn phím; phần kết còn chữ “Khung 1…”. Các câu đố mở khóa tuyến tính nhưng thiếu mục tiêu ngắn để người mới hiểu mình đang tìm gì.

## Thay đổi trải nghiệm

- Menu toàn màn hình với tranh gốc, chữ tiêu đề lớn, màu giấy và hổ phách. Giữ chủ đề graphic novel đêm mưa, không thay bằng dashboard.
- Điện thoại dùng bàn phím tối, màn LCD và nút gọi hổ phách đồng bộ; phím chạm tối thiểu 44px, có cuộn khi chiều cao hạn chế. Câu chữ ngoại tuyến giải thích cách nghe bản ghi dự phòng.
- Năm chương hiển thị mục tiêu theo tiến trình; Quan sát đánh dấu vật có thể tương tác nhưng không tiết lộ hồ sơ ẩn.
- Sổ tay thành hồ sơ điều tra: chứng cứ đã tìm, ba chữ số người chơi tự ghi và nhánh suy luận từ ba hồ sơ «M.». Câu trả lời nháp được lưu; đáp án sai không khép hồ sơ; giải đúng nhận huy hiệu khi kết thúc.
- Nối dây chuyển từ đếm cạnh sang ràng buộc vị trí và loại trừ. Duyệt toàn bộ 24 cách nối để xác nhận chỉ có một nghiệm. Thoại, ghi chú và gợi ý thống nhất với luật mới.
- Có nút đọc tiếp cho cảm ứng; focus nằm trong modal, trở lại nút mở khi đóng. Chuyển kích thước qua mốc mobile cập nhật cảnh mà không reset câu đố đang mở.
- Kết thúc bỏ nhãn khung placeholder; các mốc tương ứng với tiến trình thoại. Giữ ba nhánh kết có sẵn.

## Lỗi kỹ thuật đã sửa

| Mức | Bằng chứng ở bản gốc | Kết quả |
| --- | --- | --- |
| P1 | `web/src/phone/bridge.ts` gửi `{type:"hello", player, token}` nhưng `ws-hub.js` chỉ xử lý `msg.hello` | Dùng đúng `{hello:{player,token}}`; test trình duyệt nối trực tiếp WsHub và nhận sự kiện END |
| P1 | `accounts.ts` bắt cả lỗi 503/401 rồi chọn ngẫu nhiên tài khoản public | Khi đã cấu hình lease, thất bại chuyển về âm thanh offline; không chiếm tài khoản của người khác |
| P1 | Heartbeat không sweep lease quá hạn; body heartbeat/release không giới hạn | TTL được kiểm tra cả khi nhận xong body; 4 KB áp dụng cho mọi endpoint; JSON và trường đầu vào được kiểm tra |
| P1 | Frame WebSocket `null` làm truy cập `msg.hello` lỗi; payload mặc định lớn và không có error handler | Từ chối dữ liệu sai, giới hạn 4 KB, lỗi chỉ đóng kết nối gây lỗi |
| P2 | Timeout reconnect vẫn chạy sau `close`; bootstrap thêm listener qua mỗi ván | Hủy retry, bỏ qua socket cũ, thu hồi listener/lease khi dispose hoặc offline |
| P2 | Checkbox giảm chuyển động lần đầu không có save để ghi | Tạo save ban đầu và giữ lựa chọn sau khi mount game |
| P2 | Drop một chuỗi không thuộc danh bạ làm truy cập mảnh không tồn tại; có thể sửa lại bảng đã thắng | Kiểm tra ID và khóa thao tác sau khi giải |

`ws` được nâng từ 8.18.0 lên 8.23.0; audit của service sau cập nhật báo 0 cảnh báo. Đối chiếu advisory của maintainer: [memory disclosure](https://github.com/websockets/ws/security/advisories/GHSA-58qx-3vcg-4xpx), [memory exhaustion](https://github.com/websockets/ws/security/advisories/GHSA-96hv-2xvq-fx4p). Đây là phạm vi thư viện được audit, không phải chứng nhận an toàn cho toàn hệ thống.

## Motion audit

| Mức | Vị trí | Vấn đề xác nhận | Xử lý |
| --- | --- | --- | --- |
| HIGH | `ui/page.ts` | Cả cảnh chạy lại entrance mỗi khi đọc tiếp hoặc mở overlay | Chỉ chuyển cảnh khi pageId đổi; panel intro đã thấy không lặp entrance |
| MEDIUM | `ui/transitions.ts`, `styles/comic.css` | JS và CSS có duration khác nhau, có cảnh kéo dài 450–480 ms | Dùng 240 ms cho chuyển cảnh, ease-out chung `cubic-bezier(0.23,1,0.32,1)` |
| MEDIUM | `main.ts`, `styles/experience.css` | Lựa chọn giảm chuyển động lần đầu bị ghi đè | Giữ lựa chọn; test computed animation là `none` |
| MEDIUM | `styles/main.css` | Viền báo động animate box-shadow liên tục | Giữ shadow tĩnh, animate opacity |

Hai cơ hội cho lượt sản xuất nội dung tiếp theo: đoạn chuyển chương có thoại dẫn từ nhân vật và một cảnh kết riêng khi khép hồ sơ M. Chưa thêm vì cần thu/biên tập tài sản mới; không giả lập nội dung đã sản xuất.

## Đo và kiểm tra

- Baseline build: entry JavaScript 326.06 KB, gzip 84.82 KB.
- Sau tách SIP và sửa nhãn tương tác: entry khoảng 114 KB, gzip khoảng 38 KB. SIP khoảng 271 KB là chunk tải khi đăng ký, không cần tải trong luồng offline. Đây là kích thước build, không phải kết quả Lighthouse hay thời gian tải trên thiết bị thật.
- Build TypeScript/Vite và ESLint đạt.
- Phase B: 9 nhóm; Phase C: 7 nhóm; Phase D: 15 nhóm đạt. Phase C chủ yếu kiểm tra cấu trúc và tài sản, không chứng minh cuộc gọi thật.
- Playthrough B: ghép danh bạ, xếp CCTV, terminal, dây, thử mã sai, mở cửa, khóa màn và nhánh 113.
- Playthrough D: hết giờ, lockout, gợi ý, skip theo độ khó, hồ sơ ẩn, huy hiệu, settings pause và hotspot mobile.
- Bộ experience: 9 kiểm tra ở 1440×900, 390×844, 320×740; không ghi nhận `pageerror`. Có lưu/khôi phục suy luận, phản hồi sai/đúng, thu thập đủ chứng cứ, modal focus, nhập liệu lạ và giảm chuyển động.
- Lease: 5 test HTTP với đồng hồ kiểm soát được. Event bridge: 18 test gồm routing, resume, malformed và oversized frame.
- Contract browser–bridge: bắt tay thật, routing đúng player, không tự reconnect sau khi đóng.
- Sửa nhãn «Lối sang phòng bảo vệ» và «Mảnh giấy sau khung ảnh»: nhãn là phần tử riêng ngoài `clip-path` của vùng bấm, tự căn trong phần tranh nhìn thấy và xuống dòng khi cần. Khung tranh dùng `overflow: clip` để focus không tự cuộn lệch ảnh. Kiểm tra 185 nhãn trên 6 kích thước (320–1366px, gồm ngang 844×390), vuốt và resize; không cắt chữ, không lỗi runtime.
- Rà chữ trên 294 trạng thái ở 7 viewport (320×568 đến 1366×768, gồm 844×390 và 640×400), cỡ chữ 100% và 140%. Sửa Cài đặt tràn ngang/không tới được nút đóng, thoại dài bị cắt ở khung tranh thấp, ô terminal quá rộng, danh bạ đã ghép tràn ở 320px và đáp án hồ sơ bị select rút ngắn. Đáp án chuyển thành radio có xuống dòng, giữ lưu nháp và kiểm tra suy luận. Hộp thoại/Cài đặt dài có vùng cuộn; test phân biệt nội dung cuộn đọc được với nội dung bị cắt. Sau sửa không còn lỗi trong các trạng thái đã kiểm tra. Lệnh: `npm run test:text-layout`.
- Smoke test trên bản build demo qua preview: 1440, 390 và 320px; mở đầu → tiêu đề → thoại → văn phòng → điện thoại ngoại tuyến → sổ tay → tải lại và tiếp tục. Không có debug globals, `pageerror` hay tài sản local trả lỗi; phím điện thoại đạt 44px và không tràn ngang. Ảnh chụp `production-*.png` cùng script kiểm tra nằm trong `web/artifacts`.

## Giới hạn và phần còn lại

1. Chưa chạy Asterisk/Docker cùng điện thoại qua HTTPS/WSS trên LAN thật; chưa kiểm chứng RTP/DTMF/micro hay đồng thời 20 người. Đây là phần cần nghiệm thu nếu bài trình bày nhấn vào VoIP.
2. `web` còn 15 cảnh báo npm audit trong toolchain cũ (2 low, 7 moderate, 6 high). Không thực hiện nâng Vite/ESLint cả hệ trong lượt thiết kế này. Cần nâng toolchain riêng trước khi mở dev server ra mạng không tin cậy.
3. Repo chủ ý có pool credential demo trong JSON public; token bridge cũng được đưa tới browser. Phù hợp môi trường lab kiểm soát, chưa phải xác thực theo người dùng cho triển khai công khai. Không đưa credential thật vào pool này.
4. `stats.elapsedMs` vẫn dựa trên thời gian thực kể từ lúc bắt đầu, còn đồng hồ tuần tra tạm dừng khi ẩn tab. Cần thống nhất cách tính thành tích nếu dùng để so hạng người chơi.
5. Chưa có playtest người mới hoặc kiểm tra trên điện thoại vật lý. Mô phỏng viewport không thay thế cảm ứng/âm thanh trên máy thật.

Trước khi nộp, nhóm nên đóng gói: kịch bản/storyboard, danh sách nguồn tranh/âm thanh và phần đóng góp, bản build chạy được, video quay một lượt chơi và giải thích ba kết thúc. Đây là gợi ý trình bày sản phẩm để làm rõ quá trình sản xuất; không phải yêu cầu thêm do đề bài đặt ra.

## Hướng thiết kế và nguồn

Tái sử dụng artwork trong repo. Đối chiếu cấu trúc full-viewport visual của [StandardVision](https://standardvision.com) qua Inspo; không dùng hình/branding của họ trong game. Áp dụng các skill user chọn: senior-qa, senior-backend, uizze-ui, ui-design, anti-ui-slop, improve-animations. Không có kết nối Uizze trả tài sản; tạo ảnh mẫu không khả dụng do hàng đợi quá tải, nên không tuyên bố có visual comp khớp 1:1. Bản chạy được chụp và xem trực tiếp trong `web/artifacts`.
