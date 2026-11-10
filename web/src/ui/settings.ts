import type { Game } from "@/engine/game";

export function openSettingsModal(game: Game, onClose: () => void): void {
  const existing = document.getElementById("settings-modal");
  existing?.remove();
  const s = game.save.settings;
  const modal = document.createElement("div");
  modal.id = "settings-modal";
  modal.className = "modal";
  modal.setAttribute("role", "dialog");
  modal.setAttribute("aria-modal", "true");
  modal.setAttribute("aria-labelledby", "settings-title");
  modal.innerHTML = `
    <div class="modal-card">
      <h2 id="settings-title">Cài đặt</h2>
      <label>Giọng <input type="range" min="0" max="1" step="0.05" data-k="volVoice" value="${s.volVoice}" /></label>
      <label>SFX <input type="range" min="0" max="1" step="0.05" data-k="volSfx" value="${s.volSfx}" /></label>
      <label>Nhạc <input type="range" min="0" max="1" step="0.05" data-k="volMusic" value="${s.volMusic}" /></label>
      <label><input type="checkbox" data-k="subtitles" ${s.subtitles ? "checked" : ""}/> Phụ đề</label>
      <label>Cỡ chữ <input type="range" min="0.85" max="1.4" step="0.05" data-k="fontScale" value="${s.fontScale}" /></label>
      <label><input type="checkbox" data-k="reducedMotion" ${s.reducedMotion ? "checked" : ""}/> Giảm chuyển động</label>
      <label><input type="checkbox" data-k="highContrast" ${s.highContrast ? "checked" : ""}/> Độ tương phản cao</label>
      <label><input type="checkbox" data-k="allowFlash" ${s.allowFlash ? "checked" : ""}/> Cho phép nhấp nháy nhẹ</label>
      <label><input type="checkbox" data-k="autoAdvance" ${s.autoAdvance ? "checked" : ""}/> Tự động thoại</label>
      <label><input type="checkbox" data-k="skipSeen" ${s.skipSeen ? "checked" : ""}/> Bỏ qua cảnh đã xem</label>
      <div class="modal-actions">
        <button type="button" class="btn" data-close>Đóng</button>
        <button type="button" class="btn btn-danger" data-reset>Chơi lại từ đầu</button>
      </div>
    </div>
  `;
  document.body.append(modal);

  modal.querySelectorAll<HTMLInputElement>("[data-k]").forEach((input) => {
    const apply = () => {
      const k = input.dataset.k as keyof typeof s;
      const val = input.type === "checkbox" ? input.checked : Number(input.value);
      game.applySettingsPatch({ [k]: val });
    };
    input.addEventListener("change", apply);
    input.addEventListener("input", apply);
  });
  modal.querySelector("[data-close]")?.addEventListener("click", () => {
    modal.remove();
    onClose();
  });
  modal.querySelector("[data-reset]")?.addEventListener("click", () => {
    modal.remove();
    game.startNewGame();
    onClose();
  });
  (modal.querySelector("[data-close]") as HTMLButtonElement)?.focus();
}
