import type { SaveData } from "./types";

/** Sổ tay 3 chữ số — người chơi tự ghi, không auto-fill mật mã. */
export function getNotebookDigits(save: SaveData): [string, string, string] {
  const a = String(save.flags.noteA ?? "");
  const b = String(save.flags.noteB ?? "");
  const c = String(save.flags.noteC ?? "");
  return [a, b, c];
}

export function setNotebookDigit(save: SaveData, index: 0 | 1 | 2, value: string): void {
  const v = value.replace(/\D/g, "").slice(0, 1);
  const key = index === 0 ? "noteA" : index === 1 ? "noteB" : "noteC";
  save.flags[key] = v;
}
