import type { Game } from "@/engine/game";
import { listItems } from "@/engine/inventory";
import { getNotebookDigits, setNotebookDigit } from "@/engine/notebook";
import { hintsRemaining, useNextHint } from "@/engine/hint";

function activeHintPuzzle(game: Game): string {
  if (game.activePuzzleId) return game.activePuzzleId;
  if (!game.save.flags.directory_complete) return "directory_torn";
  if (!game.save.flags.cctv_complete) return "cctv_timeline";
  if (!game.save.flags.terminal_complete) return "terminal_password";
  if (!game.save.flags.cables_complete) return "cable_patch";
  return "directory_torn";
}

export function renderHud(mount: HTMLElement, game: Game, openSettings: () => void): void {
  const save = game.save;
  const items = listItems(save);
  const [a, b, c] = getNotebookDigits(save);
  const puzzleId = activeHintPuzzle(game);
  const hintsLeft = hintsRemaining(save, puzzleId);

  mount.innerHTML = `
    <div class="hud" role="toolbar" aria-label="HUD game">
      <button type="button" class="hud-btn" data-hud="inv" aria-expanded="false" aria-controls="hud-inv">
        Túi đồ (${items.length})
      </button>
      <button type="button" class="hud-btn" data-hud="note" aria-expanded="false" aria-controls="hud-note">
        Sổ tay
      </button>
      <button type="button" class="hud-btn" data-hud="phone" title="Nghe thử local">
        Điện thoại
      </button>
      <button type="button" class="hud-btn" data-hud="hint">
        Gợi ý (${hintsLeft})
      </button>
      <button type="button" class="hud-btn" data-hud="settings">Cài đặt</button>
    </div>
    <div id="hud-inv" class="hud-panel" hidden>
      <h2>Túi đồ</h2>
      <ul class="inv-list">
        ${
          items.length
            ? items
                .map(
                  (it) =>
                    `<li><button type="button" class="inv-item" data-item="${it.id}"><img src="${it.icon}" alt="" width="40" height="40"/><span>${it.name}</span></button></li>`,
                )
                .join("")
            : "<li>Trống</li>"
        }
      </ul>
      <p class="inv-desc" data-inv-desc>Chọn vật phẩm để xem.</p>
    </div>
    <div id="hud-note" class="hud-panel" hidden>
      <h2>Sổ tay manh mối</h2>
      <p>Tự ghi 3 chữ số — game không điền hộ.</p>
      <div class="note-digits">
        <label>1<input maxlength="1" inputmode="numeric" data-note="0" value="${a}" /></label>
        <label>2<input maxlength="1" inputmode="numeric" data-note="1" value="${b}" /></label>
        <label>3<input maxlength="1" inputmode="numeric" data-note="2" value="${c}" /></label>
      </div>
    </div>
  `;

  const inv = mount.querySelector<HTMLElement>("#hud-inv")!;
  const note = mount.querySelector<HTMLElement>("#hud-note")!;

  mount.querySelector('[data-hud="inv"]')?.addEventListener("click", (e) => {
    const btn = e.currentTarget as HTMLButtonElement;
    const open = inv.hidden;
    inv.hidden = !open;
    note.hidden = true;
    btn.setAttribute("aria-expanded", open ? "true" : "false");
  });
  mount.querySelector('[data-hud="note"]')?.addEventListener("click", (e) => {
    const btn = e.currentTarget as HTMLButtonElement;
    const open = note.hidden;
    note.hidden = !open;
    inv.hidden = true;
    btn.setAttribute("aria-expanded", open ? "true" : "false");
  });
  mount.querySelector('[data-hud="phone"]')?.addEventListener("click", () => {
    game.openPhone();
  });
  mount.querySelector('[data-hud="hint"]')?.addEventListener("click", () => {
    const text = useNextHint(game.save, puzzleId);
    game.announce(text ?? "Hết gợi ý cho câu đố này");
    game.notify();
  });
  mount.querySelector('[data-hud="settings"]')?.addEventListener("click", openSettings);

  mount.querySelectorAll<HTMLInputElement>("[data-note]").forEach((input) => {
    input.addEventListener("input", () => {
      const idx = Number(input.dataset.note) as 0 | 1 | 2;
      setNotebookDigit(game.save, idx, input.value);
      game.persist();
    });
  });

  mount.querySelectorAll<HTMLButtonElement>("[data-item]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const it = items.find((x) => x.id === btn.dataset.item);
      const desc = mount.querySelector("[data-inv-desc]");
      if (desc && it) desc.textContent = `${it.name}: ${it.description}`;
      // Mở bàn ghép nếu chọn scrap khi đủ 3
      if (it && it.id.startsWith("scrap_") && game.save.flags.scraps_ready && !game.save.flags.directory_complete) {
        game.openPuzzle("directory_torn");
      }
    });
  });
}
