import puzzlesJson from "@/data/puzzles.json";

export interface PaperPiece {
  id: string;
  lines: string[];
}

export interface CctvFrame {
  id: string;
  time: string;
  label: string;
  desc: string;
}

export interface CableDef {
  id: string;
  color: string;
  symbol: string;
  name: string;
}

export interface PuzzleContent {
  directory: { pieces: PaperPiece[]; decoy: PaperPiece; slots: string[] };
  cctv: { frames: CctvFrame[]; hideOrder: string[]; logFrame: string };
  terminal: { names: string[]; pin: string; pinLabel: string; lockAfterFails: number };
  cables: {
    left: CableDef[];
    ports: string[];
    answer: Record<string, string>;
    rules: string[];
  };
}

export const CONTENT = puzzlesJson as PuzzleContent;

/** Xáo trộn; nếu ra đúng thứ tự gốc thì xáo lại (tránh câu đố tự giải). */
export function shuffleNotIdentity<T>(arr: readonly T[], rand: () => number = Math.random): T[] {
  if (arr.length < 2) return [...arr];
  for (let attempt = 0; attempt < 20; attempt++) {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    if (copy.some((v, i) => v !== arr[i])) return copy;
  }
  return [...arr].reverse();
}

export function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}
