import type { PageTransition } from "@/engine/types";
import { isReducedMotion } from "./scene-motion";

const DURATIONS: Record<PageTransition, number> = {
  fade: 220,
  "panel-slide": 280,
  wipe: 300,
  flip: 320,
  zoom: 300,
  glitch: 200,
};

export function applyTransition(
  el: HTMLElement,
  kind: PageTransition | undefined,
  reduced: boolean,
): Promise<void> {
  if (reduced || isReducedMotion()) {
    el.removeAttribute("data-transition");
    return Promise.resolve();
  }
  const type: PageTransition = kind || "fade";
  el.dataset.transition = type;
  const ms = DURATIONS[type] ?? 240;
  return new Promise((resolve) => {
    window.setTimeout(() => {
      el.removeAttribute("data-transition");
      resolve();
    }, ms);
  });
}
