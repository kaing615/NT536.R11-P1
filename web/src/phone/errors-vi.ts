/** Thông báo lỗi tiếng Việt — Giai đoạn C. */

export function errMicDenied(): string {
  return (
    "Chưa cấp quyền micro. Trình duyệt chặn getUserMedia. " +
    "Vào biểu tượng ổ khóa trên thanh địa chỉ → Cho phép Microphone. " +
    "Game chủ yếu cần nghe; nếu trình duyệt bắt buộc micro để mở WebRTC, " +
    "hãy cấp quyền hoặc dùng Chế độ ngoại tuyến (phát audio local)."
  );
}

export function errNotHttps(): string {
  return (
    "Trang không chạy trên HTTPS (hoặc localhost). WebRTC/micro thường bị chặn trên HTTP thường. " +
    "Hãy mở qua https://… hoặc http://localhost / http://127.0.0.1."
  );
}

export function errWssCert(host: string): string {
  return (
    `Không kết nối được WSS tới Asterisk. Chứng chỉ self-signed cần được chấp nhận trước: ` +
    `mở https://${host}:8089/ws trong tab mới, bấm «Nâng cao» → «Tiếp tục», rồi tải lại game.`
  );
}

export function errAsteriskOffline(): string {
  return "Asterisk offline hoặc không đăng ký được. Chuyển sang Chế độ ngoại tuyến — tiến trình game được giữ.";
}

export function errPoolExhausted(): string {
  return "Hết tài khoản rảnh (sv01–sv20). Đợi người khác đóng tab hoặc thử lại sau.";
}

export function errCallDropped(): string {
  return "Mất kết nối giữa cuộc gọi. Đã chuyển sang phát audio local nếu còn manh mối.";
}

export function errGeneric(detail: string): string {
  return `Lỗi điện thoại: ${detail}`;
}
