/**
 * Chuẩn hóa AMI UserEvent EscapeEvent → JSON tối thiểu cho UI.
 * LOẠI BỎ mọi header khác (kể cả nếu dialplan lỡ gửi Code/Digits).
 */

const PLAYER_RE = /^sv(0[1-9]|1[0-9]|20)$/;
const TYPES = new Set(["SCENE_ENTER", "CLIP_START", "DOOR_WRONG", "END"]);

/** Header tuyệt đối không được lọt xuống client. */
const FORBIDDEN_KEYS = [
  "code",
  "digits",
  "digit",
  "pin",
  "password",
  "secret",
  "escape_code",
  "entered",
  "input",
  "dtmf",
];

/**
 * @param {Record<string, string>} ami
 * @returns {object|null}
 */
export function normalizeEscapeEvent(ami) {
  if (!ami || typeof ami !== "object") return null;
  if (ami.Event !== "UserEvent") return null;
  if (ami.UserEvent !== "EscapeEvent") return null;

  // Chặn header cấm (case-insensitive)
  for (const k of Object.keys(ami)) {
    if (FORBIDDEN_KEYS.includes(k.toLowerCase())) {
      return null;
    }
  }

  const type = String(ami.Type || "").trim();
  if (!TYPES.has(type)) return null;

  const player = String(ami.Player || "").trim();
  if (!PLAYER_RE.test(player)) return null;

  /** @type {Record<string, unknown>} */
  const out = {
    v: 1,
    t: type,
    player,
    ts: Date.now(),
  };

  if (type === "SCENE_ENTER") {
    const ext = String(ami.Ext || "").trim();
    if (!ext) return null;
    out.ext = ext;
    if (ami.Variant) out.variant = String(ami.Variant).trim();
  } else if (type === "CLIP_START") {
    const clip = String(ami.Clip || "").trim();
    if (!clip) return null;
    // Chỉ tên file an toàn
    if (!/^[a-z0-9_]+$/i.test(clip)) return null;
    out.clip = clip;
  } else if (type === "DOOR_WRONG") {
    const left = Number(ami.TriesLeft);
    if (!Number.isInteger(left) || left < 0 || left > 3) return null;
    out.triesLeft = left;
  } else if (type === "END") {
    const result = String(ami.Result || "").trim().toUpperCase();
    if (!["WIN", "ALARM", "POLICE"].includes(result)) return null;
    out.result = result;
  }

  return out;
}

export function isPoolPlayer(player) {
  return PLAYER_RE.test(String(player || ""));
}

export { FORBIDDEN_KEYS, TYPES, PLAYER_RE };
