import type { PageTransition } from "@/engine/types";

export function applyTransition(
  el: HTMLElement,
  kind: PageTransition | undefined,
  reduced: boolean,
): Promise<void> {
  const type = reduced ? "fade" : kind || "fade";
  el.dataset.transition = type;
  const ms = type === "glitch" ? 150 : type === "fade" ? 280 : 450;
  return new Promise((resolve) => {
    window.setTimeout(() => {
      el.dataset.transition = "";
      resolve();
    }, ms);
  });
}
