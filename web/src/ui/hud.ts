import type { Game } from "@/engine/game";
import { listItems } from "@/engine/inventory";
import { getNotebookDigits, setNotebookDigit } from "@/engine/notebook";
import { hintsRemaining, useNextHint } from "@/engine/hint";
import { formatClock, formatPenalty, isTimed, patrolClock, timeLeftMs } from "@/engine/clock";
import { difficultyOf } from "@/engine/difficulty";
import { listJournal } from "@/engine/journal";
import { SECRETS, secretsFound } from "@/engine/secrets";
import { escapeHtml } from "@/puzzles/content";
import { showToast } from "./toast";
import { investigationStep } from "@/engine/investigation";
import { mountDossier } from "./dossier";
import { sfx } from "@/engine/sfx";

let lastHudState = { inv: -1, journal: -1, objective: "" };

export function clockClass(leftMs: number): string {
  if (!Number.isFinite(leftMs)) return "";
  if (leftMs <= 60_000) return "is-critical";
  if (leftMs <= 5 * 60_000) return "is-low";
  return "";
}

/** Cập nhật đồng hồ HUD tại chỗ (không render lại cả HUD). */
export function updateHudClock(mount: HTMLElement, leftMs: number): void {
  const chip = mount.querySelector<HTMLElement>("[data-clock]");
  const time = mount.querySelector<HTMLElement>("[data-clock-time]");
  if (!chip || !time) return;
  time.textContent = formatClock(leftMs);
  chip.classList.remove("is-low", "is-critical");
  const cls = clockClass(leftMs);
  if (cls) chip.classList.add(cls);
}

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

  const timed = isTimed(save);
  const left = timeLeftMs(save);
  const journal = listJournal(save);
  const diff = difficultyOf(save);
  const chapter = investigationStep(save);
  const hasUnheardCall = Boolean(
    (save.flags.phone_101 && !save.flags.heard101) ||
      (save.flags.phone_102 && !save.flags.heard102) ||
      (save.flags.phone_103 && !save.flags.heard103),
  );
  const hintCost =
    diff.hintPenaltyMs > 0 && hintsLeft > 0 ? `, −${formatPenalty(diff.hintPenaltyMs)}` : "";

  mount.innerHTML = `
    <div class="investigation-bar"><div class="chapter-number">${chapter.chapter}<span>/ 05</span></div><div class="chapter-copy"><span class="eyebrow">${escapeHtml(game.getPage()?.title ?? "Tầng 7")}</span><strong>${chapter.name}</strong><p><span class="objective-label">Làm tiếp: </span>${chapter.objective}</p></div><div class="chapter-progress" aria-label="Chương ${chapter.chapter} trên 5">${[1, 2, 3, 4, 5].map(n => `<i class="${n <= Number(chapter.chapter) ? "is-active" : ""}"></i>`).join("")}</div></div>
    <div class="hud" role="toolbar" aria-label="HUD game">
      <span class="hud-clock ${clockClass(left)}" data-clock role="timer" aria-label="Thời gian trước tuần tra"
        title="${timed ? `Bảo vệ tuần tra lúc ${patrolClock(save)}, ${diff.label}` : diff.label}">
        <span class="hud-clock-label">${timed ? "Tuần tra" : diff.label}</span>
        <span class="hud-clock-time" data-clock-time>${timed ? formatClock(left) : "∞"}</span>
      </span>
      <div class="hud-investigation" role="group" aria-label="Vật dụng điều tra">
      <button type="button" class="hud-btn" data-hud="inv" aria-expanded="false" aria-controls="hud-inv">
        Túi đồ (${items.length})
      </button>
      <button type="button" class="hud-btn" data-hud="note" aria-expanded="false" aria-controls="hud-note">
        Hồ sơ
      </button>
      <button type="button" class="hud-btn${hasUnheardCall ? " is-calling" : ""}" data-hud="phone" title="Gọi các máy nội bộ">
        Điện thoại
      </button>
      </div>
      <div class="hud-tools" role="group" aria-label="Hỗ trợ chơi">
      <button type="button" class="hud-btn" data-hud="hint">
        Gợi ý (${hintsLeft})${hintCost}
      </button>
      <button type="button" class="hud-btn" data-hud="settings">Cài đặt</button>
      <button type="button" class="hud-btn hud-look" data-hud="look" aria-pressed="${document.documentElement.dataset.observing === "1"}">Quan sát</button>
      </div>
    </div>
    <div id="hud-inv" class="hud-panel" hidden>
      <div class="hud-panel-head"><h2>Vật chứng mang theo</h2><button type="button" class="btn" data-panel-close>Đóng</button></div>
      <ul class="inv-list">
        ${
          items.length
            ? items
                .map(
                  (it) =>
                    `<li><button type="button" class="inv-item" data-item="${it.id}"><img src="${it.icon}" alt="" width="40" height="40"/><span>${it.name}</span></button></li>`,
                )
                .join("")
            : "<li class='empty-inventory'>Chưa có vật chứng. Quan sát bàn làm việc và những đồ vật trong phòng.</li>"
        }
      </ul>
      <p class="inv-desc" data-inv-desc>Chọn vật phẩm để xem.</p>
    </div>
    <div id="hud-note" class="hud-panel" hidden>
      <div class="hud-panel-head"><div><span class="eyebrow">ORION / HỒ SƠ ĐIỀU TRA</span><h2>Những điều đã biết</h2></div><button type="button" class="btn" data-panel-close>Đóng</button></div>
      <p>Ghi lại chữ số nghe được ở mỗi số máy. Ghép 3 chữ số theo thứ tự dưới đây để mở cửa.</p>
      <div class="note-digits">
        <label>Máy 101<input maxlength="1" inputmode="numeric" data-note="0" value="${a}" /></label>
        <label>Máy 102<input maxlength="1" inputmode="numeric" data-note="1" value="${b}" /></label>
        <label>Máy 103<input maxlength="1" inputmode="numeric" data-note="2" value="${c}" /></label>
      </div>
      <h3 class="note-journal-title">Nhật ký <span class="note-secrets" data-secrets>Hồ sơ «M.» ${secretsFound(save)}/${SECRETS.length}</span></h3>
      ${
        journal.length
          ? `<ul class="note-journal">${journal.map((j) => `<li>${escapeHtml(j)}</li>`).join("")}</ul>`
          : `<p class="note-journal-empty">Chưa ghi gì.</p>`
      }
      <section class="dossier" data-dossier></section>
    </div>
  `;

  const inv = mount.querySelector<HTMLElement>("#hud-inv")!;
  const note = mount.querySelector<HTMLElement>("#hud-note")!;
  mountDossier(mount.querySelector<HTMLElement>("[data-dossier]")!, game);
  if (lastHudState.inv >= 0 && items.length > lastHudState.inv) {
    mount.querySelector('[data-hud="inv"]')?.classList.add("is-ping");
  }
  if (lastHudState.journal >= 0 && journal.length > lastHudState.journal) {
    mount.querySelector('[data-hud="note"]')?.classList.add("is-ping");
  }
  if (lastHudState.objective && lastHudState.objective !== chapter.objective) {
    mount.querySelector(".chapter-copy")?.classList.add("is-updated");
    mount.querySelector(".chapter-number")?.classList.add("is-updated");
  }
  lastHudState = { inv: items.length, journal: journal.length, objective: chapter.objective };
  const closePanels = () => {
    inv.hidden = true;
    note.hidden = true;
    mount.querySelectorAll("[aria-expanded]").forEach(b => b.setAttribute("aria-expanded", "false"));
  };
  mount.querySelectorAll("[data-panel-close]").forEach(b => b.addEventListener("click", () => {
    const target = b.closest("#hud-inv") ? "inv" : "note";
    closePanels();
    mount.querySelector<HTMLButtonElement>(`[data-hud="${target}"]`)?.focus();
  }));
  for (const panel of [inv, note]) panel.addEventListener("keydown", event => {
    if (event.key === "Escape") {
      event.stopPropagation();
      closePanels();
      mount.querySelector<HTMLButtonElement>(`[data-hud="${panel === inv ? "inv" : "note"}"]`)?.focus();
    }
  });
  mount.querySelector('[data-hud="look"]')?.addEventListener("click", (event) => {
    sfx("click");
    const on = document.documentElement.dataset.observing !== "1";
    document.documentElement.dataset.observing = on ? "1" : "0";
    (event.currentTarget as HTMLElement).setAttribute("aria-pressed", String(on));
  });

  mount.querySelector('[data-hud="inv"]')?.addEventListener("click", (e) => {
    const btn = e.currentTarget as HTMLButtonElement;
    const open = inv.hidden;
    sfx(open ? "paper" : "click");
    closePanels();
    inv.hidden = !open;
    note.hidden = true;
    btn.setAttribute("aria-expanded", open ? "true" : "false");
    if (open) inv.querySelector<HTMLButtonElement>("[data-panel-close]")?.focus();
  });
  mount.querySelector('[data-hud="note"]')?.addEventListener("click", (e) => {
    const btn = e.currentTarget as HTMLButtonElement;
    const open = note.hidden;
    sfx(open ? "paper" : "click");
    closePanels();
    note.hidden = !open;
    inv.hidden = true;
    btn.setAttribute("aria-expanded", open ? "true" : "false");
    if (open) note.querySelector<HTMLButtonElement>("[data-panel-close]")?.focus();
  });
  mount.querySelector('[data-hud="phone"]')?.addEventListener("click", () => {
    game.openPhone();
  });
  mount.querySelector('[data-hud="hint"]')?.addEventListener("click", () => {
    const text = useNextHint(game.save, puzzleId);
    game.announce(text ?? "Hết gợi ý cho câu đố này");
    showToast(text ?? "Hết gợi ý cho câu đố này");
    game.persist();
    renderHud(mount, game, openSettings);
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
