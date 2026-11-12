import type { SaveData } from "./types";
import difficultyJson from "@/data/difficulty.json";

export type DifficultyId = "de" | "thuong" | "kho";

export interface DifficultyDef {
  label: string;
  blurb: string;
  timeLimitMs: number;
  wrongPenaltyMs: number;
  hintPenaltyMs: number;
  hintTiers: number;
  allowSkip: boolean;
  terminalLockMs: number;
  cctvHiddenTimes: number;
  directoryDecoy: boolean;
  terminalNeedsPin: boolean;
  cablesNeedNote: boolean;
}

const LEVELS = difficultyJson.levels as Record<DifficultyId, DifficultyDef>;
const DEFAULT_ID = difficultyJson.default as DifficultyId;

export const DIFFICULTY_IDS: DifficultyId[] = ["de", "thuong", "kho"];

export function isDifficultyId(v: unknown): v is DifficultyId {
  return typeof v === "string" && v in LEVELS;
}

/** Độ khó của ván đang chơi (khóa lúc bắt đầu), fallback về cài đặt. */
export function difficultyIdOf(save: SaveData): DifficultyId {
  const locked = save.flags.difficulty;
  if (isDifficultyId(locked)) return locked;
  const chosen = save.settings.difficulty;
  return isDifficultyId(chosen) ? chosen : DEFAULT_ID;
}

export function difficultyOf(save: SaveData): DifficultyDef {
  return LEVELS[difficultyIdOf(save)];
}

export function difficultyDef(id: DifficultyId): DifficultyDef {
  return LEVELS[id];
}

export function defaultDifficultyId(): DifficultyId {
  return DEFAULT_ID;
}
