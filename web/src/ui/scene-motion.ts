export function isReducedMotion(): boolean {
  return (
    document.documentElement.dataset.reducedMotion === "1" ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

/**
 * Interactive noir spotlight & subtle light-layer parallax.
 * Only moves decorative `.fx-parallax` light cones inside `.panel-living`,
 * keeping `.panel-bg` and `.hotspot` coordinates 100% static.
 */
export function bindSceneMotion(stage: HTMLElement): () => void {
  let spotlight = stage.querySelector<HTMLElement>(".scene-spotlight");
  if (!spotlight) {
    spotlight = document.createElement("div");
    spotlight.className = "scene-spotlight";
    spotlight.setAttribute("aria-hidden", "true");
    stage.append(spotlight);
  }

  let curX = 50;
  let curY = 50;
  let curPx = 0;
  let curPy = 0;
  let curOp = 0;
  let targetX = 50;
  let targetY = 50;
  let targetPx = 0;
  let targetPy = 0;
  let targetOp = 0;
  let raf = 0;
  let disposed = false;

  const applyVars = () => {
    stage.style.setProperty("--spot-x", `${curX.toFixed(2)}%`);
    stage.style.setProperty("--spot-y", `${curY.toFixed(2)}%`);
    stage.style.setProperty("--spot-opacity", curOp.toFixed(3));
    stage.style.setProperty("--px", curPx.toFixed(4));
    stage.style.setProperty("--py", curPy.toFixed(4));
  };

  const reset = () => {
    cancelAnimationFrame(raf);
    raf = 0;
    curX = targetX = 50;
    curY = targetY = 50;
    curPx = targetPx = 0;
    curPy = targetPy = 0;
    curOp = targetOp = 0;
    applyVars();
  };

  const step = () => {
    raf = 0;
    if (disposed || !stage.isConnected || isReducedMotion()) {
      reset();
      return;
    }
    const ease = 0.16;
    curX += (targetX - curX) * ease;
    curY += (targetY - curY) * ease;
    curPx += (targetPx - curPx) * ease;
    curPy += (targetPy - curPy) * ease;
    curOp += (targetOp - curOp) * ease;
    applyVars();

    if (
      Math.abs(targetX - curX) > 0.05 ||
      Math.abs(targetY - curY) > 0.05 ||
      Math.abs(targetPx - curPx) > 0.002 ||
      Math.abs(targetPy - curPy) > 0.002 ||
      Math.abs(targetOp - curOp) > 0.005
    ) {
      raf = requestAnimationFrame(step);
    }
  };

  const schedule = () => {
    if (!raf && !disposed && !isReducedMotion()) {
      raf = requestAnimationFrame(step);
    }
  };

  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");

  const onMove = (ev: PointerEvent) => {
    if (!finePointer.matches || isReducedMotion()) return;
    const rect = stage.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = Math.max(0, Math.min(1, (ev.clientX - rect.left) / rect.width));
    const ny = Math.max(0, Math.min(1, (ev.clientY - rect.top) / rect.height));
    targetX = nx * 100;
    targetY = ny * 100;
    targetPx = (nx - 0.5) * 2;
    targetPy = (ny - 0.5) * 2;
    targetOp = 1;
    schedule();
  };

  const onLeave = () => {
    targetPx = 0;
    targetPy = 0;
    targetOp = stage.dataset.flashlight === "1" ? 1 : 0;
    schedule();
  };

  stage.addEventListener("pointermove", onMove, { passive: true });
  stage.addEventListener("pointerleave", onLeave);
  applyVars();

  return () => {
    disposed = true;
    cancelAnimationFrame(raf);
    stage.removeEventListener("pointermove", onMove);
    stage.removeEventListener("pointerleave", onLeave);
  };
}

export function spawnClickRipple(
  panel: HTMLElement,
  clientX: number,
  clientY: number,
  kind = "default",
): void {
  if (isReducedMotion()) return;
  const rect = panel.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  const scaleX = panel.offsetWidth ? rect.width / panel.offsetWidth : 1;
  const scaleY = panel.offsetHeight ? rect.height / panel.offsetHeight : 1;
  const x = (clientX - rect.left) / scaleX;
  const y = (clientY - rect.top) / scaleY;
  const el = document.createElement("span");
  el.className = "scene-ripple";
  el.dataset.kind = kind;
  el.setAttribute("aria-hidden", "true");
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;
  panel.append(el);
  let removed = false;
  const cleanup = () => {
    if (removed) return;
    removed = true;
    el.remove();
  };
  el.addEventListener("animationend", cleanup, { once: true });
  window.setTimeout(cleanup, 600);
}

export function spawnFloatingNotice(
  panel: HTMLElement,
  xPct: number,
  yPct: number,
  text: string,
  tone: "pickup" | "secret" | "unlock" = "pickup",
): void {
  if (isReducedMotion()) return;
  const cx = Math.max(14, Math.min(86, xPct));
  const cy = Math.max(16, Math.min(82, yPct));
  const el = document.createElement("span");
  el.className = `scene-float-tag tone-${tone}`;
  el.setAttribute("aria-hidden", "true");
  el.textContent = text;
  el.style.left = `${cx}%`;
  el.style.top = `${cy}%`;
  panel.append(el);
  let removed = false;
  const cleanup = () => {
    if (removed) return;
    removed = true;
    el.remove();
  };
  el.addEventListener("animationend", cleanup, { once: true });
  window.setTimeout(cleanup, 1200);
}

export function triggerStageShake(
  stage: HTMLElement | null,
  kind: "impact" | "wrong" = "impact",
): void {
  if (!stage || isReducedMotion()) return;
  const cls = kind === "wrong" ? "is-stage-shake-wrong" : "is-stage-shake-impact";
  stage.classList.remove("is-stage-shake-impact", "is-stage-shake-wrong");
  void stage.offsetWidth;
  stage.classList.add(cls);
  window.setTimeout(() => stage.classList.remove(cls), 420);
}
