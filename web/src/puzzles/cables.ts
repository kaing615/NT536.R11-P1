import type { PuzzleModule, PuzzleContext } from "./types";
import { mountHintBar, recordFail } from "./hint-ui";
import { CONTENT, escapeHtml } from "./content";
import { difficultyOf } from "@/engine/difficulty";
import ui from "@/data/ui-strings.json";
import { sfx } from "@/engine/sfx";

const CAB = CONTENT.cables;

export function cablesSolved(links: ReadonlyMap<string, string>): boolean {
  return links.size === CAB.left.length && CAB.left.every((c) => links.get(c.id) === CAB.answer[c.id]);
}

export function rulesVisible(save: PuzzleContext["save"]): boolean {
  return !difficultyOf(save).cablesNeedNote || Boolean(save.flags.got_rack_note);
}

export const cablesPuzzle: PuzzleModule = {
  id: "cable_patch",
  title: ui.cables.title,
  isComplete: (save) => Boolean(save.flags.cables_complete),
  mount(ctx: PuzzleContext) {
    const wrap = document.createElement("div");
    wrap.className = "puzzle-shell puzzle-cables";
    const showRules = rulesVisible(ctx.save);

    wrap.innerHTML = `
      <header class="puzzle-head">
        <h2>${ui.cables.title}</h2>
        <button type="button" class="btn" data-close>${ui.puzzle.close}</button>
      </header>
      <p class="puzzle-help">${ui.cables.help}</p>
      ${
        showRules
          ? `<ol class="cable-rules" data-rules>${CAB.rules.map((r) => `<li>${escapeHtml(r)}</li>`).join("")}</ol>`
          : `<p class="cable-rules is-missing" data-rules-missing>${ui.cables.noNote}</p>`
      }
      <div class="cable-board" role="application" aria-label="${ui.cables.title}">
        <div class="cable-col cable-left"></div>
        <svg class="cable-svg" aria-hidden="true"></svg>
        <div class="cable-col cable-right"></div>
      </div>
      <p class="cable-power" data-power aria-live="polite">Đèn nguồn: TẮT</p>
      <div data-hint-host></div>
    `;
    ctx.root.append(wrap);
    const hintHost = wrap.querySelector<HTMLElement>("[data-hint-host]")!;
    mountHintBar(hintHost, "cable_patch", ctx);

    const leftCol = wrap.querySelector(".cable-left")!;
    const rightCol = wrap.querySelector(".cable-right")!;
    const svg = wrap.querySelector<SVGSVGElement>(".cable-svg")!;
    const power = wrap.querySelector<HTMLElement>("[data-power]")!;
    const links = new Map<string, string>();
    let dragFrom: string | null = null;
    let selectedLeft: string | null = null;
    let done = false;

    const clearSel = () => {
      selectedLeft = null;
      leftCol.querySelectorAll(".cable-jack").forEach((n) => n.classList.remove("is-sel"));
    };

    CAB.left.forEach((c) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "cable-jack";
      btn.dataset.side = "L";
      btn.dataset.id = c.id;
      btn.style.setProperty("--jack", c.color);
      btn.setAttribute("aria-label", `Dây ${c.name}`);
      btn.innerHTML = `<span class="cable-sym" aria-hidden="true">${c.symbol}</span>`;
      leftCol.append(btn);
    });
    CAB.ports.forEach((p, i) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "cable-jack cable-port";
      btn.dataset.side = "R";
      btn.dataset.id = p;
      btn.setAttribute("aria-label", `Cổng ${i + 1}`);
      btn.innerHTML = `<span class="cable-sym" aria-hidden="true">${i + 1}</span>`;
      rightCol.append(btn);
    });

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
        const x1 = lr.right - br.left;
        const y1 = lr.top + lr.height / 2 - br.top;
        const x2 = rr.left - br.left;
        const y2 = rr.top + rr.height / 2 - br.top;
        const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
        const mx = (x1 + x2) / 2;
        const d = `M${x1},${y1} C${mx},${y1 + 18} ${mx},${y2 + 18} ${x2},${y2}`;
        const stroke = getComputedStyle(L).getPropertyValue("--jack").trim() || "#ccc";
        path.setAttribute("class", "cable-wire");
        path.setAttribute("d", d);
        path.setAttribute("fill", "none");
        path.setAttribute("stroke", stroke);
        path.setAttribute("stroke-width", "5");
        path.setAttribute("stroke-linecap", "round");
        svg.append(path);
        const pulse = document.createElementNS("http://www.w3.org/2000/svg", "path");
        pulse.setAttribute("class", "cable-pulse");
        pulse.setAttribute("d", d);
        pulse.setAttribute("fill", "none");
        pulse.setAttribute("stroke", "#fff8dc");
        pulse.setAttribute("stroke-width", "2");
        pulse.setAttribute("stroke-linecap", "round");
        svg.append(pulse);
      }
      rightCol.querySelectorAll<HTMLElement>(".cable-port").forEach((port) => {
        const owner = [...links].find(([, r]) => r === port.dataset.id)?.[0];
        const def = CAB.left.find((c) => c.id === owner);
        port.classList.toggle("is-linked", Boolean(def));
        if (def) port.style.setProperty("--jack", def.color);
        else port.style.removeProperty("--jack");
      });
    };

    const checkWin = () => {
      if (links.size !== CAB.left.length) return;
      if (cablesSolved(links)) {
        done = true;
        wrap.classList.add("is-powered");
        power.textContent = "Đèn nguồn: SÁNG — BÍP!";
        power.classList.add("is-on");
        ctx.save.flags.cables_complete = true;
        ctx.save.flags.phone_103 = true;
        ctx.announce(ui.puzzle.win);
        ctx.onComplete("cable_patch");
        return;
      }
      recordFail(ctx, "cable_patch", hintHost);
      sfx("spark");
      power.textContent = "CHẬP! Cầu dao nhảy — các dây bật ra.";
      ctx.announce("Chập điện — nối sai. Các dây đã bật ra.");
      wrap.classList.remove("is-spark");
      void wrap.offsetWidth;
      wrap.classList.add("is-spark");
      window.setTimeout(() => {
        links.clear();
        drawLinks();
      }, 450);
    };

    const connect = (leftId: string, rightId: string) => {
      if (done) return;
      for (const [l, r] of [...links]) {
        if (l === leftId || r === rightId) links.delete(l);
      }
      links.set(leftId, rightId);
      sfx("plug");
      drawLinks();
      checkWin();
    };

    const select = (btn: HTMLElement) => {
      clearSel();
      selectedLeft = btn.dataset.id!;
      btn.classList.add("is-sel");
    };

    leftCol.querySelectorAll<HTMLButtonElement>(".cable-jack").forEach((btn) => {
      btn.draggable = true;
      btn.addEventListener("dragstart", () => {
        dragFrom = btn.dataset.id!;
      });
      btn.addEventListener("click", () => select(btn));
    });

    rightCol.querySelectorAll<HTMLButtonElement>(".cable-jack").forEach((btn) => {
      btn.addEventListener("dragover", (e) => e.preventDefault());
      btn.addEventListener("drop", (e) => {
        e.preventDefault();
        if (dragFrom) connect(dragFrom, btn.dataset.id!);
        dragFrom = null;
      });
      btn.addEventListener("click", () => {
        if (!selectedLeft) return;
        const l = selectedLeft;
        clearSel();
        connect(l, btn.dataset.id!);
      });
    });

    window.addEventListener("resize", drawLinks);
    wrap.querySelector("[data-close]")?.addEventListener("click", () => ctx.onClose());
    requestAnimationFrame(drawLinks);

    return () => {
      window.removeEventListener("resize", drawLinks);
      wrap.remove();
    };
  },
};
