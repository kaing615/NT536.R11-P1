# Hồ sơ 0711 — bản truyện ngày 01/12/2026

Người chơi được thuê kiểm tra lại báo cáo một tai nạn tại Orion Tower. Bảo vệ Khải hẹn gặp lúc 22:40 để giao bản gốc. Lúc 22:47, Khải chưa xuất hiện và một lệnh từ tài khoản quản trị khóa tầng 7. Điện thoại hữu tuyến còn hoạt động; di động mất sóng trong lõi tòa nhà.

## Sự thật của vụ việc

Ngày 07/11, quản lý vận hành Duy yêu cầu vô hiệu cơ cấu nhả cửa để tránh báo mở cửa sai, giữ lịch nghiệm thu. Minh phản đối nhưng vẫn bị kẹt và bị thương khi hệ thống khóa. Khải ký nhận lệnh rồi im lặng. Duy sửa kết luận thành «Minh thao tác sai». Ngày 08/11, Minh bị thu hồi thẻ, mất việc sau khi ra viện.

Khải quyết định giao chứng cứ, giấu bản sao trong ngăn tủ 3. Ông rời phòng lúc 22:44 để đón người chơi nhưng bị giữ ở sảnh. Tài khoản DUY khóa tầng 7 lúc 22:47. Nhật ký xác định tài khoản thực hiện lệnh; hai bản báo cáo và bản ghi Minh tạo căn cứ để tiếp tục điều tra người dùng tài khoản đó.

ORION là bộ điều khiển thi hành lệnh, không có ý chí. Máy 103 ghi rõ **TIN NHẮN ĐÃ LƯU / 07.11**; giọng Minh là lời chứng ngày xảy ra tai nạn, không phải cuộc gọi siêu nhiên.

## Nhịp điều tra

1. Văn phòng: ghép danh bạ, tìm hướng dẫn mở cửa phụ bị kẹt; nhận ra chỉ tầng 7 mất điện.
2. Bảo vệ: dựng CCTV; Khải rời phòng trước lệnh khóa. Lấy băng và chỉ dẫn đăng nhập từ tủ 3. Máy 101 giữ phần mã 7.
3. Lưu trữ: dùng tên Khải và giờ bàn giao 22:44, xem dấu vết chỉnh sửa. Máy 102 giữ phần mã 3, dẫn tới bản gốc giấy.
4. Kỹ thuật: tìm sơ đồ, nối tuyến dự phòng. Máy 103 giữ phần mã 9 và lời phản đối của Minh.
5. Hồ sơ: đối chiếu thẻ Minh, sổ trực và hai bản báo cáo. Thu thập vật chứng chưa tự động giải án; phải trả lời đúng ba suy luận.
6. Cửa: ghép mã theo quy trình bảo vệ → lưu trữ → kỹ thuật. Đồng hồ đếm tới lúc an ninh ban quản lý tiếp nhận khu vực.

## Kết thúc

- **Bản gốc:** mở cửa, gặp Khải ở sảnh, giữ bản trích xuất. Nếu đã giải hồ sơ: bàn giao chuỗi chứng cứ, Khải làm chứng, kỷ luật Minh được rút lại, cửa được kiểm định trước khi mở tầng.
- **Bàn giao:** ba lần sai hoặc hết giờ khiến an ninh nội bộ tiếp nhận khu vực. Người chơi ra ngoài an toàn nhưng không kịp giữ bản gốc. Thoại hết giờ phân biệt với nhập sai.
- **Người làm chứng:** gọi nhánh hỗ trợ 113 trong game, được đưa ra ngoài và lập biên bản về tình trạng khóa cửa. Nếu đã giải hồ sơ, bàn giao đủ chứng cứ tại sảnh; nếu chưa, cuộc điều tra tiếp tục. Không kết tội người chơi vì gọi cứu giúp.

## Đồng bộ lời thoại

`web/src/data/dialogue.json` chứa lời dẫn trên màn hình. `audio/script/orion_lines.yaml` chứa 14 đoạn thoại điện thoại/hệ thống đọc bằng Vibi. Lời dẫn và bong bóng suy nghĩ vẫn là văn bản.

`scripts/tts_draft.py --engine vibi --publish` sinh đồng thời WAV, bản chép thoại điện thoại và manifest phiên bản. Không sửa riêng `phone-dialogue.json` rồi bỏ quên WAV.

Mục tiêu ở đầu màn hình phải nói rõ chỗ cần đến, đồ vật cần bấm và hành động tiếp theo. Mục tiêu thay đổi sau khi nhặt đủ giấy, vào phòng, đọc hướng dẫn nối dây hoặc gọi từng số máy. Không dùng câu hỏi tu từ thay cho hướng dẫn. Nhật ký lưu nội dung đã nghe để người chơi có thể đọc lại. Giao diện dùng font tự host theo từng giao diện (xem `DESIGN.md`) và không dùng bullet để nối các nhãn.
