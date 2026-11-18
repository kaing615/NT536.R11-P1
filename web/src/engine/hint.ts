import type { SaveData } from "./types";
import { getHints } from "./scene-loader";
import { difficultyOf } from "./difficulty";
import { penalize } from "./clock";

/** Số cấp gợi ý được dùng cho câu đố này theo độ khó. */
export function hintLimit(save: SaveData, puzzleId: string): number {
  const def = getHints().puzzles[puzzleId];
  if (!def) return 0;
  return Math.min(def.tiers.length, difficultyOf(save).hintTiers);
}

export function hintsRemaining(save: SaveData, puzzleId: string): number {
  const used = Number(save.flags[`hintUsed_${puzzleId}`] ?? 0);
  return Math.max(0, hintLimit(save, puzzleId) - used);
}

export function useNextHint(save: SaveData, puzzleId: string): string | null {
  const def = getHints().puzzles[puzzleId];
  if (!def) return null;
  const used = Number(save.flags[`hintUsed_${puzzleId}`] ?? 0);
  if (used >= hintLimit(save, puzzleId)) return null;
  const tier = def.tiers[used];
  save.flags[`hintUsed_${puzzleId}`] = used + 1;
  save.stats.hintsUsed += 1;
  if (tier.highlightHotspots?.length) {
    save.flags.hintHighlight = tier.highlightHotspots.join(",");
  }
  penalize(save, "hint");
  return tier.text;
}
