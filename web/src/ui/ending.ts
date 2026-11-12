import type { Game } from "@/engine/game";
import { computeStars } from "@/engine/scoring";
import { getDialogue } from "@/engine/scene-loader";
import ui from "@/data/ui-strings.json";
import { difficultyOf } from "@/engine/difficulty";
import { formatClock, isTimed, timeLeftMs } from "@/engine/clock";

const ENDING_DIALOGUE: Record<string, string> = {
  ending_win: "ending_win",
  ending_alarm: "ending_alarm",
  ending_police: "ending_police",
};

/** Overlay kết thúc: khung thoại, sao, Chơi lại / Thử kết thúc khác. */
export function mountEndingOverlay(root: HTMLElement, game: Game, onDone: () => void): () => void {
  const kind =
    game.save.stage === "ending_win"
      ? "win"
      : game.save.stage === "ending_alarm"
        ? "alarm"
        : "police";
  const stars = computeStars(game.save);
  if (stars > game.save.bestStars) game.save.bestStars = stars;
  game.persist();

  const timedOut = kind === "alarm" && Boolean(game.save.flags.timeout);
  const lines = getDialogue(
    timedOut ? "ending_timeout" : (ENDING_DIALOGUE[game.save.stage] ?? "ending_win"),
  );
  const diff = difficultyOf(game.save);
  const timeNote = isTimed(game.save)
    ? timedOut
      ? " · hết giờ"
      : ` · còn ${formatClock(timeLeftMs(game.save))}`
    : "";
  const statNote = `${diff.label}${timeNote} · sai ${game.save.stats.fails} · gợi ý ${game.save.stats.hintsUsed}`;
  let line = 0;

  const wrap = document.createElement("div");
  wrap.className = "ending-overlay";
  wrap.innerHTML = `
    <div class="ending-card">
      <p class="ending-meta">${ui.ending.opened} ${game.save.endingsOpened.length}/3 · ${ui.ending.stars}: ${"★".repeat(stars)}${"☆".repeat(3 - stars)}</p>
      <p class="ending-meta ending-stats" data-ending-stats>${statNote}</p>
      <div class="ending-frames" data-frames></div>
      <p class="ending-line" data-line aria-live="polite"></p>
      <div class="ending-actions">
        <button type="button" class="btn" data-next>Tiếp</button>
        <button type="button" class="btn btn-primary" data-replay hidden>${ui.ending.replay}</button>
        <button type="button" class="btn" data-other hidden>${ui.ending.tryOther}</button>
        <button type="button" class="btn" data-hub hidden>${ui.ending.hub}</button>
      </div>
    </div>
  `;
  root.append(wrap);

  const frames = wrap.querySelector("[data-frames]")!;
  const lineEl = wrap.querySelector("[data-line]")!;
  const btnNext = wrap.querySelector<HTMLButtonElement>("[data-next]")!;
  const btnReplay = wrap.querySelector<HTMLButtonElement>("[data-replay]")!;
  const btnOther = wrap.querySelector<HTMLButtonElement>("[data-other]")!;
  const btnHub = wrap.querySelector<HTMLButtonElement>("[data-hub]")!;

  // 3–4 khung placeholder
  const frameCount = kind === "win" ? 4 : 3;
  for (let i = 0; i < frameCount; i++) {
    const f = document.createElement("div");
    f.className = "ending-frame";
    f.dataset.i = String(i);
    f.textContent = `Khung ${i + 1}`;
    frames.append(f);
  }

  const paintLine = () => {
    const L = lines[line];
    if (!L) return;
    lineEl.innerHTML = `<strong>${L.speaker}</strong> — ${L.text}`;
    frames.querySelectorAll(".ending-frame").forEach((el, i) => {
      el.classList.toggle("is-active", i === Math.min(line, frameCount - 1));
    });
    // KẾT 1 khung cuối: điện thoại bàn reo
    if (kind === "win" && line >= lines.length - 1) {
      frames.querySelector(".ending-frame:last-child")!.textContent = "☎ Điện thoại bàn reo…";
    }
  };
  paintLine();

  const finishButtons = () => {
    btnNext.hidden = true;
    btnReplay.hidden = false;
    btnOther.hidden = false;
    btnHub.hidden = timedOut;
  };

  btnNext.addEventListener("click", () => {
    if (line < lines.length - 1) {
      line += 1;
      paintLine();
      if (line >= lines.length - 1) finishButtons();
    } else {
      finishButtons();
    }
  });

  btnReplay.addEventListener("click", () => {
    game.startNewGame();
    onDone();
  });
  btnOther.addEventListener("click", () => {
    // Quay title để thử nhánh khác (giữ endingsOpened)
    game.allowPersist = false;
    const endings = [...game.save.endingsOpened];
    const best = game.save.bestStars;
    const settings = { ...game.save.settings };
    game.save.stage = "title";
    game.save.pageId = "page_title";
    game.save.endingsOpened = endings;
    game.save.bestStars = best;
    game.save.settings = settings;
    game.save.flags.hasSave = true;
    game.activeDialogueId = null;
    game.notify();
    onDone();
  });
  btnHub.addEventListener("click", () => {
    game.runAction({ type: "goto", pageId: "page_office", stage: "office" });
    onDone();
  });

  return () => wrap.remove();
}
