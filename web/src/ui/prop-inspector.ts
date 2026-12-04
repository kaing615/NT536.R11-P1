import { sfx } from "@/engine/sfx";
import { escapeHtml } from "@/puzzles/content";
import { trapDialogFocus } from "./focus";

export type PropInspectorDoc =
  | {
      kind: "paper";
      stamp: string;
      title: string;
      lines: string[];
      note?: string;
    }
  | {
      kind: "photo";
      title: string;
      caption: string;
      backTitle: string;
      backLines: string[];
    };

let activeDispose: (() => void) | null = null;

export function openPropInspector(doc: PropInspectorDoc, onClose?: () => void): () => void {
  activeDispose?.();
  const returnFocus = document.activeElement as HTMLElement | null;

  const host = document.createElement("div");
  host.className = "prop-inspector";
  host.setAttribute("role", "dialog");
  host.setAttribute("aria-modal", "true");
  host.setAttribute("aria-label", doc.title);

  if (doc.kind === "paper") {
    host.innerHTML = `
      <article class="prop-paper-card">
        <header class="prop-paper-head">
          <span class="prop-stamp">${escapeHtml(doc.stamp)}</span>
          <button type="button" class="btn" data-prop-close>Đóng</button>
        </header>
        <h2>${escapeHtml(doc.title)}</h2>
        <ul class="prop-paper-lines">
          ${doc.lines.map((line) => `<li>${escapeHtml(line)}</li>`).join("")}
        </ul>
        ${doc.note ? `<p class="prop-paper-note">${escapeHtml(doc.note)}</p>` : ""}
      </article>
    `;
  } else {
    host.innerHTML = `
      <div class="prop-photo-wrap">
        <div class="prop-photo-head">
          <h2>${escapeHtml(doc.title)}</h2>
          <div class="prop-photo-actions">
            <button type="button" class="btn btn-primary" data-flip-photo>Lật mặt sau</button>
            <button type="button" class="btn" data-prop-close>Đóng</button>
          </div>
        </div>
        <div class="photo-flip-stage">
          <div class="photo-flip-card" data-photo-card>
            <div class="photo-face photo-front">
              <svg viewBox="0 0 320 200" class="photo-svg" aria-hidden="true">
                <rect width="320" height="200" fill="#213840"/>
                <rect x="0" y="130" width="320" height="70" fill="#17272d"/>
                <circle cx="96" cy="86" r="22" fill="#c9b492"/>
                <path d="M62 152C66 118 126 118 130 152Z" fill="#46626a"/>
                <circle cx="164" cy="78" r="24" fill="#d9c6a3"/>
                <path d="M126 154C131 114 197 114 202 154Z" fill="#6d8177"/>
                <circle cx="228" cy="90" r="21" fill="#bda887"/>
                <path d="M196 154C200 122 256 122 260 154Z" fill="#3a5159"/>
                <rect x="20" y="16" width="84" height="22" fill="#111e25" opacity="0.72"/>
                <text x="30" y="31" font-family="Arial, sans-serif" font-size="11" fill="#dfb779">ORION TẦNG 7</text>
              </svg>
              <p class="photo-caption">${escapeHtml(doc.caption)}</p>
            </div>
            <div class="photo-face photo-back">
              <span class="prop-stamp">${escapeHtml(doc.backTitle)}</span>
              <ul class="prop-paper-lines">
                ${doc.backLines.map((line) => `<li>${escapeHtml(line)}</li>`).join("")}
              </ul>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  let closed = false;
  const close = () => {
    if (closed) return;
    closed = true;
    activeDispose = null;
    window.removeEventListener("keydown", onKey, true);
    host.remove();
    onClose?.();
    if (returnFocus?.isConnected && !returnFocus.closest(".fp-controls")) {
      returnFocus.focus({ preventScroll: true });
    }
  };

  const flipBtn = host.querySelector<HTMLButtonElement>("[data-flip-photo]");
  const card = host.querySelector<HTMLElement>("[data-photo-card]");

  const onKey = (ev: KeyboardEvent) => {
    if (ev.code === "KeyF" && doc.kind === "photo" && !ev.repeat) {
      ev.preventDefault();
      ev.stopPropagation();
      flipBtn?.click();
      return;
    }
    const active = document.activeElement as HTMLElement | null;
    const isFlipFocused = Boolean(active?.matches("[data-flip-photo]"));
    if (
      ev.key === "Escape" ||
      ev.code === "KeyE" ||
      (ev.code === "Space" && !isFlipFocused && !ev.repeat)
    ) {
      ev.preventDefault();
      ev.stopPropagation();
      sfx("paper");
      close();
    }
  };

  host.addEventListener("click", (ev) => {
    if (ev.target === host) {
      sfx("paper");
      close();
    }
  });

  host.querySelector("[data-prop-close]")?.addEventListener("click", () => {
    sfx("paper");
    close();
  });

  flipBtn?.addEventListener("click", () => {
    if (!card) return;
    const flipped = card.classList.toggle("is-flipped");
    flipBtn.textContent = flipped ? "Xem mặt trước" : "Lật mặt sau";
    sfx("paper");
  });

  document.body.append(host);
  trapDialogFocus(host);
  window.addEventListener("keydown", onKey, true);
  sfx("paper");
  host.querySelector<HTMLButtonElement>("[data-prop-close]")?.focus({ preventScroll: true });

  activeDispose = close;
  return close;
}
