/**
 * Máy trạng thái tiến trình game (≤300 dòng).
 * title → intro → office → guard → archive → hacker → door → endings
 */
import type { SaveData, StageId } from "./types";
import { unlockStage } from "./save";

/** Thứ tự hub / nhánh chính */
const FLOW: StageId[] = [
  "title",
  "intro",
  "office",
  "guard",
  "archive",
  "hacker",
  "door",
];

/** Điều kiện mở khóa màn (Giai đoạn A: intro→office luôn; màn sau chờ flag Phase B). */
const UNLOCK_REQ: Partial<Record<StageId, string[]>> = {
  office: [],
  guard: ["directory_complete"],
  archive: ["cctv_complete"],
  hacker: ["terminal_complete"],
  door: ["cables_complete"],
};

export function canEnterStage(save: SaveData, stage: StageId): boolean {
  if (stage === "title" || stage === "intro") return true;
  if (stage.startsWith("ending_")) return true;
  const req = UNLOCK_REQ[stage];
  if (!req) return save.unlocked.includes(stage);
  return req.every((f) => Boolean(save.flags[f]));
}

export function goToStage(save: SaveData, stage: StageId, pageId: string): boolean {
  // office mở sau intro; các màn sau theo flag Phase B
  if (stage === "office") {
    if (!save.unlocked.includes("intro") && !save.unlocked.includes("office")) {
      return false;
    }
  } else if (!canEnterStage(save, stage)) {
    return false;
  }
  save.stage = stage;
  save.pageId = pageId;
  save.lineIndex = 0;
  unlockStage(save, stage);
  if (!save.seenPages.includes(pageId)) save.seenPages.push(pageId);
  return true;
}

/** Quay lại hub văn phòng */
export function returnToHub(save: SaveData): void {
  goToStage(save, "office", "page_office");
}

export function finishIntro(save: SaveData): void {
  unlockStage(save, "intro");
  unlockStage(save, "office");
  goToStage(save, "office", "page_office");
}

export function openEnding(
  save: SaveData,
  kind: "win" | "alarm" | "police",
): StageId {
  const stage: StageId =
    kind === "win" ? "ending_win" : kind === "alarm" ? "ending_alarm" : "ending_police";
  if (!save.endingsOpened.includes(kind)) save.endingsOpened.push(kind);
  unlockStage(save, stage);
  save.stage = stage;
  save.pageId = `page_${stage}`;
  return stage;
}

export function stageOrder(): StageId[] {
  return [...FLOW];
}
