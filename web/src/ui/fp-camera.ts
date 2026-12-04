import type { Game } from "@/engine/game";
import { sfx } from "@/engine/sfx";
import { isReducedMotion } from "./scene-motion";
import { RESET_ICON, syncFullscreenButton, toggleFullscreen } from "./fullscreen";

export interface FirstPersonCamera {
  focusOn: (xPct: number, yPct: number, zoom?: number) => void;
  releaseAutoFocus: () => void;
  reset: () => void;
  toggleFlashlight: () => void;
  dispose: () => void;
}

const MIN_ZOOM = 1;
const MAX_ZOOM = 2.1;
const MOVE_KEYS = new Set([
  "KeyW",
  "KeyA",
  "KeyS",
  "KeyD",
  "ArrowUp",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
]);

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

export function bindFirstPersonCamera(
  stage: HTMLElement,
  board: HTMLElement,
  game: Game,
): FirstPersonCamera {
  let zoom = 1;
  let targetZoom = 1;
  let panX = 0;
  let targetPanX = 0;
  let panY = 0;
  let targetPanY = 0;
  let lookX = 0;
  let targetLookX = 0;
  let lookY = 0;
  let targetLookY = 0;
  let bobPhase = 0;
  let bobY = 0;
  let lastStepAt = 0;
  let wasAutoFocus = false;
  let kbUsed = false;
  let disposed = false;
  let raf = 0;
  let lastTs = 0;

  const heldKeys = new Set<string>();
  let focusedTarget: HTMLElement | null = null;

  // Diegetic viewfinder HUD inside the stage
  const controls = document.createElement("div");
  controls.className = "fp-controls";
  controls.setAttribute("role", "group");
  controls.setAttribute("aria-label", "Điều khiển góc nhìn");
  controls.innerHTML = `
    <button type="button" class="fp-btn" data-fp="zoom-out" title="Thu nhỏ góc nhìn (S)" aria-label="Thu nhỏ góc nhìn">
      <svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true"><path d="M3 8H13" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>
    </button>
    <span class="fp-zoom-val" data-fp-zoom aria-hidden="true">1.0x</span>
    <button type="button" class="fp-btn" data-fp="zoom-in" title="Phóng to cận cảnh (W)" aria-label="Phóng to cận cảnh">
      <svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true"><path d="M8 3V13M3 8H13" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>
    </button>
    <button type="button" class="fp-btn" data-fp="flashlight" title="Bật hoặc tắt đèn pin (F)" aria-label="Bật đèn pin" aria-pressed="false">
      <svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true"><path d="M3 6.5H7.5L11 4V12L7.5 9.5H3Z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><path d="M12.5 5.5L14 4.5M12.5 8H14.5M12.5 10.5L14 11.5" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>
    </button>
    <button type="button" class="fp-btn" data-fp="reset" title="Đặt lại toàn cảnh (R)" aria-label="Đặt lại toàn cảnh" disabled>
      ${RESET_ICON}
    </button>
    <button type="button" class="fp-btn" data-fp="fullscreen" title="Toàn màn hình (Alt+Enter)" aria-label="Toàn màn hình" aria-pressed="false"></button>
  `;

  const compass = document.createElement("div");
  compass.className = "fp-compass";
  compass.setAttribute("aria-hidden", "true");
  compass.innerHTML = `<span class="fp-compass-bar" data-fp-compass></span>`;

  const crosshair = document.createElement("div");
  crosshair.className = "fp-crosshair";
  crosshair.setAttribute("aria-hidden", "true");

  const focusPrompt = document.createElement("div");
  focusPrompt.className = "fp-focus-prompt";
  focusPrompt.setAttribute("aria-hidden", "true");

  const hint = document.createElement("div");
  hint.className = "fp-hint";
  hint.setAttribute("aria-hidden", "true");
  hint.textContent = "WASD di chuyển   Cuộn chuột zoom   F đèn pin   E tương tác";

  stage.append(controls, compass, crosshair, focusPrompt, hint);

  const zoomLabel = controls.querySelector<HTMLElement>("[data-fp-zoom]")!;
  const resetBtn = controls.querySelector<HTMLButtonElement>('[data-fp="reset"]')!;
  const flashBtn = controls.querySelector<HTMLButtonElement>('[data-fp="flashlight"]')!;
  const fullBtn = controls.querySelector<HTMLButtonElement>('[data-fp="fullscreen"]')!;
  const unbindFullscreen = syncFullscreenButton(fullBtn);
  const compassBar = compass.querySelector<HTMLElement>("[data-fp-compass]")!;

  const canControl = (target: EventTarget | null): boolean => {
    if (game.overlay !== null) return false;
    if (document.getElementById("settings-modal")) return false;
    if (document.querySelector("dialog[open], .prop-inspector")) return false;
    const inv = document.getElementById("hud-inv");
    const note = document.getElementById("hud-note");
    if ((inv && !inv.hidden) || (note && !note.hidden)) return false;
    const el = target as HTMLElement | null;
    if (el?.closest('input, textarea, select, [contenteditable], [role="radio"]')) return false;
    return true;
  };

  const updateCenterTarget = () => {
    const active = !isReducedMotion() && (zoom > 1.08 || kbUsed);
    crosshair.classList.toggle("is-active", active);
    if (!active || game.activeDialogueId || game.overlay) {
      if (focusedTarget) {
        focusedTarget.classList.remove("is-fp-target");
        focusedTarget = null;
      }
      crosshair.classList.remove("has-target");
      focusPrompt.classList.remove("is-visible");
      return;
    }

    const sr = stage.getBoundingClientRect();
    if (!sr.width || !sr.height) return;
    const cx = sr.left + sr.width / 2;
    const cy = sr.top + sr.height / 2;
    const maxDist = Math.hypot(sr.width * 0.24, sr.height * 0.24);

    let best: HTMLElement | null = null;
    let bestDist = Infinity;
    for (const el of board.querySelectorAll<HTMLElement>(".hotspot, .scene-object")) {
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) continue;
      const ex = r.left + r.width / 2;
      const ey = r.top + r.height / 2;
      const inside = cx >= r.left && cx <= r.right && cy >= r.top && cy <= r.bottom;
      const d = inside ? 0 : Math.hypot(ex - cx, ey - cy);
      if (d < maxDist && d < bestDist) {
        bestDist = d;
        best = el;
      }
    }

    if (focusedTarget !== best) {
      focusedTarget?.classList.remove("is-fp-target");
      focusedTarget = best;
      focusedTarget?.classList.add("is-fp-target");
    }

    const label = best?.getAttribute("aria-label") || "";
    crosshair.classList.toggle("has-target", Boolean(best));
    if (best && label) {
      focusPrompt.textContent = `[E] ${label}`;
      focusPrompt.classList.add("is-visible");
    } else {
      focusPrompt.classList.remove("is-visible");
    }
  };

  const applyTransform = () => {
    if (isReducedMotion()) {
      board.style.removeProperty("--cam-tx");
      board.style.removeProperty("--cam-ty");
      board.style.removeProperty("--cam-zoom");
      board.style.removeProperty("--cam-ry");
      board.style.removeProperty("--cam-rx");
      board.style.removeProperty("--cam-bob");
      zoomLabel.textContent = "1.0x";
      resetBtn.disabled = true;
      compass.classList.remove("is-visible");
      updateCenterTarget();
      return;
    }

    const maxPct = zoom > 1 ? ((zoom - 1) / (2 * zoom)) * 100 : 0;
    const txPct = -panX * maxPct;
    const tyPct = -panY * maxPct;
    const tiltAtten = Math.max(0.25, 1 - (zoom - 1) * 0.65);
    const ry = lookX * 2.1 * tiltAtten;
    const rx = -lookY * 1.3 * tiltAtten;

    board.style.setProperty("--cam-tx", `${txPct.toFixed(3)}%`);
    board.style.setProperty("--cam-ty", `${tyPct.toFixed(3)}%`);
    board.style.setProperty("--cam-zoom", zoom.toFixed(4));
    board.style.setProperty("--cam-ry", `${ry.toFixed(3)}deg`);
    board.style.setProperty("--cam-rx", `${rx.toFixed(3)}deg`);
    board.style.setProperty("--cam-bob", `${bobY.toFixed(2)}px`);

    zoomLabel.textContent = `${zoom.toFixed(1)}x`;
    resetBtn.disabled = zoom <= 1.02 && Math.abs(panX) < 0.02 && Math.abs(panY) < 0.02;
    compass.classList.toggle("is-visible", zoom > 1.04);
    const widthPct = clamp(100 / zoom, 35, 100);
    const leftPct = ((panX + 1) / 2) * (100 - widthPct);
    compassBar.style.width = `${widthPct.toFixed(1)}%`;
    compassBar.style.left = `${leftPct.toFixed(1)}%`;

    updateCenterTarget();
    stage.parentElement?.dispatchEvent(new CustomEvent("orion:camera-move"));
  };

  const step = (ts: number) => {
    raf = 0;
    if (disposed || !stage.isConnected) return;
    if (isReducedMotion()) {
      zoom = targetZoom = 1;
      panX = targetPanX = 0;
      panY = targetPanY = 0;
      lookX = targetLookX = 0;
      lookY = targetLookY = 0;
      bobY = 0;
      heldKeys.clear();
      applyTransform();
      return;
    }

    const dt = lastTs ? Math.min(0.05, (ts - lastTs) / 1000) : 0.016;
    lastTs = ts;

    let moving = false;
    if (canControl(document.activeElement)) {
      if (heldKeys.has("KeyW")) {
        targetZoom = clamp(targetZoom + 1.1 * dt, MIN_ZOOM, MAX_ZOOM);
        if (targetZoom >= MAX_ZOOM - 0.05) targetPanY = clamp(targetPanY - 1.2 * dt, -1, 1);
        moving = true;
      }
      if (heldKeys.has("KeyS")) {
        targetZoom = clamp(targetZoom - 1.1 * dt, MIN_ZOOM, MAX_ZOOM);
        moving = true;
      }
      if (heldKeys.has("KeyA") || heldKeys.has("ArrowLeft")) {
        if (targetZoom < 1.35) targetZoom = 1.35;
        targetPanX = clamp(targetPanX - 1.65 * dt, -1, 1);
        moving = true;
      }
      if (heldKeys.has("KeyD") || heldKeys.has("ArrowRight")) {
        if (targetZoom < 1.35) targetZoom = 1.35;
        targetPanX = clamp(targetPanX + 1.65 * dt, -1, 1);
        moving = true;
      }
      if (heldKeys.has("ArrowUp")) {
        if (targetZoom < 1.35) targetZoom = 1.35;
        targetPanY = clamp(targetPanY - 1.45 * dt, -1, 1);
        moving = true;
      }
      if (heldKeys.has("ArrowDown")) {
        if (targetZoom < 1.35) targetZoom = 1.35;
        targetPanY = clamp(targetPanY + 1.45 * dt, -1, 1);
        moving = true;
      }
    }

    if (moving) {
      kbUsed = true;
      stage.classList.add("is-fp-interacted");
      bobPhase += dt * 11.5;
      bobY = Math.sin(bobPhase) * 3.2;
      if (ts - lastStepAt > 430) {
        lastStepAt = ts;
        sfx("step");
      }
    } else {
      bobY *= 0.78;
      if (Math.abs(bobY) < 0.04) bobY = 0;
    }

    if (targetZoom <= 1.02) {
      targetPanX *= 0.85;
      targetPanY *= 0.85;
    }

    const ease = 1 - Math.exp(-12 * dt);
    zoom += (targetZoom - zoom) * ease;
    panX += (targetPanX - panX) * ease;
    panY += (targetPanY - panY) * ease;
    lookX += (targetLookX - lookX) * ease;
    lookY += (targetLookY - lookY) * ease;

    applyTransform();

    const settled =
      !moving &&
      Math.abs(targetZoom - zoom) < 0.002 &&
      Math.abs(targetPanX - panX) < 0.002 &&
      Math.abs(targetPanY - panY) < 0.002 &&
      Math.abs(targetLookX - lookX) < 0.003 &&
      Math.abs(targetLookY - lookY) < 0.003 &&
      bobY === 0;

    if (!settled) {
      raf = requestAnimationFrame(step);
    } else {
      zoom = targetZoom;
      panX = targetPanX;
      panY = targetPanY;
      lookX = targetLookX;
      lookY = targetLookY;
      lastTs = 0;
      applyTransform();
    }
  };

  const kick = () => {
    if (!raf && !disposed) {
      lastTs = 0;
      raf = requestAnimationFrame(step);
    }
  };

  const reset = () => {
    wasAutoFocus = false;
    kbUsed = false;
    targetZoom = 1;
    targetPanX = 0;
    targetPanY = 0;
    kick();
  };

  const focusOn = (xPct: number, yPct: number, z = 1.4) => {
    if (isReducedMotion()) return;
    if (targetZoom <= 1.15) wasAutoFocus = true;
    targetZoom = clamp(Math.max(targetZoom, z), MIN_ZOOM, MAX_ZOOM);
    targetPanX = clamp((xPct - 50) / 38, -1, 1);
    targetPanY = clamp((yPct - 50) / 38, -1, 1);
    stage.classList.add("is-fp-interacted");
    kick();
  };

  const releaseAutoFocus = () => {
    if (!wasAutoFocus) return;
    wasAutoFocus = false;
    targetZoom = 1;
    targetPanX = 0;
    targetPanY = 0;
    kick();
  };

  const toggleFlashlight = () => {
    const on = stage.dataset.flashlight !== "1";
    stage.dataset.flashlight = on ? "1" : "0";
    flashBtn.setAttribute("aria-pressed", String(on));
    stage.classList.add("is-fp-interacted");
    sfx("switch");
  };

  // Pointer look + drag-to-pan + wheel zoom
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
  let dragStart: { x: number; y: number; px: number; py: number; active: boolean } | null = null;
  let suppressClick = false;

  const onPointerMove = (ev: PointerEvent) => {
    const rect = stage.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    if (dragStart) {
      const dx = ev.clientX - dragStart.x;
      const dy = ev.clientY - dragStart.y;
      if (!dragStart.active && Math.hypot(dx, dy) > 7) {
        dragStart.active = true;
        stage.classList.add("is-dragging", "is-fp-interacted");
        if (targetZoom < 1.3) targetZoom = 1.3;
        wasAutoFocus = false;
      }
      if (dragStart.active) {
        targetPanX = clamp(dragStart.px - (dx / rect.width) * 2.2, -1, 1);
        targetPanY = clamp(dragStart.py - (dy / rect.height) * 2.2, -1, 1);
        kick();
        return;
      }
    }

    if (finePointer.matches && !isReducedMotion()) {
      const nx = clamp((ev.clientX - rect.left) / rect.width, 0, 1);
      const ny = clamp((ev.clientY - rect.top) / rect.height, 0, 1);
      targetLookX = (nx - 0.5) * 2;
      targetLookY = (ny - 0.5) * 2;
      kick();
    }
  };

  const onPointerDown = (ev: PointerEvent) => {
    if (isReducedMotion() || game.overlay !== null) return;
    if (ev.button !== 0 && ev.button !== 2) return;
    const t = ev.target as HTMLElement;
    if (t.closest(".fp-controls, .dialogue-layer")) return;
    dragStart = { x: ev.clientX, y: ev.clientY, px: targetPanX, py: targetPanY, active: false };
  };

  const onPointerUp = () => {
    if (dragStart?.active) {
      suppressClick = true;
      window.setTimeout(() => {
        suppressClick = false;
      }, 60);
    }
    dragStart = null;
    stage.classList.remove("is-dragging");
  };

  const onClickCapture = (ev: MouseEvent) => {
    if (!suppressClick) return;
    suppressClick = false;
    ev.stopPropagation();
    ev.preventDefault();
  };

  const onPointerLeave = () => {
    onPointerUp();
    targetLookX = 0;
    targetLookY = 0;
    kick();
  };

  const onWheel = (ev: WheelEvent) => {
    if (isReducedMotion() || !canControl(ev.target)) return;
    const t = ev.target as HTMLElement;
    if (t.closest(".dialogue-layer, .fp-controls")) return;
    ev.preventDefault();
    const rect = stage.getBoundingClientRect();
    const dir = ev.deltaY < 0 ? 1 : -1;
    const nextZoom = clamp(targetZoom + dir * 0.18, MIN_ZOOM, MAX_ZOOM);
    if (nextZoom === targetZoom) return;
    wasAutoFocus = false;
    stage.classList.add("is-fp-interacted");
    if (dir > 0 && rect.width && rect.height) {
      const nx = clamp((ev.clientX - rect.left) / rect.width, 0, 1) * 2 - 1;
      const ny = clamp((ev.clientY - rect.top) / rect.height, 0, 1) * 2 - 1;
      targetPanX = clamp(targetPanX + (nx - targetPanX) * 0.35, -1, 1);
      targetPanY = clamp(targetPanY + (ny - targetPanY) * 0.35, -1, 1);
    }
    targetZoom = nextZoom;
    kick();
  };

  const onDblClick = (ev: MouseEvent) => {
    if (isReducedMotion() || !canControl(ev.target)) return;
    const t = ev.target as HTMLElement;
    if (t.closest(".hotspot, .scene-object, .fp-controls, .dialogue-layer")) return;
    if (targetZoom > 1.12) {
      reset();
      sfx("click");
      return;
    }
    const rect = stage.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = clamp((ev.clientX - rect.left) / rect.width, 0, 1) * 2 - 1;
    const ny = clamp((ev.clientY - rect.top) / rect.height, 0, 1) * 2 - 1;
    targetZoom = 1.55;
    targetPanX = nx;
    targetPanY = ny;
    stage.classList.add("is-fp-interacted");
    sfx("click");
    kick();
  };

  const onKeyDown = (ev: KeyboardEvent) => {
    if (!canControl(ev.target)) return;
    if (ev.code === "KeyF" && !ev.repeat) {
      ev.preventDefault();
      toggleFlashlight();
      return;
    }
    if ((ev.code === "KeyR" || ev.code === "Digit0") && !ev.repeat) {
      ev.preventDefault();
      reset();
      sfx("click");
      return;
    }
    if (ev.code === "KeyE" && !ev.repeat) {
      if (!game.activeDialogueId && focusedTarget) {
        ev.preventDefault();
        focusedTarget.click();
      }
      return;
    }
    if (MOVE_KEYS.has(ev.code)) {
      if (isReducedMotion()) return;
      ev.preventDefault();
      wasAutoFocus = false;
      heldKeys.add(ev.code);
      kick();
    }
  };

  const onKeyUp = (ev: KeyboardEvent) => {
    heldKeys.delete(ev.code);
  };

  const onBlur = () => {
    heldKeys.clear();
    onPointerUp();
  };

  controls.querySelector('[data-fp="zoom-in"]')?.addEventListener("click", () => {
    if (isReducedMotion()) return;
    wasAutoFocus = false;
    targetZoom = clamp(targetZoom + 0.25, MIN_ZOOM, MAX_ZOOM);
    stage.classList.add("is-fp-interacted");
    sfx("click");
    kick();
  });
  controls.querySelector('[data-fp="zoom-out"]')?.addEventListener("click", () => {
    if (isReducedMotion()) return;
    wasAutoFocus = false;
    targetZoom = clamp(targetZoom - 0.25, MIN_ZOOM, MAX_ZOOM);
    sfx("click");
    kick();
  });
  flashBtn.addEventListener("click", toggleFlashlight);
  resetBtn.addEventListener("click", () => {
    reset();
    sfx("click");
  });
  fullBtn.addEventListener("click", (ev) => {
    (ev.currentTarget as HTMLElement).blur();
    sfx("click");
    void toggleFullscreen();
  });

  stage.addEventListener("pointermove", onPointerMove, { passive: true });
  stage.addEventListener("pointerdown", onPointerDown);
  window.addEventListener("pointerup", onPointerUp);
  stage.addEventListener("click", onClickCapture, true);
  stage.addEventListener("pointerleave", onPointerLeave);
  stage.addEventListener("wheel", onWheel, { passive: false });
  stage.addEventListener("dblclick", onDblClick);
  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
  window.addEventListener("blur", onBlur);

  applyTransform();

  return {
    focusOn,
    releaseAutoFocus,
    reset,
    toggleFlashlight,
    dispose: () => {
      disposed = true;
      cancelAnimationFrame(raf);
      stage.removeEventListener("pointermove", onPointerMove);
      stage.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointerup", onPointerUp);
      stage.removeEventListener("click", onClickCapture, true);
      stage.removeEventListener("pointerleave", onPointerLeave);
      stage.removeEventListener("wheel", onWheel);
      stage.removeEventListener("dblclick", onDblClick);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
      unbindFullscreen();
      controls.remove();
      compass.remove();
      crosshair.remove();
      focusPrompt.remove();
      hint.remove();
      delete stage.dataset.flashlight;
      stage.classList.remove("is-dragging", "is-fp-interacted");
      board.style.removeProperty("--cam-tx");
      board.style.removeProperty("--cam-ty");
      board.style.removeProperty("--cam-zoom");
      board.style.removeProperty("--cam-ry");
      board.style.removeProperty("--cam-rx");
      board.style.removeProperty("--cam-bob");
    },
  };
}
