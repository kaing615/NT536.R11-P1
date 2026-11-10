import type { PuzzleModule, PuzzleContext } from "./types";
import { mountHintBar, recordFail } from "./hint-ui";
import ui from "@/data/ui-strings.json";

/** Màu + ký hiệu hình học/chữ cái (phân biệt mù màu). */
const CABLES = [
  { id: "red", color: "#d9534f", symbol: "▲", letter: "A", label: "Đỏ / Tam giác A" },
  { id: "blue", color: "#3d9aaa", symbol: "■", letter: "B", label: "Xanh / Vuông B" },
  { id: "yellow", color: "#e0b03c", symbol: "●", letter: "C", label: "Vàng / Tròn C" },
  { id: "green", color: "#4caf70", symbol: "◆", letter: "D", label: "Lục / Thoi D" },
] as const;

export const cablesPuzzle: PuzzleModule = {
  id: "cable_patch",
  title: ui.cables.title,
  isComplete: (save) => Boolean(save.flags.cables_complete),
  mount(ctx: PuzzleContext) {
    const wrap = document.createElement("div");
    wrap.className = "puzzle-shell";
    const rightOrder = [...CABLES].sort(() => Math.random() - 0.5);

    wrap.innerHTML = `
      <header class="puzzle-head">
        <h2>${ui.cables.title}</h2>
        <button type="button" class="btn" data-close>${ui.puzzle.close}</button>
      </header>
      <p class="puzzle-help">${ui.cables.help}</p>
      <div class="cable-board" role="application" aria-label="${ui.cables.title}">
        <div class="cable-col cable-left"></div>
        <svg class="cable-svg" aria-hidden="true"></svg>
        <div class="cable-col cable-right"></div>
      </div>
      <p class="cable-power" data-power aria-live="polite">Đèn nguồn: TẮT</p>
      <div data-hint-host></div>
    `;
    ctx.root.append(wrap);
    mountHintBar(wrap.querySelector("[data-hint-host]")!, "cable_patch", ctx);

    const leftCol = wrap.querySelector(".cable-left")!;
    const rightCol = wrap.querySelector(".cable-right")!;
    const svg = wrap.querySelector<SVGSVGElement>(".cable-svg")!;
    const links = new Map<string, string>(); // leftId -> rightId
    let dragFrom: string | null = null;
    let selectedLeft: string | null = null;

    const mkJack = (side: "L" | "R", c: (typeof CABLES)[number], index: number) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "cable-jack";
      btn.dataset.side = side;
      btn.dataset.id = c.id;
      btn.style.setProperty("--jack", c.color);
      btn.setAttribute("aria-label", `${side === "L" ? "Trái" : "Phải"} ${c.label}`);
      btn.innerHTML = `<span class="cable-sym" aria-hidden="true">${c.symbol}${c.letter}</span>`;
      btn.tabIndex = 0;
      btn.style.order = String(index);
      return btn;
    };

    CABLES.forEach((c, i) => leftCol.append(mkJack("L", c, i)));
    rightOrder.forEach((c, i) => rightCol.append(mkJack("R", c, i)));

    const drawLinks = () => {
      const board = wrap.querySelector(".cable-board")!;
      const br = board.getBoundingClientRect();
      svg.setAttribute("viewBox", `0 0 ${br.width} ${br.height}`);
      svg.replaceChildren();
      for (const [lid, rid] of links) {
        const L = leftCol.querySelector<HTMLElement>(`[data-id="${lid}"]`);
        const R = rightCol.querySelector<HTMLElement>(`[data-id="${rid}"]`);
        if (!L || !R) continue;
        const lr = L.getBoundingClientRect();
        const rr = R.getBoundingClientRect();
        const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
        line.setAttribute("x1", String(lr.right - br.left));
        line.setAttribute("y1", String(lr.top + lr.height / 2 - br.top));
        line.setAttribute("x2", String(rr.left - br.left));
        line.setAttribute("y2", String(rr.top + rr.height / 2 - br.top));
        line.setAttribute("stroke", getComputedStyle(L).getPropertyValue("--jack").trim() || "#ccc");
        line.setAttribute("stroke-width", "4");
        svg.append(line);
      }
    };

    const checkWin = () => {
      if (links.size !== CABLES.length) return;
      const ok = CABLES.every((c) => links.get(c.id) === c.id);
      if (ok) {
        wrap.querySelector("[data-power]")!.textContent = "Đèn nguồn: SÁNG — BÍP!";
        ctx.save.flags.cables_complete = true;
        ctx.save.flags.phone_103 = true;
        ctx.announce(ui.puzzle.win);
        ctx.onComplete("cable_patch");
      } else {
        recordFail(ctx, "cable_patch");
        ctx.announce(ui.puzzle.wrong);
        links.clear();
        drawLinks();
      }
    };

    const connect = (leftId: string, rightId: string) => {
      // remove existing uses of either end
      for (const [l, r] of [...links]) {
        if (l === leftId || r === rightId) links.delete(l);
      }
      links.set(leftId, rightId);
      drawLinks();
      checkWin();
    };

    leftCol.querySelectorAll<HTMLButtonElement>(".cable-jack").forEach((btn) => {
      btn.draggable = true;
      btn.addEventListener("dragstart", () => {
        dragFrom = btn.dataset.id!;
      });
      btn.addEventListener("click", () => {
        selectedLeft = btn.dataset.id!;
        leftCol.querySelectorAll(".cable-jack").forEach((n) => n.classList.remove("is-sel"));
        btn.classList.add("is-sel");
      });
      btn.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          selectedLeft = btn.dataset.id!;
          leftCol.querySelectorAll(".cable-jack").forEach((n) => n.classList.remove("is-sel"));
          btn.classList.add("is-sel");
        }
      });
    });

    rightCol.querySelectorAll<HTMLButtonElement>(".cable-jack").forEach((btn) => {
      btn.addEventListener("dragover", (e) => e.preventDefault());
      btn.addEventListener("drop", (e) => {
        e.preventDefault();
        if (dragFrom) connect(dragFrom, btn.dataset.id!);
        dragFrom = null;
      });
      btn.addEventListener("click", () => {
        if (selectedLeft) {
          connect(selectedLeft, btn.dataset.id!);
          selectedLeft = null;
          leftCol.querySelectorAll(".cable-jack").forEach((n) => n.classList.remove("is-sel"));
        }
      });
      btn.addEventListener("keydown", (e) => {
        if ((e.key === "Enter" || e.key === " ") && selectedLeft) {
          e.preventDefault();
          connect(selectedLeft, btn.dataset.id!);
          selectedLeft = null;
        }
      });
    });

    // touch: pointer events via click already; resize redraw
    window.addEventListener("resize", drawLinks);

    wrap.querySelector("[data-close]")?.addEventListener("click", () => ctx.onClose());
    requestAnimationFrame(drawLinks);

    return () => {
      window.removeEventListener("resize", drawLinks);
      wrap.remove();
    };
  },
};
