import type { PuzzleModule, PuzzleContext } from "./types";
import { mountHintBar, recordFail } from "./hint-ui";
import ui from "@/data/ui-strings.json";
import { addItem } from "@/engine/inventory";

const FRAMES = [
  { id: "f1", time: "22:31", label: "Hành lang A" },
  { id: "f2", time: "22:38", label: "Sảnh" },
  { id: "f3", time: "22:44", label: "Cầu thang" },
  { id: "f4", time: "22:47", label: "Ngăn tủ 3 hé mở" },
] as const;

export const cctvPuzzle: PuzzleModule = {
  id: "cctv_timeline",
  title: ui.cctv.title,
  isComplete: (save) => Boolean(save.flags.cctv_complete),
  mount(ctx: PuzzleContext) {
    const wrap = document.createElement("div");
    wrap.className = "puzzle-shell";
    // Shuffle for display
    const order = [...FRAMES].sort(() => Math.random() - 0.5);
    wrap.innerHTML = `
      <header class="puzzle-head">
        <h2>${ui.cctv.title}</h2>
        <button type="button" class="btn" data-close>${ui.puzzle.close}</button>
      </header>
      <p class="puzzle-help">${ui.cctv.help}</p>
      <ol class="cctv-list" role="list"></ol>
      <button type="button" class="btn btn-primary" data-check>Kiểm tra thứ tự</button>
      <button type="button" class="btn" data-locker hidden>${ui.cctv.locker}</button>
      <div data-hint-host></div>
    `;
    ctx.root.append(wrap);
    mountHintBar(wrap.querySelector("[data-hint-host]")!, "cctv_timeline", ctx);

    const list = wrap.querySelector(".cctv-list")!;
    let items = order.map((f) => ({ ...f }));

    const render = () => {
      list.replaceChildren();
      items.forEach((f, index) => {
        const li = document.createElement("li");
        li.className = "cctv-item";
        li.draggable = true;
        li.tabIndex = 0;
        li.dataset.id = f.id;
        li.innerHTML = `<span class="cctv-time">${f.time}</span> <span>${f.label}</span>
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
          const to = index;
          if (Number.isNaN(from)) return;
          const copy = [...items];
          const [m] = copy.splice(from, 1);
          copy.splice(to, 0, m);
          items = copy;
          render();
        });
        li.querySelector("[data-up]")?.addEventListener("click", () => {
          if (index === 0) return;
          const copy = [...items];
          [copy[index - 1], copy[index]] = [copy[index], copy[index - 1]];
          items = copy;
          render();
        });
        li.querySelector("[data-down]")?.addEventListener("click", () => {
          if (index >= items.length - 1) return;
          const copy = [...items];
          [copy[index + 1], copy[index]] = [copy[index], copy[index + 1]];
          items = copy;
          render();
        });
        list.append(li);
      });
    };
    render();

    let ordered = false;
    wrap.querySelector("[data-check]")?.addEventListener("click", () => {
      const ok = items.every((f, i) => f.id === FRAMES[i].id);
      if (ok) {
        ordered = true;
        wrap.querySelector<HTMLElement>("[data-locker]")!.hidden = false;
        ctx.announce(ui.puzzle.win);
      } else {
        recordFail(ctx, "cctv_timeline");
        ctx.announce(ui.puzzle.wrong);
      }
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
      ctx.onComplete("cctv_timeline");
    });

    wrap.querySelector("[data-close]")?.addEventListener("click", () => ctx.onClose());
    return () => wrap.remove();
  },
};
