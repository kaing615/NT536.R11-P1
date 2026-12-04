import type { BubbleStyle, DialogueLine } from "@/engine/types";
import { sfx } from "@/engine/sfx";
import { isReducedMotion } from "./scene-motion";

function speakerIconSvg(speaker: string): string {
  const s = speaker.toUpperCase();
  if (s.includes("ORION")) {
    return `<svg class="speaker-icon" viewBox="0 0 16 16" width="15" height="15" aria-hidden="true"><rect x="2" y="3" width="12" height="10" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M4.5 7L6.5 8.5L4.5 10M8 10H11" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>`;
  }
  if (s.includes("BẢO VỆ") || s.includes("101")) {
    return `<svg class="speaker-icon" viewBox="0 0 16 16" width="15" height="15" aria-hidden="true"><path d="M8 1.5L13 3.5V7.5C13 10.8 10.9 13.4 8 14.5C5.1 13.4 3 10.8 3 7.5V3.5Z" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>`;
  }
  if (s.includes("M.") || s.includes("MINH") || s.includes("103")) {
    return `<svg class="speaker-icon" viewBox="0 0 16 16" width="15" height="15" aria-hidden="true"><circle cx="8" cy="8" r="5.5" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M5 8H11M8 5V11" stroke="currentColor" stroke-width="1.3"/></svg>`;
  }
  if (s.includes("BẠN")) {
    return `<svg class="speaker-icon" viewBox="0 0 16 16" width="15" height="15" aria-hidden="true"><circle cx="8" cy="5.2" r="2.6" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M3.2 13.5C3.6 10.7 5.6 9.4 8 9.4C10.4 9.4 12.4 10.7 12.8 13.5" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>`;
  }
  return `<svg class="speaker-icon" viewBox="0 0 16 16" width="15" height="15" aria-hidden="true"><path d="M3.5 2.5H10L12.5 5V13.5H3.5Z" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M5.5 7.5H10.5M5.5 10H9" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/></svg>`;
}

export function renderOverlayBubble(
  host: HTMLElement,
  line: DialogueLine,
  fontScale: number,
  opts: { instant?: boolean } = {},
): void {
  host.replaceChildren();
  const el = document.createElement("div");
  el.className = `bubble bubble-${line.style ?? "say"} bubble-overlay bubble-enter`;
  el.style.setProperty("--font-scale", String(fontScale));
  el.setAttribute("role", "dialog");
  el.tabIndex = 0;
  el.setAttribute("aria-label", `${line.speaker}: ${line.text}`);

  const sp = document.createElement("span");
  sp.className = "bubble-speaker";
  sp.innerHTML = speakerIconSvg(line.speaker);
  sp.append(document.createTextNode(line.speaker));

  const tx = document.createElement("p");
  tx.className = "bubble-text";

  const hint = document.createElement("p");
  hint.className = "bubble-hint";
  hint.textContent = "Space / E / Click";

  el.append(sp, tx, hint);
  host.append(el);

  const chars = Array.from(line.text);
  if (opts.instant || isReducedMotion() || chars.length <= 2) {
    tx.textContent = line.text;
    el.dataset.typing = "done";
    return;
  }

  const shown = document.createElement("span");
  shown.className = "tw-shown";
  const rest = document.createElement("span");
  rest.className = "tw-rest";
  rest.setAttribute("aria-hidden", "true");
  rest.textContent = line.text;
  tx.append(shown, rest);
  el.dataset.typing = "active";

  const totalMs = Math.min(920, Math.max(220, chars.length * 18));
  const start = performance.now();
  let lastCount = 0;
  let finished = false;

  const finishNow = () => {
    if (finished) return;
    finished = true;
    tx.textContent = line.text;
    el.dataset.typing = "done";
  };

  tx.addEventListener("click", finishNow, { once: true });

  const tick = (now: number) => {
    if (finished || !el.isConnected) return;
    const progress = Math.min(1, (now - start) / totalMs);
    const count = Math.floor(progress * chars.length);
    if (count > lastCount) {
      shown.textContent = chars.slice(0, count).join("");
      rest.textContent = chars.slice(count).join("");
      const ch = chars[count - 1];
      if (ch && ch.trim() && count % 4 === 1) sfx("type");
      lastCount = count;
    }
    if (progress >= 1) {
      finishNow();
      return;
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

export function styleClass(style: BubbleStyle): string {
  return `bubble-${style}`;
}
