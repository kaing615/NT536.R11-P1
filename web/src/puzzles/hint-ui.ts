import { getHints } from "@/engine/scene-loader";
import type { PuzzleContext } from "./types";
import type { PuzzleId } from "./types";
import ui from "@/data/ui-strings.json";

/** Thanh gợi ý 3 cấp + bỏ qua chung cho mọi câu đố. */
export function mountHintBar(
  host: HTMLElement,
  puzzleId: PuzzleId,
  ctx: PuzzleContext,
): { highlightIds: () => string[] } {
  const def = getHints().puzzles[puzzleId];
  const usedKey = `hintUsed_${puzzleId}`;
  let used = Number(ctx.save.flags[usedKey] ?? 0);
  const bar = document.createElement("div");
  bar.className = "puzzle-hint-bar";
  const status = document.createElement("p");
  status.className = "puzzle-hint-text";
  status.setAttribute("aria-live", "polite");
  const btnHint = document.createElement("button");
  btnHint.type = "button";
  btnHint.className = "btn";
  const btnSkip = document.createElement("button");
  btnSkip.type = "button";
  btnSkip.className = "btn";
  btnSkip.textContent = ui.puzzle.skip;
  btnSkip.hidden = used < 3 && !ctx.save.flags[`fail3_${puzzleId}`];

  const refresh = () => {
    used = Number(ctx.save.flags[usedKey] ?? 0);
    const left = Math.max(0, (def?.tiers.length ?? 0) - used);
    btnHint.textContent = `${ui.puzzle.hint} (${left})`;
    btnHint.disabled = left === 0;
    if (used >= 3 || Number(ctx.save.flags[`fails_${puzzleId}`] ?? 0) >= 3) {
      btnSkip.hidden = false;
    }
  };
  refresh();

  btnHint.addEventListener("click", () => {
    if (!def || used >= def.tiers.length) return;
    const tier = def.tiers[used];
    status.textContent = tier.text;
    ctx.save.flags[usedKey] = used + 1;
    ctx.save.stats.hintsUsed += 1;
    if (tier.highlightHotspots?.length) {
      ctx.save.flags.hintHighlight = tier.highlightHotspots.join(",");
    }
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

  return {
    highlightIds: () => String(ctx.save.flags.hintHighlight ?? "").split(",").filter(Boolean),
  };
}

export function recordFail(ctx: PuzzleContext, puzzleId: PuzzleId): void {
  const k = `fails_${puzzleId}`;
  const n = Number(ctx.save.flags[k] ?? 0) + 1;
  ctx.save.flags[k] = n;
  ctx.save.stats.fails += 1;
  if (n >= 3) ctx.save.flags[`fail3_${puzzleId}`] = true;
  ctx.onFail();
}
