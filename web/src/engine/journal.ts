import type { SaveData } from "./types";

/** Nhật ký manh mối trong Sổ tay — chỉ ghi lại điều người chơi đã thấy/nghe, không ghi đáp án cửa. */
const ORDER = [
  "cctv",
  "rack",
  "call101",
  "call102",
  "call103",
  "secret_plant",
  "secret_drawer",
  "secret_box",
] as const;
export type JournalKey = (typeof ORDER)[number];

export function addJournal(save: SaveData, key: JournalKey, text: string): void {
  save.flags[`journal_${key}`] = text;
}

export function listJournal(save: SaveData): string[] {
  return ORDER.map((k) => save.flags[`journal_${k}`])
    .filter((v): v is string => typeof v === "string" && v.length > 0);
}
