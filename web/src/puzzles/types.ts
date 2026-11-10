import type { SaveData } from "@/engine/types";

export type PuzzleId =
  | "directory_torn"
  | "cctv_timeline"
  | "terminal_password"
  | "cable_patch";

export interface PuzzleContext {
  save: SaveData;
  root: HTMLElement;
  announce: (msg: string) => void;
  onComplete: (puzzleId: PuzzleId) => void;
  onClose: () => void;
  onFail: () => void;
  onSkip: () => void;
  onHintUsed: () => void;
}

export interface PuzzleModule {
  id: PuzzleId;
  title: string;
  /** Gắn UI vào root, trả về dispose */
  mount(ctx: PuzzleContext): () => void;
  /** Kiểm tra thắng từ save (đã xong trước đó) */
  isComplete(save: SaveData): boolean;
}
