import type { PuzzleModule, PuzzleContext } from "./types";
import { mountHintBar, recordFail } from "./hint-ui";
import ui from "@/data/ui-strings.json";

const ORDER = ["scrap_a", "scrap_b", "scrap_c"] as const;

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
          ${ORDER.map(
            (_id, i) =>
              `<div class="dir-slot" role="listitem" data-slot="${i}" tabindex="0" aria-label="${["A", "B", "C"][i]}"></div>`,
          ).join("")}
        </div>
        <div class="dir-pieces" role="list"></div>
      </div>
      <div class="dir-result" hidden>
        <h3>Danh bạ nội bộ</h3>
        <ul>
          <li>100 — Cửa chính</li>
          <li>101 — Bảo vệ</li>
          <li>102 — Kho lưu trữ</li>
          <li>103 — M.</li>
        </ul>
        <p class="dir-note">ghi chú: đừng gọi 113…</p>
      </div>
      <div data-hint-host></div>
    `;
    ctx.root.append(wrap);
    mountHintBar(wrap.querySelector("[data-hint-host]")!, "directory_torn", ctx);

    const piecesHost = wrap.querySelector(".dir-pieces")!;
    const slots = [...wrap.querySelectorAll<HTMLElement>(".dir-slot")];
    const placed: (string | null)[] = [null, null, null];
    const owned = ORDER.filter((id) => ctx.save.inventory.includes(id));
    let selected: string | null = null;

    const renderPieces = () => {
      piecesHost.replaceChildren();
      for (const id of owned) {
        if (placed.includes(id)) continue;
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "dir-piece";
        btn.dataset.piece = id;
        const letter = id.replace("scrap_", "").toUpperCase();
        btn.innerHTML = `<img src="/assets/art/props/${id}.webp" alt="" width="36" height="36"/><span>Mảnh ${letter}</span>`;
        btn.draggable = true;
        btn.addEventListener("dragstart", (e) => {
          e.dataTransfer?.setData("text/plain", id);
          selected = id;
        });
        btn.addEventListener("click", () => {
          selected = id;
          piecesHost.querySelectorAll(".dir-piece").forEach((n) => n.classList.remove("is-sel"));
          btn.classList.add("is-sel");
        });
        piecesHost.append(btn);
      }
    };

    const checkWin = () => {
      if (placed.every((p, i) => p === ORDER[i])) {
        wrap.querySelector<HTMLElement>(".dir-result")!.hidden = false;
        ctx.save.flags.directory_complete = true;
        ctx.save.flags.phone_101 = true;
        ctx.announce(ui.puzzle.win);
        ctx.onComplete("directory_torn");
        return;
      }
      if (placed.every(Boolean) && placed.some((p, i) => p !== ORDER[i])) {
        recordFail(ctx, "directory_torn");
        ctx.announce(ui.puzzle.wrong);
        placed.fill(null);
        slots.forEach((s) => {
          s.textContent = "";
          s.classList.remove("filled");
        });
        renderPieces();
      }
    };

    const place = (slotIndex: number, pieceId: string) => {
      const prev = placed[slotIndex];
      if (prev) {
        /* swap back to pool automatically via render */
      }
      // remove from other slots
      for (let i = 0; i < placed.length; i++) {
        if (placed[i] === pieceId) {
          placed[i] = null;
          slots[i].textContent = "";
          slots[i].classList.remove("filled");
        }
      }
      placed[slotIndex] = pieceId;
      slots[slotIndex].textContent = pieceId.replace("scrap_", "").toUpperCase();
      slots[slotIndex].classList.add("filled");
      selected = null;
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
        if (selected) place(i, selected);
      });
      slot.addEventListener("keydown", (e) => {
        if ((e.key === "Enter" || e.key === " ") && selected) {
          e.preventDefault();
          place(i, selected);
        }
      });
    });

    // Keyboard: arrows cycle selection among pieces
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

    if (!owned.length) {
      ctx.announce("Chưa nhặt đủ mảnh giấy trong văn phòng.");
    }

    return () => wrap.remove();
  },
};
