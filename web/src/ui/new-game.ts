import type { Game } from "@/engine/game";
import { loadSave } from "@/engine/save";

/** Confirm only the destructive UI action; internal game transitions stay synchronous. */
export function requestNewGame(game: Game, onStarted?: () => void): void {
  if (document.getElementById("new-game-confirm")) return;
  const saved = loadSave();
  const start = () => {
    onStarted?.();
    game.startNewGame();
  };
  if (!saved || saved.stage === "title") {
    start();
    return;
  }
  const trigger = document.activeElement as HTMLElement | null;
  const dialog = document.createElement("dialog");
  dialog.id = "new-game-confirm";
  dialog.className = "confirm-sheet";
  dialog.setAttribute("aria-labelledby", "new-game-title");
  dialog.setAttribute("aria-describedby", "new-game-description");
  dialog.innerHTML = `
    <h2 id="new-game-title">Bắt đầu một hồ sơ mới?</h2>
    <p id="new-game-description">Tiến trình của ván đang chơi sẽ bị xóa. Kỷ lục và huy hiệu của bạn vẫn được giữ.</p>
    <form method="dialog" class="modal-actions">
      <button type="submit" class="btn btn-primary" value="cancel" data-keep-game autofocus>Giữ ván đang chơi</button>
      <button type="submit" class="btn" value="new" data-confirm-new>Chơi ván mới</button>
    </form>
  `;
  dialog.addEventListener("keydown", event => {
    if (event.key === "Escape") event.stopPropagation();
  });
  dialog.addEventListener("close", () => {
    const confirmed = dialog.returnValue === "new";
    dialog.remove();
    if (confirmed) start();
    else trigger?.focus({ preventScroll: true });
  }, { once: true });
  document.body.append(dialog);
  dialog.showModal();
}
