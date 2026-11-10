import type { SaveData, ScoringConfig } from "./types";
import scoringJson from "@/data/scoring.json";

const cfg = scoringJson as ScoringConfig;

/** Công thức sao 1–3 — chỉnh trong src/data/scoring.json. */
export function computeStars(save: SaveData, now = Date.now()): number {
  const elapsedMin = (save.stats.elapsedMs + (now - save.stats.startedAt)) / 60000;
  let score = cfg.baseStars;
  score -= save.stats.hintsUsed * cfg.penalties.hintUsed;
  score -= save.stats.fails * cfg.penalties.fail;
  score -= save.stats.skips * cfg.penalties.skip;
  score -= elapsedMin / cfg.penalties.perMinutes;
  if (score >= cfg.thresholds.three) return 3;
  if (score >= cfg.thresholds.two) return 2;
  return 1;
}

export function getScoringConfig(): ScoringConfig {
  return cfg;
}
