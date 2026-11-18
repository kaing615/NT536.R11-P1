/**
 * Parser AMI: đọc khối "Key: Value" ngăn bởi dòng trống.
 * Xử lý buffer cắt giữa chừng (TCP).
 */

export class AmiParser {
  constructor() {
    this._buf = "";
  }

  /**
   * @param {string|Buffer} chunk
   * @returns {Array<Record<string, string>>}
   */
  push(chunk) {
    this._buf += typeof chunk === "string" ? chunk : chunk.toString("utf8");
    // Chuẩn hóa CRLF
    this._buf = this._buf.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
    const frames = [];
    for (;;) {
      const idx = this._buf.indexOf("\n\n");
      if (idx === -1) break;
      const raw = this._buf.slice(0, idx);
      this._buf = this._buf.slice(idx + 2);
      const obj = parseBlock(raw);
      if (obj && Object.keys(obj).length) frames.push(obj);
    }
    return frames;
  }

  /** Phần còn lại chưa thành khối (test/debug). */
  remainder() {
    return this._buf;
  }

  reset() {
    this._buf = "";
  }
}

/**
 * @param {string} block
 * @returns {Record<string, string>}
 */
export function parseBlock(block) {
  const out = {};
  const lines = block.split("\n");
  for (const line of lines) {
    if (!line || line.startsWith("--END")) continue;
    const colon = line.indexOf(":");
    if (colon === -1) continue;
    const key = line.slice(0, colon).trim();
    const value = line.slice(colon + 1).trim();
    if (!key) continue;
    // Nếu trùng key, giữ giá trị đầu (AMI hiếm khi trùng trong 1 khối)
    if (out[key] === undefined) out[key] = value;
  }
  return out;
}

/**
 * Serialize action AMI.
 * @param {Record<string, string>} fields
 */
export function formatAction(fields) {
  let s = "";
  for (const [k, v] of Object.entries(fields)) {
    s += `${k}: ${v}\r\n`;
  }
  s += "\r\n";
  return s;
}
