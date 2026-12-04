import type { PuzzleModule, PuzzleContext } from "./types";
import { mountHintBar, recordFail } from "./hint-ui";
import { CONTENT, escapeHtml, shuffleNotIdentity } from "./content";
import ui from "@/data/ui-strings.json";
import { addItem } from "@/engine/inventory";
import { difficultyOf } from "@/engine/difficulty";
import { addJournal } from "@/engine/journal";
import { sfx } from "@/engine/sfx";

const CCTV = CONTENT.cctv;
const FRAMES = CCTV.frames;

export function hiddenFrameIds(count: number): Set<string> {
  return new Set(CCTV.hideOrder.slice(0, Math.max(0, count)));
}

export function cctvJournalText(): string {
  return "CCTV: " + FRAMES.map((f) => `${f.time} ${f.label} — ${f.desc}`).join(", ");
}

export const cctvPuzzle: PuzzleModule = {
  id: "cctv_timeline",
  title: ui.cctv.title,
  isComplete: (save) => Boolean(save.flags.cctv_complete),
  mount(ctx: PuzzleContext) {
    const hidden = hiddenFrameIds(difficultyOf(ctx.save).cctvHiddenTimes);
    const wrap = document.createElement("div");
    wrap.className = "puzzle-shell puzzle-cctv";
    wrap.innerHTML = `
      <header class="puzzle-head">
        <h2>${ui.cctv.title}</h2>
        <button type="button" class="btn" data-close>${ui.puzzle.close}</button>
      </header>
      <p class="puzzle-help">${ui.cctv.help}${hidden.size ? ` ${ui.cctv.noisy}` : ""}</p>
      <ol class="cctv-list" role="list"></ol>
      <p class="puzzle-feedback" data-feedback aria-live="polite"></p>
      <div class="puzzle-actions">
        <button type="button" class="btn btn-primary" data-check>Kiểm tra thứ tự</button>
        <button type="button" class="btn" data-locker hidden>${ui.cctv.locker}</button>
      </div>
      <div data-hint-host></div>
    `;
    ctx.root.append(wrap);
    const hintHost = wrap.querySelector<HTMLElement>("[data-hint-host]")!;
    mountHintBar(hintHost, "cctv_timeline", ctx);

    const list = wrap.querySelector(".cctv-list")!;
    const feedback = wrap.querySelector<HTMLElement>("[data-feedback]")!;
    let items = shuffleNotIdentity(FRAMES);
    let ordered = false;

    const timeHtml = (id: string, time: string) =>
      hidden.has(id) && !ordered
        ? `<span class="cctv-time is-noise" aria-label="Giờ bị nhiễu">--:--</span>`
        : `<span class="cctv-time">${time}</span>`;

    const move = (from: number, to: number) => {
      if (ordered || to < 0 || to >= items.length || from === to) return;
      const copy = [...items];
      const [m] = copy.splice(from, 1);
      copy.splice(to, 0, m);
      items = copy;
      sfx("click");
      render();
      const moved = list.querySelector<HTMLElement>(`[data-id="${m.id}"]`);
      moved?.classList.add("is-moved");
      moved?.focus();
    };

    const render = () => {
      list.replaceChildren();
      items.forEach((f, index) => {
        const li = document.createElement("li");
        li.className = "cctv-item";
        li.draggable = !ordered;
        li.tabIndex = 0;
        li.dataset.id = f.id;
        li.innerHTML = `
          <span class="cctv-cam"><span class="cctv-rec" aria-hidden="true"></span>CAM ${escapeHtml(f.label)}</span>
          ${timeHtml(f.id, f.time)}
          <span class="cctv-desc">${escapeHtml(f.desc)}</span>
          <span class="cctv-move">
            <button type="button" data-up aria-label="Lên">↑</button>
            <button type="button" data-down aria-label="Xuống">↓</button>
          </span>`;
        li.addEventListener("dragstart", (e) => {
          e.dataTransfer?.setData("text/plain", String(index));
        });
        li.addEventListener("dragover", (e) => e.preventDefault());
        li.addEventListener("drop", (e) => {
          e.preventDefault();
          const from = Number(e.dataTransfer?.getData("text/plain"));
          if (!Number.isNaN(from)) move(from, index);
        });
        li.addEventListener("keydown", (e) => {
          if (e.key === "ArrowUp" && e.altKey) move(index, index - 1);
          if (e.key === "ArrowDown" && e.altKey) move(index, index + 1);
        });
        li.querySelector("[data-up]")?.addEventListener("click", () => move(index, index - 1));
        li.querySelector("[data-down]")?.addEventListener("click", () => move(index, index + 1));
        list.append(li);
      });
    };
    render();

    wrap.querySelector("[data-check]")?.addEventListener("click", () => {
      if (ordered) return;
      const correct = items.filter((f, i) => f.id === FRAMES[i].id).length;
      if (correct === FRAMES.length) {
        ordered = true;
        sfx("unlock");
        render();
        list.classList.add("is-solved");
        feedback.textContent = "Dòng thời gian khớp. Khung cuối: ngăn tủ 3 hé mở.";
        wrap.querySelector<HTMLElement>("[data-locker]")!.hidden = false;
        wrap.querySelector<HTMLButtonElement>("[data-check]")!.disabled = true;
        ctx.announce(ui.puzzle.win);
        return;
      }
      recordFail(ctx, "cctv_timeline", hintHost);
      sfx("wrong");
      wrap.classList.remove("is-shake");
      void wrap.offsetWidth;
      wrap.classList.add("is-shake");
      const msg = `${correct}/${FRAMES.length} khung đúng vị trí.`;
      feedback.textContent = msg;
      ctx.announce(msg);
    });

    wrap.querySelector("[data-locker]")?.addEventListener("click", () => {
      if (!ordered) {
        ctx.announce(ui.cctv.needOrder);
        return;
      }
      addItem(ctx.save, "cassette");
      ctx.save.flags.got_cassette = true;
      ctx.save.flags.cctv_complete = true;
      ctx.save.flags.phone_101 = true;
      addJournal(ctx.save, "cctv", cctvJournalText());
      ctx.onComplete("cctv_timeline");
    });

    wrap.querySelector("[data-close]")?.addEventListener("click", () => ctx.onClose());
    return () => wrap.remove();
  },
};
