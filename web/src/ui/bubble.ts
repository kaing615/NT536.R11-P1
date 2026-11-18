import type { BubbleStyle, DialogueLine } from "@/engine/types";

export function renderOverlayBubble(
  host: HTMLElement,
  line: DialogueLine,
  fontScale: number,
): void {
  host.replaceChildren();
  const el = document.createElement("div");
  el.className = `bubble bubble-${line.style ?? "say"} bubble-overlay`;
  el.style.setProperty("--font-scale", String(fontScale));
  el.setAttribute("role", "dialog");
  el.tabIndex = 0;
  el.setAttribute("aria-label", `${line.speaker}: ${line.text}`);

  const sp = document.createElement("span");
  sp.className = "bubble-speaker";
  sp.textContent = line.speaker;

  const tx = document.createElement("p");
  tx.className = "bubble-text";
  tx.textContent = line.text;

  const hint = document.createElement("p");
  hint.className = "bubble-hint";
  hint.textContent = "Space / Enter";

  el.append(sp, tx, hint);
  host.append(el);
}

export function styleClass(style: BubbleStyle): string {
  return `bubble-${style}`;
}
