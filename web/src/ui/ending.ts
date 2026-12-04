import type { Game } from "@/engine/game";
import { BADGES, rankTitle } from "@/engine/badges";
import { SECRETS, secretsFound } from "@/engine/secrets";
import { escapeHtml } from "@/puzzles/content";
import { getDialogue } from "@/engine/scene-loader";
import ui from "@/data/ui-strings.json";
import { difficultyOf } from "@/engine/difficulty";
import { formatClock, isTimed, timeLeftMs } from "@/engine/clock";
import { sfx } from "@/engine/sfx";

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
  const stars = Number(game.save.flags.endStars ?? 0);
  game.persist();

  const timedOut = kind === "alarm" && Boolean(game.save.flags.timeout);
  const lines = [
    ...getDialogue(timedOut ? "ending_timeout" : (ENDING_DIALOGUE[game.save.stage] ?? "ending_win")),
    ...(kind === "win" && game.save.flags.dossier_solved ? getDialogue("ending_win_secret") : []),
    ...(kind === "police" && game.save.flags.dossier_solved ? getDialogue("ending_police_solved") : []),
  ];
  const diff = difficultyOf(game.save);
  const timeNote = isTimed(game.save)
    ? timedOut
      ? ", hết giờ"
      : `, còn ${formatClock(timeLeftMs(game.save))}`
    : "";
  const statNote = `${diff.label}${timeNote}, sai ${game.save.stats.fails}, gợi ý ${game.save.stats.hintsUsed}, bí mật ${secretsFound(game.save)}/${SECRETS.length}`;
  const starsHtml =
    kind === "win"
      ? `${ui.ending.stars}: <span class="ending-stars">${"★".repeat(stars)}${"☆".repeat(3 - stars)}</span>`
      : `${ui.ending.stars}: — (chỉ tính khi thoát)`;
  const fresh = new Set(String(game.save.flags.newBadges ?? "").split(",").filter(Boolean));
  const owned = new Set(game.save.badges ?? []);
  const badgeHtml = BADGES.map((b) => {
    const cls = fresh.has(b.id) ? "is-new" : owned.has(b.id) ? "is-owned" : "is-locked";
    const label = owned.has(b.id) ? b.name : "???";
    return `<li class="badge ${cls}" data-badge="${b.id}" title="${escapeHtml(b.desc)}">${escapeHtml(label)}</li>`;
  }).join("");
  let line = 0;

  const wrap = document.createElement("div");
  wrap.className = "ending-overlay";
  wrap.innerHTML = `
    <div class="ending-card">
      ${kind === "win" ? `<p class="ending-rank" data-ending-rank>${escapeHtml(rankTitle(game.save, stars))}</p>` : ""}
      <p class="ending-meta">${ui.ending.opened} ${game.save.endingsOpened.length}/3, ${starsHtml}</p>
      <p class="ending-meta ending-stats" data-ending-stats>${statNote}</p>
      <div class="ending-frames" data-frames></div>
      <p class="ending-line" data-line aria-live="polite"></p>
      <div class="ending-badges" data-ending-badges hidden>
        <p class="ending-badges-title">Huy hiệu ${owned.size}/${BADGES.length}${fresh.size ? `, mới +${fresh.size}` : ""}</p>
        <ul>${badgeHtml}</ul>
      </div>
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

  const frameCount = lines.length;
  const beatLabels = ["Tín hiệu", "Phản hồi", "Ngã rẽ", "Dư âm"];
  for (let i = 0; i < frameCount; i++) {
    const f = document.createElement("div");
    f.className = "ending-frame";
    f.dataset.i = String(i);
    f.textContent = beatLabels[Math.min(i, beatLabels.length - 1)];
    frames.append(f);
  }

  const paintLine = () => {
    const L = lines[line];
    if (!L) return;
    lineEl.innerHTML = `<strong>${L.speaker}</strong> — ${L.text}`;
    lineEl.classList.remove("is-line-enter");
    void (lineEl as HTMLElement).offsetWidth;
    lineEl.classList.add("is-line-enter");
    frames.querySelectorAll(".ending-frame").forEach((el, i) => {
      el.classList.toggle("is-active", i === Math.min(line, frameCount - 1));
    });
    // Kết luận phụ chỉ xuất hiện khi người chơi thực sự đối chiếu hồ sơ.
    if (kind === "win" && line >= lines.length - 1) {
      frames.querySelector(".ending-frame:last-child")!.textContent = game.save.flags.dossier_solved
        ? "0711: Đã làm rõ"
        : "0711: Chưa đủ bằng chứng";
    }
  };
  paintLine();

  const finishButtons = () => {
    btnNext.hidden = true;
    btnReplay.hidden = false;
    btnOther.hidden = false;
    btnHub.hidden = timedOut;
    wrap.querySelector<HTMLElement>("[data-ending-badges]")!.hidden = false;
  };

  btnNext.addEventListener("click", () => {
    sfx("click");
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
    game.overlay = null;
    game.activeDialogueId = null;
    game.notify();
    onDone();
  });
  btnHub.addEventListener("click", () => {
    game.overlay = null;
    game.runAction({ type: "goto", pageId: "page_office", stage: "office" });
    onDone();
  });

  return () => wrap.remove();
}
