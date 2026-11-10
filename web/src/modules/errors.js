/** Thông báo lỗi tiếng Việt + hướng dẫn khắc phục. */

export const ErrorCode = {
  NO_HTTPS: "no_https",
  MIC_DENIED: "mic_denied",
  WSS_FAIL: "wss_fail",
  ASTERISK_OFFLINE: "asterisk_offline",
  NO_ACCOUNT: "no_account",
  REGISTER_FAIL: "register_fail",
  GENERIC: "generic",
};

const MESSAGES = {
  [ErrorCode.NO_HTTPS]: {
    title: "Cần HTTPS (hoặc localhost)",
    body: "Trình duyệt chỉ cho micro/WebRTC trên ngữ cảnh an toàn. Chạy `npm run dev:https` hoặc `npm run serve:https`, rồi mở bằng https://.",
  },
  [ErrorCode.MIC_DENIED]: {
    title: "Chưa cấp quyền micro",
    body: "Vào biểu tượng ổ khóa / Site settings của trình duyệt → Microphone → Allow. Trên iOS: Cài đặt → Safari → Microphone.",
  },
  [ErrorCode.WSS_FAIL]: {
    title: "Không kết nối được WSS",
    body: "Asterisk dùng chứng chỉ self-signed. Mở tab mới tới https://[host]:8089/ws , bấm Advanced → Proceed. Sau đó quay lại và Kết nối lại.",
  },
  [ErrorCode.ASTERISK_OFFLINE]: {
    title: "Asterisk offline hoặc không tới được",
    body: "Kiểm tra `docker compose ps` (healthy), port 8089/tcp và RTP 10000-10100/udp. Xem docs/RUNBOOK.md.",
  },
  [ErrorCode.NO_ACCOUNT]: {
    title: "Hết tài khoản rảnh",
    body: "Pool sv01..sv20 đang bận. Đợi người khác đóng tab / cúp máy, rồi thử lại. Lease server sẽ thu hồi sau TTL.",
  },
  [ErrorCode.REGISTER_FAIL]: {
    title: "Đăng ký SIP thất bại",
    body: "Sai mật khẩu, endpoint WebRTC, hoặc max_contacts. Chạy lại ./scripts/gen-accounts.sh và gen-accounts-json.",
  },
  [ErrorCode.GENERIC]: {
    title: "Lỗi softphone",
    body: "Xem console để biết chi tiết. Có thể bật chế độ xem demo bên dưới.",
  },
};

export function renderError(el, code, detail = "") {
  if (!el) return;
  const msg = MESSAGES[code] || MESSAGES[ErrorCode.GENERIC];
  el.hidden = false;
  el.innerHTML = `<strong>${msg.title}</strong><span>${msg.body}</span>${
    detail ? `<pre style="white-space:pre-wrap;margin:.6rem 0 0;font-size:.8rem;opacity:.85">${escapeHtml(detail)}</pre>` : ""
  }`;
}

export function clearError(el) {
  if (!el) return;
  el.hidden = true;
  el.innerHTML = "";
}

function escapeHtml(s) {
  return String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

export function isSecureContextOk() {
  return window.isSecureContext === true;
}
