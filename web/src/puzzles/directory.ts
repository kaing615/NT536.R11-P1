import type { PuzzleModule, PuzzleContext } from "./types";
import { mountHintBar, recordFail } from "./hint-ui";
import { CONTENT, escapeHtml, shuffleNotIdentity, type PaperPiece } from "./content";
import { difficultyOf } from "@/engine/difficulty";
import { sfx } from "@/engine/sfx";
import ui from "@/data/ui-strings.json";

const DIR = CONTENT.directory;
const ORDER = DIR.pieces.map((p) => p.id);

function paperHtml(p: PaperPiece): string {
  return p.lines.map((l) => `<span class="paper-line">${escapeHtml(l)}</span>`).join("");
}

export const directoryPuzzle: PuzzleModule = {
  id: "directory_torn",
  title: ui.directory.title,
  isComplete: (save) => Boolean(save.flags.directory_complete),
  mount(ctx: PuzzleContext) {
    const wrap = document.createElement("div");
    wrap.className = "puzzle-shell puzzle-blotter";
    wrap.innerHTML = `
      <header class="puzzle-head">
        <h2>${ui.directory.title}</h2>
        <button type="button" class="btn" data-close>${ui.puzzle.close}</button>
      </header>
      <p class="puzzle-help">${ui.directory.help}</p>
      <div class="dir-board">
        <div class="dir-slots" role="list">
          ${DIR.slots
            .map(
              (name, i) =>
                `<div class="dir-slot" role="listitem" data-slot="${i}" tabindex="0" aria-label="Ô ${name}"><span class="dir-slot-name">${name}</span><div class="dir-slot-paper" data-slot-paper></div></div>`,
            )
            .join("")}
        </div>
        <div class="dir-pieces" role="list"></div>
      </div>
      <p class="puzzle-feedback" data-feedback aria-live="polite"></p>
      <div class="dir-result" hidden>
        <h3>Danh bạ nội bộ</h3>
        <ul>
          <li>100 — Cửa chính</li>
          <li>101 — Bảo vệ</li>
          <li>102 — Kho lưu trữ</li>
          <li>103 — M.</li>
        </ul>
        <p class="dir-note">Khải ghi: «Cửa phụ bị kẹt, kéo về phía mình. Cần hỗ trợ bên ngoài: 113.»</p>
      </div>
      <div data-hint-host></div>
    `;
    ctx.root.append(wrap);
    const hintHost = wrap.querySelector<HTMLElement>("[data-hint-host]")!;
    mountHintBar(hintHost, "directory_torn", ctx);

    const piecesHost = wrap.querySelector(".dir-pieces")!;
    const feedback = wrap.querySelector<HTMLElement>("[data-feedback]")!;
    const slots = [...wrap.querySelectorAll<HTMLElement>(".dir-slot")];
    const placed: (string | null)[] = DIR.slots.map(() => null);
    const owned = DIR.pieces.filter((p) => ctx.save.inventory.includes(p.id));
    const pool = shuffleNotIdentity(
      difficultyOf(ctx.save).directoryDecoy ? [...owned, DIR.decoy] : owned,
    );
    const byId = new Map(pool.map((p) => [p.id, p]));
    let selected: string | null = null;
    let done = false;

    const renderSlots = () => {
      slots.forEach((slot, i) => {
        const id = placed[i];
        const paper = slot.querySelector<HTMLElement>("[data-slot-paper]")!;
        paper.innerHTML = id ? paperHtml(byId.get(id)!) : "";
        slot.classList.toggle("filled", Boolean(id));
      });
    };

    const renderPieces = () => {
      piecesHost.replaceChildren();
      for (const p of pool) {
        if (placed.includes(p.id)) continue;
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "dir-piece paper-scrap";
        btn.dataset.piece = p.id;
        btn.innerHTML = paperHtml(p);
        btn.setAttribute("aria-label", `Mảnh giấy: ${p.lines.join(" / ")}`);
        btn.draggable = true;
        btn.addEventListener("dragstart", (e) => {
          e.dataTransfer?.setData("text/plain", p.id);
          selected = p.id;
        });
        btn.addEventListener("click", () => {
          sfx("paper");
          selected = p.id;
          piecesHost.querySelectorAll(".dir-piece").forEach((n) => n.classList.remove("is-sel"));
          btn.classList.add("is-sel");
        });
        piecesHost.append(btn);
      }
    };

    const checkWin = () => {
      if (!placed.every(Boolean)) return;
      if (placed.every((p, i) => p === ORDER[i])) {
        done = true;
        const resultEl = wrap.querySelector<HTMLElement>(".dir-result")!;
        resultEl.hidden = false;
        resultEl.classList.add("is-solved-reveal");
        feedback.textContent = "";
        ctx.save.flags.directory_complete = true;
        ctx.save.flags.phone_101 = true;
        ctx.announce(ui.puzzle.win);
        ctx.onComplete("directory_torn");
        return;
      }
      recordFail(ctx, "directory_torn", hintHost);
      sfx("wrong");
      const msg = placed.includes(DIR.decoy.id)
        ? "Có một mảnh không thuộc tờ danh bạ này."
        : "Chữ ở mép xé không khớp nhau.";
      feedback.textContent = msg;
      ctx.announce(msg);
      wrap.classList.remove("is-shake");
      void wrap.offsetWidth;
      wrap.classList.add("is-shake");
      placed.fill(null);
      renderSlots();
      renderPieces();
    };

    const place = (slotIndex: number, pieceId: string) => {
      if (done || !byId.has(pieceId)) return;
      for (let i = 0; i < placed.length; i++) {
        if (placed[i] === pieceId) placed[i] = null;
      }
      placed[slotIndex] = pieceId;
      selected = null;
      sfx("paper");
      renderSlots();
      const targetSlot = slots[slotIndex];
      targetSlot.classList.remove("is-snapped");
      void targetSlot.offsetWidth;
      targetSlot.classList.add("is-snapped");
      renderPieces();
      checkWin();
    };

    slots.forEach((slot, i) => {
      slot.addEventListener("dragover", (e) => e.preventDefault());
      slot.addEventListener("drop", (e) => {
        e.preventDefault();
        const id = e.dataTransfer?.getData("text/plain") || selected;
        if (id) place(i, id);
      });
      slot.addEventListener("click", () => {
        if (done) return;
        if (selected) place(i, selected);
        else if (placed[i]) {
          placed[i] = null;
          renderSlots();
          renderPieces();
        }
      });
      slot.addEventListener("keydown", (e) => {
        if ((e.key === "Enter" || e.key === " ") && selected) {
          e.preventDefault();
          place(i, selected);
        }
      });
    });

    wrap.addEventListener("keydown", (e) => {
      if (!["ArrowLeft", "ArrowRight"].includes(e.key)) return;
      const buttons = [...piecesHost.querySelectorAll<HTMLButtonElement>(".dir-piece")];
      if (!buttons.length) return;
      const idx = buttons.findIndex((b) => b.classList.contains("is-sel"));
      const next =
        e.key === "ArrowRight"
          ? buttons[(idx + 1) % buttons.length]
          : buttons[(idx - 1 + buttons.length) % buttons.length];
      buttons.forEach((b) => b.classList.remove("is-sel"));
      next.classList.add("is-sel");
      selected = next.dataset.piece || null;
      next.focus();
    });

    wrap.querySelector("[data-close]")?.addEventListener("click", () => ctx.onClose());
    renderPieces();

    if (owned.length < ORDER.length) {
      ctx.announce("Chưa nhặt đủ mảnh giấy trong văn phòng.");
    }

    return () => wrap.remove();
  },
};
