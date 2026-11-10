import type { SaveData } from "./types";
import { getHints } from "./scene-loader";

export function hintsRemaining(save: SaveData, puzzleId: string): number {
  const def = getHints().puzzles[puzzleId];
  if (!def) return 0;
  const used = Number(save.flags[`hintUsed_${puzzleId}`] ?? 0);
  return Math.max(0, def.tiers.length - used);
}

export function useNextHint(save: SaveData, puzzleId: string): string | null {
  const def = getHints().puzzles[puzzleId];
  if (!def) return null;
  const used = Number(save.flags[`hintUsed_${puzzleId}`] ?? 0);
  if (used >= def.tiers.length) return null;
  const tier = def.tiers[used];
  save.flags[`hintUsed_${puzzleId}`] = used + 1;
  save.stats.hintsUsed += 1;
  if (tier.highlightHotspots?.length) {
    save.flags.hintHighlight = tier.highlightHotspots.join(",");
  }
  return tier.text;
}
