import type { PageTransition } from "@/engine/types";

export function applyTransition(
  el: HTMLElement,
  kind: PageTransition | undefined,
  reduced: boolean,
): Promise<void> {
  if (reduced || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return Promise.resolve();
  const type = kind || "fade";
  el.dataset.transition = type;
  const ms = 240;
  return new Promise((resolve) => {
    window.setTimeout(() => {
      el.dataset.transition = "";
      resolve();
    }, ms);
  });
}
