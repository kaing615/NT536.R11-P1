import type { SaveData, ScoringConfig } from "./types";
import scoringJson from "@/data/scoring.json";
import { difficultyIdOf } from "./difficulty";

const cfg = scoringJson as ScoringConfig;

export function elapsedMsOf(save: SaveData, now = Date.now()): number {
  const finished = save.flags.finishedMs;
  return typeof finished === "number" ? finished : now - save.stats.startedAt;
}

/** Công thức sao 1–3 — chỉnh trong src/data/scoring.json. Dễ tối đa 2 sao, Khó được cộng điểm. */
export function computeStars(save: SaveData, now = Date.now()): number {
  const elapsedMin = elapsedMsOf(save, now) / 60000;
  const diff = difficultyIdOf(save);
  let score = cfg.baseStars;
  score -= save.stats.hintsUsed * cfg.penalties.hintUsed;
  score -= save.stats.fails * cfg.penalties.fail;
  score -= save.stats.skips * cfg.penalties.skip;
  score -= Math.max(0, elapsedMin - (cfg.parMinutes ?? 0)) / cfg.penalties.perMinutes;
  score += cfg.difficultyBonus?.[diff] ?? 0;
  let stars = score >= cfg.thresholds.three ? 3 : score >= cfg.thresholds.two ? 2 : 1;
  if (diff === "de") stars = Math.min(stars, 2);
  return stars;
}

/** Sao chỉ dành cho kết thoát thành công; kết khác không xếp hạng. */
export function endingStars(save: SaveData, kind: "win" | "alarm" | "police"): number {
  return kind === "win" ? computeStars(save) : 0;
}

export function getScoringConfig(): ScoringConfig {
  return cfg;
}
