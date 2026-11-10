import type { PuzzleId, PuzzleModule } from "./types";
import { directoryPuzzle } from "./directory";
import { cctvPuzzle } from "./cctv";
import { terminalPuzzle } from "./terminal";
import { cablesPuzzle } from "./cables";

export type { PuzzleId, PuzzleModule, PuzzleContext } from "./types";

const REGISTRY: Record<PuzzleId, PuzzleModule> = {
  directory_torn: directoryPuzzle,
  cctv_timeline: cctvPuzzle,
  terminal_password: terminalPuzzle,
  cable_patch: cablesPuzzle,
};

export function getPuzzle(id: string): PuzzleModule | null {
  return (REGISTRY as Record<string, PuzzleModule>)[id] ?? null;
}

export function allPuzzles(): PuzzleModule[] {
  return Object.values(REGISTRY);
}

/** Áp dụng hiệu ứng bỏ qua: đánh dấu complete + flags mở khóa tương ứng. */
export function applySkipRewards(puzzleId: PuzzleId, flags: Record<string, boolean | number | string>): void {
  switch (puzzleId) {
    case "directory_torn":
      flags.directory_complete = true;
      flags.phone_101 = true;
      flags.got_scrap_a = true;
      flags.got_scrap_b = true;
      flags.got_scrap_c = true;
      break;
    case "cctv_timeline":
      flags.cctv_complete = true;
      flags.got_cassette = true;
      flags.phone_101 = true;
      break;
    case "terminal_password":
      flags.terminal_complete = true;
      flags.phone_102 = true;
      break;
    case "cable_patch":
      flags.cables_complete = true;
      flags.phone_103 = true;
      break;
  }
}

/** @deprecated stub Phase A */
export function openPuzzleStub(id: PuzzleId, announce: (msg: string) => void): void {
  announce(`Câu đố ${id}`);
}
