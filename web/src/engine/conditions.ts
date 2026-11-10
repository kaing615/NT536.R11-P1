import type { Condition, SaveData, StageId } from "./types";

/** Kiểm tra điều kiện hiện/ẩn hotspot & bubble theo save. */
export function evalCondition(cond: Condition | undefined, save: SaveData): boolean {
  if (!cond) return true;
  if (cond.flagsAll) {
    for (const f of cond.flagsAll) {
      if (f === "hasSave") {
        if (!save.flags.hasSave) return false;
        continue;
      }
      if (!save.flags[f]) return false;
    }
  }
  if (cond.flagsNone) {
    for (const f of cond.flagsNone) {
      if (save.flags[f]) return false;
    }
  }
  if (cond.hasItems) {
    for (const id of cond.hasItems) {
      if (!save.inventory.includes(id)) return false;
    }
  }
  if (cond.unlockedIncludes) {
    for (const s of cond.unlockedIncludes) {
      if (!save.unlocked.includes(s as StageId)) return false;
    }
  }
  return true;
}
