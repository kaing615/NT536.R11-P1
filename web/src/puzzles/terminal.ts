import type { PuzzleModule, PuzzleContext } from "./types";
import { mountHintBar, recordFail } from "./hint-ui";
import ui from "@/data/ui-strings.json";

/** Bỏ dấu + thường hoá để chấp nhận KHAI / khai / Khải. */
export function normalizeName(raw: string): string {
  return raw
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/đ/gi, (c) => (c === "Đ" ? "D" : "d"))
    .toLowerCase()
    .trim();
}

const ACCEPTED = new Set(["khai"]);

export const terminalPuzzle: PuzzleModule = {
  id: "terminal_password",
  title: ui.terminal.title,
  isComplete: (save) => Boolean(save.flags.terminal_complete),
  mount(ctx: PuzzleContext) {
    const wrap = document.createElement("div");
    wrap.className = "puzzle-shell puzzle-terminal";
    wrap.innerHTML = `
      <header class="puzzle-head">
        <h2>${ui.terminal.title}</h2>
        <button type="button" class="btn" data-close>${ui.puzzle.close}</button>
      </header>
      <pre class="term-screen" aria-live="polite"></pre>
      <label class="term-label">${ui.terminal.prompt}
        <input class="term-input" type="text" autocomplete="off" spellcheck="false" />
      </label>
      <div class="puzzle-actions">
        <button type="button" class="btn btn-primary" data-submit>${ui.puzzle.confirm}</button>
        <button type="button" class="btn" data-listen101>${ui.terminal.listen101}</button>
      </div>
      <div data-hint-host></div>
    `;
    ctx.root.append(wrap);
    const hintApi = mountHintBar(wrap.querySelector("[data-hint-host]")!, "terminal_password", ctx);

    const screen = wrap.querySelector<HTMLPreElement>(".term-screen")!;
    const input = wrap.querySelector<HTMLInputElement>(".term-input")!;
    screen.textContent = "> ORION LOGIN\n> " + ui.terminal.prompt;

    const showInitial = () => {
      const used = Number(ctx.save.flags.hintUsed_terminal_password ?? 0);
      if (used >= 3 || String(ctx.save.flags.hintHighlight ?? "").includes("initial")) {
        input.placeholder = "K…";
      }
      void hintApi;
    };
    showInitial();

    const submit = () => {
      const norm = normalizeName(input.value);
      if (ACCEPTED.has(norm)) {
        screen.textContent = ui.terminal.ok;
        ctx.save.flags.terminal_complete = true;
        ctx.save.flags.phone_102 = true;
        ctx.announce(ui.puzzle.win);
        ctx.onComplete("terminal_password");
        return;
      }
      recordFail(ctx, "terminal_password");
      screen.textContent = "> ACCESS DENIED\n> " + ui.puzzle.wrong;
      ctx.announce(ui.puzzle.wrong);
    };

    wrap.querySelector("[data-submit]")?.addEventListener("click", submit);
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        submit();
      }
    });

    wrap.querySelector("[data-listen101]")?.addEventListener("click", () => {
      const audio = new Audio("/assets/audio/guard_clue1.wav");
      void audio.play().catch(() => ctx.announce("Không phát được audio local."));
      ctx.announce(ui.terminal.listen101);
    });

    // Cấp 3: hiện chữ cái đầu sau khi dùng hết gợi ý
    const observer = new MutationObserver(() => {
      const used = Number(ctx.save.flags.hintUsed_terminal_password ?? 0);
      if (used >= 3) input.placeholder = "K…";
    });
    observer.observe(wrap.querySelector("[data-hint-host]")!, {
      childList: true,
      subtree: true,
      characterData: true,
    });

    wrap.querySelector("[data-close]")?.addEventListener("click", () => {
      observer.disconnect();
      ctx.onClose();
    });

    input.focus();
    return () => {
      observer.disconnect();
      wrap.remove();
    };
  },
};
