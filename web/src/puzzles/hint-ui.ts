import { hintsRemaining, useNextHint } from "@/engine/hint";
import { formatPenalty, penalize } from "@/engine/clock";
import { difficultyOf } from "@/engine/difficulty";
import { sfx } from "@/engine/sfx";
import type { PuzzleContext } from "./types";
import type { PuzzleId } from "./types";
import ui from "@/data/ui-strings.json";

/** Thanh gợi ý theo độ khó + bỏ qua chung cho mọi câu đố. */
export function mountHintBar(
  host: HTMLElement,
  puzzleId: PuzzleId,
  ctx: PuzzleContext,
): { highlightIds: () => string[] } {
  const bar = document.createElement("div");
  bar.className = "puzzle-hint-bar";
  const status = document.createElement("p");
  status.className = "puzzle-hint-text";
  status.setAttribute("aria-live", "polite");
  const btnHint = document.createElement("button");
  btnHint.type = "button";
  btnHint.className = "btn";
  btnHint.dataset.hint = "1";
  const btnSkip = document.createElement("button");
  btnSkip.type = "button";
  btnSkip.className = "btn";
  btnSkip.textContent = ui.puzzle.skip;
  btnSkip.hidden = true;

  const refresh = () => {
    const left = hintsRemaining(ctx.save, puzzleId);
    const cost = difficultyOf(ctx.save).hintPenaltyMs;
    const costLabel = cost > 0 ? ` · −${formatPenalty(cost)}` : "";
    btnHint.textContent = `${ui.puzzle.hint} (${left})${left > 0 ? costLabel : ""}`;
    btnHint.disabled = left === 0;
    const used = Number(ctx.save.flags[`hintUsed_${puzzleId}`] ?? 0);
    const stuck = used >= 3 || Number(ctx.save.flags[`fails_${puzzleId}`] ?? 0) >= 3;
    btnSkip.hidden = !(difficultyOf(ctx.save).allowSkip && stuck);
  };
  refresh();

  btnHint.addEventListener("click", () => {
    const text = useNextHint(ctx.save, puzzleId);
    if (!text) return;
    status.textContent = text;
    ctx.onHintUsed();
    refresh();
  });

  btnSkip.addEventListener("click", () => {
    ctx.save.stats.skips += 1;
    ctx.save.flags[`skipped_${puzzleId}`] = true;
    ctx.onSkip();
  });

  bar.append(btnHint, btnSkip, status);
  host.append(bar);

  // Bỏ qua có thể mở sau khi sai đủ lần — kiểm tra lại mỗi lần ghi nhận sai
  host.addEventListener("orion:fail", refresh);

  return {
    highlightIds: () => String(ctx.save.flags.hintHighlight ?? "").split(",").filter(Boolean),
  };
}

export function recordFail(ctx: PuzzleContext, puzzleId: PuzzleId, host?: Element | null): void {
  const k = `fails_${puzzleId}`;
  const n = Number(ctx.save.flags[k] ?? 0) + 1;
  ctx.save.flags[k] = n;
  ctx.save.stats.fails += 1;
  if (n >= 3) ctx.save.flags[`fail3_${puzzleId}`] = true;
  penalize(ctx.save, "wrong");
  sfx(puzzleId === "cable_patch" ? "spark" : "wrong");
  host?.dispatchEvent(new Event("orion:fail"));
  ctx.onFail();
}
