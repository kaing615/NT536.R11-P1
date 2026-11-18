/**
 * Đồng hồ tuần tra: đếm ngược theo độ khó, trừ giờ khi sai / dùng gợi ý.
 * Thời gian còn lại nằm trong save (flags.timeLeftMs) để reload không reset.
 */
import type { SaveData, StageId } from "./types";
import { difficultyOf } from "./difficulty";

export const PENALTY_EVENT = "orion:penalty";
export const TOAST_BONUS_EVENT = "orion:bonus";

export type PenaltyKind = "wrong" | "hint";

const TIMED_STAGES: StageId[] = ["office", "guard", "archive", "hacker", "door"];

export const WARN_AT_MS = [5 * 60_000, 60_000] as const;

export function isTimed(save: SaveData): boolean {
  return typeof save.flags.timeLeftMs === "number";
}

export function timeLeftMs(save: SaveData): number {
  return isTimed(save) ? Math.max(0, Number(save.flags.timeLeftMs)) : Infinity;
}

export function startClock(save: SaveData): void {
  const limit = difficultyOf(save).timeLimitMs;
  if (limit > 0) save.flags.timeLeftMs = limit;
  else delete save.flags.timeLeftMs;
}

export function clockRunning(save: SaveData): boolean {
  return isTimed(save) && TIMED_STAGES.includes(save.stage) && timeLeftMs(save) > 0;
}

/** Trừ dt; trả về mốc cảnh báo vừa vượt qua (nếu có) và cờ hết giờ. */
export function tickClock(
  save: SaveData,
  dtMs: number,
): { crossedWarnMs: number | null; expired: boolean } {
  if (!clockRunning(save)) return { crossedWarnMs: null, expired: false };
  const before = timeLeftMs(save);
  const after = Math.max(0, before - dtMs);
  save.flags.timeLeftMs = after;
  return { crossedWarnMs: crossedWarning(save, before, after), expired: after <= 0 };
}

function crossedWarning(save: SaveData, before: number, after: number): number | null {
  for (const mark of WARN_AT_MS) {
    const key = `warned_${mark}`;
    if (before > mark && after <= mark && !save.flags[key]) {
      save.flags[key] = true;
      return mark;
    }
  }
  return null;
}

/** Trừ giờ theo độ khó; phát event để UI hiện «−0:30». Trả về ms đã trừ. */
export function penalize(save: SaveData, kind: PenaltyKind): number {
  if (!clockRunning(save)) return 0;
  const d = difficultyOf(save);
  const ms = kind === "wrong" ? d.wrongPenaltyMs : d.hintPenaltyMs;
  if (ms <= 0) return 0;
  const before = timeLeftMs(save);
  // Phạt không tự kết thúc ván — chừa 1 giây để người chơi thấy đồng hồ đỏ
  const after = Math.max(1000, before - ms);
  save.flags.timeLeftMs = after;
  crossedWarning(save, before, after);
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(PENALTY_EVENT, { detail: { ms: before - after, kind } }));
  }
  return before - after;
}

export function formatClock(ms: number): string {
  if (!Number.isFinite(ms)) return "--:--";
  const total = Math.ceil(ms / 1000);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

/** 30000 → «30s», 120000 → «2 phút», 90000 → «1:30». */
export function formatPenalty(ms: number): string {
  const s = Math.round(ms / 1000);
  if (s < 60) return `${s}s`;
  if (s % 60 === 0) return `${s / 60} phút`;
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/** Giờ tuần tra (cố định theo độ khó) để hiện trên HUD. */
export function patrolClock(save: SaveData): string {
  const limit = difficultyOf(save).timeLimitMs;
  const t = 22 * 60 + 47 + Math.round(limit / 60_000);
  return `${String(Math.floor(t / 60) % 24).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`;
}
