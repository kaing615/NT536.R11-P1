/** Registry câu đố — Giai đoạn B điền directory / cctv / terminal / cables. */
export type PuzzleId = "directory_torn" | "cctv_timeline" | "terminal_password" | "cable_patch";

export function openPuzzleStub(id: PuzzleId, announce: (msg: string) => void): void {
  announce(`Câu đố ${id} — Giai đoạn B.`);
}
