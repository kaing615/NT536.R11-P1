import type { SaveData } from "./types";
import { clockRunning, timeLeftMs, TOAST_BONUS_EVENT } from "./clock";
import { addJournal, type JournalKey } from "./journal";

/** Hồ sơ ẩn về «M.» — tùy chọn, mỗi cái +30s khi có giờ; đủ 3 mở đoạn kết phụ. */
export const SECRETS = [
  {
    id: "plant",
    journal:
      "Thẻ MINH — kỹ thuật viên tầng 7. Thu hồi ngày 08/11, một ngày sau tai nạn #0711. Minh bị cho nghỉ sau khi ra viện.",
  },
  {
    id: "drawer",
    journal:
      "Sổ trực: 22:44 KHAI bàn giao, đăng xuất. 22:47 tài khoản DUY khóa tầng 7, tắt mở cửa tự động. DUY cũng là tài khoản sửa báo cáo #0711.",
  },
  {
    id: "box",
    journal:
      "Báo cáo ban đầu: Duy yêu cầu tắt chế độ tự mở cửa để kịp bàn giao tòa nhà. Minh phản đối, Khải ký nhận. Báo cáo sửa lại xóa lệnh đó và đổ lỗi cho Minh.",
  },
] as const;

export const SECRET_BONUS_MS = 30_000;

export function secretsFound(save: SaveData): number {
  return SECRETS.filter((s) => save.flags[`secret_${s.id}`]).length;
}

export function allSecretsFound(save: SaveData): boolean {
  return secretsFound(save) === SECRETS.length;
}

/** Ghi nhận bí mật; trả về ms được cộng (0 nếu không có giờ hoặc đã tìm). */
export function findSecret(save: SaveData, id: string): number {
  const def = SECRETS.find((s) => s.id === id);
  if (!def || save.flags[`secret_${id}`]) return 0;
  save.flags[`secret_${id}`] = true;
  addJournal(save, `secret_${id}` as JournalKey, def.journal);
  if (!clockRunning(save)) return 0;
  save.flags.timeLeftMs = timeLeftMs(save) + SECRET_BONUS_MS;
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(TOAST_BONUS_EVENT, { detail: { ms: SECRET_BONUS_MS } }));
  }
  return SECRET_BONUS_MS;
}
