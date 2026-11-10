/**
 * Mock server cửa thoát hiểm — CHỈ dùng Giai đoạn B (test local).
 * Production (Giai đoạn C+) xác thực mật mã trên Asterisk, không trên client.
 *
 * Mã đúng được so sánh qua SHA-256 hex của chuỗi 3 chữ số.
 * Hash cấu hình (SHA-256 của "739") — KHÔNG lưu plaintext trong repo:
 *   40962624bfc236888ff8a68a74b0c30166b7245423520bb28196b67f57d5e332
 */

/** SHA-256("739") — cấu hình test. */
export const DOOR_CODE_HASH =
  "40962624bfc236888ff8a68a74b0c30166b7245423520bb28196b67f57d5e332";

export type DoorMockResult =
  | { ok: true; ending: "win" }
  | { ok: false; triesLeft: number; ending?: "alarm" };

async function sha256Hex(text: string): Promise<string> {
  const data = new TextEncoder().encode(text);
  const buf = await crypto.subtle.digest("SHA-256", data);
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/**
 * Giả lập phản hồi Asterisk: đúng → thắng; sai → giảm lượt; hết lượt → alarm.
 * Client gửi DTMF digits nhưng KHÔNG biết đúng/sai cho đến khi hàm này trả về.
 */
export async function mockDoorCheck(
  digits: string,
  triesLeftBefore: number,
): Promise<DoorMockResult> {
  const hash = await sha256Hex(digits);
  if (hash === DOOR_CODE_HASH) {
    return { ok: true, ending: "win" };
  }
  const triesLeft = Math.max(0, triesLeftBefore - 1);
  if (triesLeft <= 0) {
    return { ok: false, triesLeft: 0, ending: "alarm" };
  }
  return { ok: false, triesLeft };
}
