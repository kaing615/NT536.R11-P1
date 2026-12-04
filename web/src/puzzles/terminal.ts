import type { PuzzleModule, PuzzleContext } from "./types";
import { mountHintBar, recordFail } from "./hint-ui";
import { CONTENT } from "./content";
import { difficultyOf } from "@/engine/difficulty";
import ui from "@/data/ui-strings.json";
import { LOCAL_CLIPS } from "@/phone/clips";
import { sfx } from "@/engine/sfx";

/** Bỏ dấu + thường hoá để chấp nhận KHAI / khai / Khải. */
export function normalizeName(raw: string): string {
  return raw
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/đ/gi, (c) => (c === "Đ" ? "D" : "d"))
    .toLowerCase()
    .trim();
}

/** «22:44», «22 44», «2244» → «2244». */
export function normalizePin(raw: string): string {
  return raw.replace(/\D/g, "");
}

const TERM = CONTENT.terminal;
const ACCEPTED = new Set(TERM.names);

export function checkTerminal(
  name: string,
  pin: string,
  needsPin: boolean,
): "ok" | "bad_name" | "bad_pin" {
  if (!ACCEPTED.has(normalizeName(name))) return "bad_name";
  if (needsPin && normalizePin(pin) !== TERM.pin) return "bad_pin";
  return "ok";
}

export const terminalPuzzle: PuzzleModule = {
  id: "terminal_password",
  title: ui.terminal.title,
  isComplete: (save) => Boolean(save.flags.terminal_complete),
  mount(ctx: PuzzleContext) {
    const diff = difficultyOf(ctx.save);
    const needsPin = diff.terminalNeedsPin;
    const wrap = document.createElement("div");
    wrap.className = "puzzle-shell puzzle-terminal";
    wrap.innerHTML = `
      <header class="puzzle-head">
        <h2>${ui.terminal.title}</h2>
        <button type="button" class="btn" data-close>${ui.puzzle.close}</button>
      </header>
      <pre class="term-screen" aria-live="polite"></pre>
      <label class="term-label">${ui.terminal.prompt}
        <input class="term-input" data-term-name type="text" autocomplete="off" spellcheck="false" />
      </label>
      ${
        needsPin
          ? `<label class="term-label">${TERM.pinLabel}
        <input class="term-input" data-term-pin type="text" inputmode="numeric" autocomplete="off" maxlength="5" placeholder="____" />
      </label>`
          : ""
      }
      <div class="puzzle-actions">
        <button type="button" class="btn btn-primary" data-submit>${ui.puzzle.confirm}</button>
        <button type="button" class="btn" data-listen101>${ui.terminal.listen101}</button>
      </div>
      <div data-hint-host></div>
    `;
    ctx.root.append(wrap);
    const hintHost = wrap.querySelector<HTMLElement>("[data-hint-host]")!;
    mountHintBar(hintHost, "terminal_password", ctx);

    const screen = wrap.querySelector<HTMLPreElement>(".term-screen")!;
    const nameInput = wrap.querySelector<HTMLInputElement>("[data-term-name]")!;
    const pinInput = wrap.querySelector<HTMLInputElement>("[data-term-pin]");
    const submitBtn = wrap.querySelector<HTMLButtonElement>("[data-submit]")!;
    const banner = [
      "> ORION ARCHIVE v2.3",
      "> HỒ SƠ SỰ CỐ — KHÓA",
      needsPin ? "> XÁC THỰC: TÊN NGƯỜI TRỰC + MÃ CA" : "> XÁC THỰC: TÊN NGƯỜI TRỰC",
    ].join("\n");
    screen.textContent = banner;

    let lockTimer: number | null = null;
    const lockUntil = () => Number(ctx.save.flags.terminal_lock_until ?? 0);

    const paintLock = () => {
      const left = lockUntil() - Date.now();
      const locked = left > 0;
      submitBtn.disabled = locked;
      nameInput.disabled = locked;
      if (pinInput) pinInput.disabled = locked;
      if (locked) {
        screen.textContent = `> QUÁ NHIỀU LẦN SAI\n> TẠM KHÓA ${Math.ceil(left / 1000)}s`;
        return true;
      }
      if (lockTimer !== null) {
        window.clearInterval(lockTimer);
        lockTimer = null;
        screen.textContent = banner + "\n> ĐÃ MỞ KHÓA — THỬ LẠI";
        nameInput.focus();
      }
      return false;
    };

    const startLock = () => {
      ctx.save.flags.terminal_lock_until = Date.now() + diff.terminalLockMs;
      ctx.save.flags.terminal_streak = 0;
      paintLock();
      lockTimer = window.setInterval(paintLock, 250);
    };

    if (paintLock()) lockTimer = window.setInterval(paintLock, 250);

    const showInitial = () => {
      const used = Number(ctx.save.flags.hintUsed_terminal_password ?? 0);
      if (used >= 3) nameInput.placeholder = "K…";
    };
    showInitial();

    const submit = () => {
      if (paintLock()) return;
      sfx("click");
      const result = checkTerminal(nameInput.value, pinInput?.value ?? "", needsPin);
      if (result === "ok") {
        screen.textContent = ui.terminal.ok;
        screen.classList.remove("is-denied");
        screen.classList.add("is-granted");
        ctx.save.flags.terminal_complete = true;
        ctx.save.flags.phone_102 = true;
        ctx.announce(ui.puzzle.win);
        ctx.onComplete("terminal_password");
        return;
      }
      recordFail(ctx, "terminal_password", hintHost);
      sfx("wrong");
      screen.classList.remove("is-denied");
      void screen.offsetWidth;
      screen.classList.add("is-denied");
      wrap.classList.remove("is-shake");
      void wrap.offsetWidth;
      wrap.classList.add("is-shake");
      const streak = Number(ctx.save.flags.terminal_streak ?? 0) + 1;
      ctx.save.flags.terminal_streak = streak;
      screen.textContent =
        result === "bad_name"
          ? "> ACCESS DENIED\n> NGƯỜI DÙNG KHÔNG TỒN TẠI"
          : "> NGƯỜI DÙNG HỢP LỆ\n> MÃ CA SAI";
      ctx.announce(ui.puzzle.wrong);
      if (diff.terminalLockMs > 0 && streak >= TERM.lockAfterFails) startLock();
    };

    submitBtn.addEventListener("click", submit);
    for (const input of [nameInput, pinInput]) {
      input?.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          submit();
        }
      });
    }

    wrap.querySelector("[data-listen101]")?.addEventListener("click", () => {
      const audio = new Audio(LOCAL_CLIPS.guard_clue1);
      audio.volume = ctx.save.settings.volVoice;
      void audio.play().catch(() => ctx.announce("Không phát được audio local."));
      ctx.announce(ui.terminal.listen101);
    });

    const observer = new MutationObserver(showInitial);
    observer.observe(hintHost, { childList: true, subtree: true, characterData: true });

    const dispose = () => {
      observer.disconnect();
      if (lockTimer !== null) window.clearInterval(lockTimer);
    };

    wrap.querySelector("[data-close]")?.addEventListener("click", () => {
      dispose();
      ctx.onClose();
    });

    nameInput.focus();
    return () => {
      dispose();
      wrap.remove();
    };
  },
};
