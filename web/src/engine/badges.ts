import type { SaveData } from "./types";
import { difficultyIdOf, difficultyOf } from "./difficulty";
import { isTimed, timeLeftMs } from "./clock";
import { allSecretsFound } from "./secrets";

export type EndingKind = "win" | "alarm" | "police";

export interface BadgeDef {
  id: string;
  name: string;
  desc: string;
  earned: (save: SaveData, kind: EndingKind) => boolean;
}

const won = (k: EndingKind) => k === "win";

export const BADGES: BadgeDef[] = [
  { id: "giai_ma", name: "Người nghe cuối cùng", desc: "Kết nối đúng ba chứng cứ trong hồ sơ M.", earned: (s) => Boolean(s.flags.dossier_solved) },
  { id: "thoat", name: "Thoát", desc: "Mở được cửa thoát hiểm", earned: (_s, k) => won(k) },
  {
    id: "tu_luc",
    name: "Tự lực",
    desc: "Thoát mà không dùng gợi ý hay bỏ qua",
    earned: (s, k) => won(k) && s.stats.hintsUsed === 0 && s.stats.skips === 0,
  },
  {
    id: "tay_vung",
    name: "Tay không run",
    desc: "Thoát mà không sai lần nào",
    earned: (s, k) => won(k) && s.stats.fails === 0,
  },
  {
    id: "bong_ma",
    name: "Bóng ma tầng 7",
    desc: "Thoát ở độ khó Khó",
    earned: (s, k) => won(k) && difficultyIdOf(s) === "kho",
  },
  {
    id: "thong_tha",
    name: "Thong thả",
    desc: "Thoát khi còn hơn một phần ba thời gian",
    earned: (s, k) => won(k) && isTimed(s) && timeLeftMs(s) > difficultyOf(s).timeLimitMs / 3,
  },
  {
    id: "to_mo",
    name: "Kẻ tò mò",
    desc: "Tìm cả 3 hồ sơ về «M.»",
    earned: (s) => allSecretsFound(s),
  },
  {
    id: "bi_tom",
    name: "Bị tóm",
    desc: "Để bảo vệ tuần tra bắt gặp",
    earned: (s, k) => k === "alarm" && Boolean(s.flags.timeout),
  },
  {
    id: "goi_113",
    name: "Người ngoài cuộc",
    desc: "Gọi hỗ trợ và đưa việc khóa cửa ra trước người làm chứng",
    earned: (_s, k) => k === "police",
  },
  {
    id: "ba_ket",
    name: "Ba ngã rẽ",
    desc: "Mở cả 3 kết thúc",
    earned: (s) => s.endingsOpened.length >= 3,
  },
];

/** Cộng huy hiệu mới vào save (giữ qua các ván); trả về các huy hiệu vừa mở. */
export function awardBadges(save: SaveData, kind: EndingKind): BadgeDef[] {
  const owned = new Set(save.badges ?? []);
  const fresh = BADGES.filter((b) => !owned.has(b.id) && b.earned(save, kind));
  save.badges = [...owned, ...fresh.map((b) => b.id)];
  return fresh;
}

/** Danh hiệu cho kết thắng theo số sao + độ khó. */
export function rankTitle(save: SaveData, stars: number): string {
  if (stars >= 3 && difficultyIdOf(save) === "kho") return "Bóng ma tầng 7";
  if (stars >= 3) return "Thám tử ca đêm";
  if (stars === 2) return "Người sống sót";
  return "Thoát trong gang tấc";
}
