import type { Game } from "@/engine/game";
import { trapDialogFocus } from "./focus";
import { requestNewGame } from "./new-game";
import { THEME_IDS, THEMES, isThemeId, themeOf } from "@/engine/theme";
import {
  DIFFICULTY_IDS,
  defaultDifficultyId,
  difficultyDef,
  difficultyOf,
  isDifficultyId,
} from "@/engine/difficulty";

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
      <fieldset class="settings-themes">
        <legend>Giao diện</legend>
        ${THEME_IDS.map(id => `
          <label class="theme-option">
            <input type="radio" name="visual-theme" value="${id}" ${themeOf(s) === id ? "checked" : ""}>
            <span class="theme-swatch" data-swatch="${id}" aria-hidden="true"></span>
            <span><strong>${THEMES[id].label}</strong><small>${THEMES[id].blurb}</small></span>
          </label>`).join("")}
      </fieldset>
      <label class="settings-difficulty">Độ khó (ván mới)
        <select data-difficulty aria-describedby="settings-difficulty-help">
          ${DIFFICULTY_IDS.map(
            (id) =>
              `<option value="${id}" ${id === (s.difficulty ?? defaultDifficultyId()) ? "selected" : ""}>${difficultyDef(id).label}</option>`,
          ).join("")}
        </select>
      </label>
      <p class="modal-note" id="settings-difficulty-help">${difficultyDef(s.difficulty ?? defaultDifficultyId()).blurb}</p>
      <p class="modal-note">Ván đang chơi: ${difficultyOf(game.save).label}. Đổi độ khó rồi bấm «Chơi lại từ đầu» để áp dụng.</p>
      <label>Giọng <input type="range" min="0" max="1" step="0.05" data-k="volVoice" value="${s.volVoice}" /></label>
      <label>Hiệu ứng âm thanh <input type="range" min="0" max="1" step="0.05" data-k="volSfx" value="${s.volSfx}" /></label>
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
  trapDialogFocus(modal);

  modal.querySelectorAll<HTMLInputElement>('[name="visual-theme"]').forEach(input => {
    input.addEventListener("change", () => {
      if (input.checked && isThemeId(input.value)) game.applySettingsPatch({ theme: input.value });
    });
  });
  modal.querySelectorAll<HTMLInputElement>("[data-k]").forEach((input) => {
    const apply = () => {
      const k = input.dataset.k as keyof typeof s;
      const val = input.type === "checkbox" ? input.checked : Number(input.value);
      game.applySettingsPatch({ [k]: val });
    };
    input.addEventListener("change", apply);
    input.addEventListener("input", apply);
  });
  modal.querySelector<HTMLSelectElement>("[data-difficulty]")?.addEventListener("change", (e) => {
    const v = (e.currentTarget as HTMLSelectElement).value;
    if (isDifficultyId(v)) {
      game.applySettingsPatch({ difficulty: v });
      modal.querySelector("#settings-difficulty-help")!.textContent = difficultyDef(v).blurb;
    }
  });
  modal.querySelector("[data-close]")?.addEventListener("click", () => {
    modal.remove();
    onClose();
    document.querySelector<HTMLButtonElement>('[data-title-settings], [data-hud="settings"]')?.focus();
  });
  modal.querySelector("[data-reset]")?.addEventListener("click", () => {
    requestNewGame(game, () => modal.remove());
  });
  (modal.querySelector("[data-close]") as HTMLButtonElement)?.focus();
}
