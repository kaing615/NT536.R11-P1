import * as THREE from "three";
import type { Game } from "@/engine/game";
import { evalCondition } from "@/engine/conditions";
import { canEnterStage } from "@/engine/state-machine";
import { sfx } from "@/engine/sfx";
import type { HotspotDef, SaveData, StageId } from "@/engine/types";
import { buildFloor7, detectRoom, ROOM_ZONES } from "./floor7";
import { RESET_ICON, syncFullscreenButton, toggleFullscreen } from "@/ui/fullscreen";
import type { Interactable3D, RoomPageId, World3DController } from "./types";

const WALK_KEYS = new Set([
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

export function mountWorld3D(
  stage: HTMLElement,
  mountEl: HTMLElement,
  game: Game,
  handlers: {
    onRoomWalked: (pageId: RoomPageId, stage: StageId) => void;
    onSwitchTo2D: () => void;
  },
): World3DController {
  const host = document.createElement("div");
  host.className = "scene-3d-host";
  stage.append(host);

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.32;
  renderer.domElement.className = "scene-3d-canvas";
  renderer.domElement.setAttribute("aria-label", "Không gian điều tra 3D tầng 7");
  host.append(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0d1c24);
  scene.fog = new THREE.FogExp2(0x101f28, 0.022);

  const camera = new THREE.PerspectiveCamera(62, 16 / 9, 0.1, 40);
  camera.rotation.order = "YXZ";
  scene.add(camera);

  // Player 3D Flashlight attached to camera
  const flashlight = new THREE.SpotLight(0xffe6b8, 0, 14, Math.PI / 5.2, 0.52, 1.2);
  flashlight.position.set(0.12, -0.08, 0);
  flashlight.target.position.set(0, -0.05, -1);
  camera.add(flashlight, flashlight.target);

  let flashlightOn = false;
  let pausedByInspector = false;
  let externalPause = Boolean(game.overlay);
  let relockAfterInspector = false;
  let relockAfterOverlay = false;
  let disposed = false;
  let currentRoom: RoomPageId = (ROOM_ZONES.find((r) => r.pageId === game.save.pageId)?.pageId ??
    "page_office") as RoomPageId;
  const held = new Set<string>();

  const requestLockSafe = () => {
    try {
      const res = renderer.domElement.requestPointerLock?.() as unknown as Promise<void> | undefined;
      if (res && typeof res.catch === "function") res.catch(() => {});
    } catch {
      /* Browser may decline pointer lock outside user gesture */
    }
  };

  // Floating notice helper inside stage
  const showNotice = (text: string) => {
    const tag = document.createElement("span");
    tag.className = "scene-float-tag tone-pickup scene-3d-notice";
    tag.setAttribute("aria-hidden", "true");
    tag.textContent = text;
    tag.style.left = "50%";
    tag.style.top = "42%";
    stage.append(tag);
    window.setTimeout(() => tag.remove(), 1150);
  };

  const floor = buildFloor7(
    scene,
    (msg) => showNotice(msg),
    (p) => {
      pausedByInspector = p;
      if (p) {
        held.clear();
        relockAfterInspector = document.pointerLockElement === renderer.domElement;
        if (relockAfterInspector) document.exitPointerLock();
      } else if (relockAfterInspector) {
        relockAfterInspector = false;
        requestLockSafe();
      }
    },
  );

  // Material highlight cache for aimed 3D object (replaces chunky aim torus)
  const highlightedMats = new Map<
    THREE.MeshStandardMaterial,
    { hex: number; intensity: number }
  >();
  let highlightedRoot: THREE.Object3D | null = null;

  const clearAimHighlight = () => {
    for (const [mat, saved] of highlightedMats.entries()) {
      mat.emissive.setHex(saved.hex);
      mat.emissiveIntensity = saved.intensity;
    }
    highlightedMats.clear();
    highlightedRoot = null;
  };

  const applyAimHighlight = (root: THREE.Object3D) => {
    if (highlightedRoot === root) return;
    clearAimHighlight();
    highlightedRoot = root;
    root.traverse((node) => {
      const mesh = node as THREE.Mesh;
      if (!mesh.isMesh) return;
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const m of mats) {
        if (!(m instanceof THREE.MeshStandardMaterial)) continue;
        if (m.transparent && m.opacity < 0.3) continue;
        if (!highlightedMats.has(m)) {
          highlightedMats.set(m, {
            hex: m.emissive.getHex(),
            intensity: m.emissiveIntensity,
          });
        }
        m.emissive.setHex(0xdfb779);
        m.emissiveIntensity = Math.max(m.emissiveIntensity, 0.32);
      }
    });
  };

  // Diegetic 3D Controls, Minimap, Crosshair, Prompt, Hint
  const controls = document.createElement("div");
  controls.className = "fp-controls";
  controls.setAttribute("role", "group");
  controls.setAttribute("aria-label", "Điều khiển góc nhìn 3D");
  controls.innerHTML = `
    <button type="button" class="fp-btn fp-btn-text" data-fp3d="fps" title="Khóa chuột xoay 360 độ (C)" aria-pressed="false">FPS</button>
    <button type="button" class="fp-btn" data-fp3d="flashlight" title="Bật hoặc tắt đèn pin (F)" aria-label="Bật đèn pin" aria-pressed="false">
      <svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true"><path d="M3 6.5H7.5L11 4V12L7.5 9.5H3Z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><path d="M12.5 5.5L14 4.5M12.5 8H14.5M12.5 10.5L14 11.5" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>
    </button>
    <button type="button" class="fp-btn" data-fp3d="reset" title="Đặt lại vị trí trong phòng (R)" aria-label="Đặt lại vị trí">
      ${RESET_ICON}
    </button>
    <button type="button" class="fp-btn" data-fp3d="fullscreen" title="Toàn màn hình (Alt+Enter)" aria-label="Toàn màn hình" aria-pressed="false"></button>
    <button type="button" class="fp-btn fp-btn-text" data-fp3d="mode2d" title="Chuyển về chế độ minh họa 2D">2D</button>
  `;

  const minimap = document.createElement("div");
  minimap.className = "fp-minimap";
  minimap.setAttribute("aria-hidden", "true");
  minimap.innerHTML = `
    <svg viewBox="-10.5 -5.5 20 16" focusable="false">
      <rect x="-9.5" y="-4.5" width="6" height="8" class="mm-room" data-mm="page_guard"/>
      <rect x="-3.5" y="-4.5" width="7" height="8" class="mm-room" data-mm="page_office"/>
      <rect x="-9.5" y="3.5" width="6" height="6" class="mm-room" data-mm="page_archive"/>
      <rect x="-3.5" y="3.5" width="7" height="6" class="mm-room" data-mm="page_hacker"/>
      <rect x="3.5" y="-4.5" width="5" height="14" class="mm-room" data-mm="page_door"/>
      <line x1="-1.65" y1="-4.5" x2="1.65" y2="-4.5" class="mm-window"/>
      <line x1="-3.5" y1="-1.7" x2="-3.5" y2="-0.5" class="mm-door" data-mm-door="guard"/>
      <line x1="-8.2" y1="3.5" x2="-7.0" y2="3.5" class="mm-door" data-mm-door="archive"/>
      <line x1="-3.5" y1="5.9" x2="-3.5" y2="7.1" class="mm-door" data-mm-door="tech"/>
      <line x1="3.5" y1="-1.7" x2="3.5" y2="-0.5" class="mm-door" data-mm-door="exit_office"/>
      <line x1="3.5" y1="5.9" x2="3.5" y2="7.1" class="mm-door" data-mm-door="exit_tech"/>
      <g class="mm-player" data-mm-player>
        <polygon points="0,-0.8 -0.55,0.45 0.55,0.45" fill="#dfb779"/>
      </g>
    </svg>
  `;

  const crosshair = document.createElement("div");
  crosshair.className = "fp-crosshair is-active";
  crosshair.setAttribute("aria-hidden", "true");

  const focusPrompt = document.createElement("div");
  focusPrompt.className = "fp-focus-prompt";
  focusPrompt.setAttribute("aria-hidden", "true");

  const hint = document.createElement("div");
  hint.className = "fp-hint";
  hint.setAttribute("aria-hidden", "true");
  hint.innerHTML =
    "<kbd>WASD</kbd> Đi bộ <kbd>C / FPS</kbd> Khóa chuột <kbd>E / Click</kbd> Tương tác <kbd>F</kbd> Đèn pin";

  stage.append(controls, minimap, crosshair, focusPrompt, hint);

  const fpsBtn = controls.querySelector<HTMLButtonElement>('[data-fp3d="fps"]')!;
  const flashBtn = controls.querySelector<HTMLButtonElement>('[data-fp3d="flashlight"]')!;
  const fullBtn = controls.querySelector<HTMLButtonElement>('[data-fp3d="fullscreen"]')!;
  const unbindFullscreen = syncFullscreenButton(fullBtn);
  const playerMarker = minimap.querySelector<SVGGElement>("[data-mm-player]")!;

  // Player state
  let yaw = 0;
  let pitch = -0.09;
  const pos = new THREE.Vector3(0, 1.62, 2.95);
  let bobPhase = 0;
  let lastStepAt = 0;
  let dirtyProjection = true;

  const raycaster = new THREE.Raycaster();
  const pointerNdc = new THREE.Vector2(0, 0);
  let usePointerRay = false;
  let aimed: Interactable3D | null = null;

  const syncMiniMap = () => {
    minimap.querySelectorAll<SVGRectElement>("[data-mm]").forEach((r) => {
      r.classList.toggle("is-current", r.dataset.mm === currentRoom);
    });
    minimap.querySelectorAll<SVGLineElement>("[data-mm-door]").forEach((line) => {
      const d = floor.doors.get(line.dataset.mmDoor as "guard");
      line.classList.toggle("is-open", Boolean(d?.unlocked));
    });
    const deg = (-yaw * 180) / Math.PI;
    playerMarker.setAttribute("transform", `translate(${pos.x.toFixed(2)} ${pos.z.toFixed(2)}) rotate(${deg.toFixed(1)})`);
  };

  const teleportToRoom = (pageId: string) => {
    const zone = ROOM_ZONES.find((r) => r.pageId === pageId) ?? ROOM_ZONES[0];
    currentRoom = zone.pageId;
    pos.set(zone.spawn.x, 1.62, zone.spawn.z);
    yaw = zone.spawn.yaw;
    pitch = zone.spawn.pitch;
    camera.position.copy(pos);
    camera.rotation.set(pitch, yaw, 0, "YXZ");
    dirtyProjection = true;
    syncMiniMap();
  };

  const isActiveInteractable = (item: Interactable3D): boolean => {
    const f = game.save.flags;
    if (item.id === "prop_mug_after") return Boolean(f.got_scrap_b);
    if (item.id === "prop_frame_after") return Boolean(f.got_scrap_c);
    if (item.kind === "prop") return true;
    const page = game.getPage();
    if (!page || !item.hotspotIds?.length) return false;
    const activeSet = new Set<string>();
    for (const p of page.panels) {
      for (const hs of p.hotspots ?? []) {
        if (evalCondition(hs.when, game.save)) activeSet.add(hs.id);
      }
    }
    return item.hotspotIds.some((id) => activeSet.has(id));
  };

  const findHotspotDef = (item: Interactable3D): HotspotDef | null => {
    const page = game.getPage();
    if (!page || !item.hotspotIds?.length) return null;
    for (const p of page.panels) {
      for (const hs of p.hotspots ?? []) {
        if (item.hotspotIds.includes(hs.id) && evalCondition(hs.when, game.save)) return hs;
      }
    }
    return null;
  };

  const activateItem = (item: Interactable3D) => {
    if (item.kind === "prop") {
      item.onPropInteract?.();
      dirtyProjection = true;
      return;
    }
    const hs = findHotspotDef(item);
    if (!hs) return;
    if (hs.action.type === "dialogue" && hs.id.includes("locked")) {
      sfx("wrong");
    } else if (hs.action.type !== "goto") {
      sfx("click");
    }
    if (hs.action.type === "pickup") showNotice("+1 Vật chứng");
    if (hs.action.type === "secret") showNotice("Hồ sơ ẩn!");
    game.runAction(hs.action);
  };

  const projectHotspots = () => {
    dirtyProjection = false;
    camera.updateMatrixWorld();
    const btns = mountEl.querySelectorAll<HTMLButtonElement>(".comic-panel .hotspot");
    const itemByHs = new Map<string, Interactable3D>();
    for (const item of floor.interactables) {
      for (const hid of item.hotspotIds ?? []) itemByHs.set(hid, item);
    }

    const v = new THREE.Vector3();
    for (const btn of btns) {
      const id = btn.dataset.hotspotId ?? "";
      const item = itemByHs.get(id);
      if (!item) {
        btn.style.opacity = "0";
        btn.style.pointerEvents = "none";
        continue;
      }
      v.copy(item.anchor).project(camera);
      if (v.z > 1 || v.z < -1 || Math.abs(v.x) > 1.15 || Math.abs(v.y) > 1.15) {
        btn.style.left = "-200%";
        btn.style.top = "-200%";
        btn.style.pointerEvents = "none";
        continue;
      }
      btn.style.opacity = "";
      const xPct = clamp((v.x * 0.5 + 0.5) * 100, 4, 96);
      const yPct = clamp((-v.y * 0.5 + 0.5) * 100, 6, 94);
      const wPct = 6.5;
      const hPct = 9;
      btn.style.left = `${(xPct - wPct / 2).toFixed(2)}%`;
      btn.style.top = `${(yPct - hPct / 2).toFixed(2)}%`;
      btn.style.width = `${wPct}%`;
      btn.style.height = `${hPct}%`;
      btn.style.pointerEvents = "auto";
    }
    mountEl.dispatchEvent(new CustomEvent("orion:camera-move"));
  };

  const resize = () => {
    const w = stage.clientWidth || 1280;
    const h = stage.clientHeight || 720;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    dirtyProjection = true;
  };
  const ro = new ResizeObserver(resize);
  ro.observe(stage);

  // Movement collision check
  const playerRadius = 0.3;
  const isBlocked = (nx: number, nz: number): boolean => {
    for (const c of floor.colliders) {
      if (c.doorId && floor.doors.get(c.doorId)?.unlocked) continue;
      if (
        nx + playerRadius > c.minX &&
        nx - playerRadius < c.maxX &&
        nz + playerRadius > c.minZ &&
        nz - playerRadius < c.maxZ
      ) {
        return true;
      }
    }
    return false;
  };

  const canControl = (target: EventTarget | null): boolean => {
    if (externalPause || pausedByInspector || game.overlay !== null) return false;
    if (document.getElementById("settings-modal")) return false;
    if (document.querySelector("dialog[open], .prop-inspector")) return false;
    const inv = document.getElementById("hud-inv");
    const note = document.getElementById("hud-note");
    if ((inv && !inv.hidden) || (note && !note.hidden)) return false;
    const el = target as HTMLElement | null;
    if (el?.closest('input, textarea, select, [contenteditable], [role="radio"]')) return false;
    return true;
  };

  // Input listeners
  let dragging = false;
  let dragStart = { x: 0, y: 0, yaw: 0, pitch: 0 };
  let suppressClick = false;

  const onPointerDown = (ev: PointerEvent) => {
    if (!canControl(ev.target)) return;
    if (ev.button !== 0 && ev.button !== 2) return;
    if ((ev.target as HTMLElement).closest(".fp-controls, .dialogue-layer")) return;
    dragStart = { x: ev.clientX, y: ev.clientY, yaw, pitch };
    dragging = false;
  };

  const onPointerMove = (ev: PointerEvent) => {
    if (document.pointerLockElement === renderer.domElement) {
      yaw -= ev.movementX * 0.0024;
      pitch = clamp(pitch - ev.movementY * 0.0022, -1.15, 1.15);
      dirtyProjection = true;
      usePointerRay = false;
      return;
    }

    const r = renderer.domElement.getBoundingClientRect();
    if (r.width && r.height) {
      pointerNdc.x = ((ev.clientX - r.left) / r.width) * 2 - 1;
      pointerNdc.y = -((ev.clientY - r.top) / r.height) * 2 + 1;
      usePointerRay = true;
    }

    if (ev.buttons === 1 || ev.buttons === 2) {
      const dx = ev.clientX - dragStart.x;
      const dy = ev.clientY - dragStart.y;
      if (!dragging && Math.hypot(dx, dy) > 6 && !(ev.target as HTMLElement).closest(".fp-controls, .dialogue-layer")) {
        dragging = true;
        stage.classList.add("is-dragging");
      }
      if (dragging) {
        yaw = dragStart.yaw + dx * 0.0042;
        pitch = clamp(dragStart.pitch + dy * 0.0036, -1.15, 1.15);
        dirtyProjection = true;
      }
    }
  };

  const onPointerUp = (ev: PointerEvent) => {
    if (dragging) {
      suppressClick = true;
      window.setTimeout(() => {
        suppressClick = false;
      }, 60);
      dragging = false;
      stage.classList.remove("is-dragging");
      return;
    }
    if (
      document.pointerLockElement === renderer.domElement &&
      ev.button === 0 &&
      canControl(ev.target)
    ) {
      if (game.activeDialogueId) {
        sfx("click");
        game.advanceDialogue();
      } else if (aimed) {
        activateItem(aimed);
      }
    }
  };

  const onCanvasClick = (ev: MouseEvent) => {
    if (suppressClick || !canControl(ev.target)) return;
    if (document.pointerLockElement === renderer.domElement) return;
    if (game.activeDialogueId) {
      sfx("click");
      game.advanceDialogue();
      return;
    }
    const r = renderer.domElement.getBoundingClientRect();
    if (r.width && r.height) {
      pointerNdc.x = ((ev.clientX - r.left) / r.width) * 2 - 1;
      pointerNdc.y = -((ev.clientY - r.top) / r.height) * 2 + 1;
      usePointerRay = true;
    }
    updateAim();
    if (aimed) activateItem(aimed);
  };

  const toggleFlashlight = () => {
    flashlightOn = !flashlightOn;
    flashlight.intensity = flashlightOn ? 4.2 : 0;
    flashBtn.setAttribute("aria-pressed", String(flashlightOn));
    sfx("switch");
  };

  const toggleFpsLock = () => {
    if (document.pointerLockElement === renderer.domElement) {
      document.exitPointerLock();
    } else {
      requestLockSafe();
    }
  };

  const onPointerLockChange = () => {
    const locked = document.pointerLockElement === renderer.domElement;
    fpsBtn.setAttribute("aria-pressed", String(locked));
    usePointerRay = !locked;
    // Ensure no toolbar or hotspot button retains focus while playing FPS so Space won't trigger it
    if (locked && document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
  };

  const onKeyDown = (ev: KeyboardEvent) => {
    if (!canControl(ev.target)) return;
    const targetEl = ev.target as HTMLElement | null;

    if (game.activeDialogueId) {
      if (WALK_KEYS.has(ev.code)) {
        ev.preventDefault();
        held.clear();
        return;
      }
      if (
        !ev.altKey &&
        (ev.code === "Space" || ev.code === "Enter" || ev.code === "KeyE") &&
        !ev.repeat &&
        !targetEl?.closest(".hud-bar, .hud-panel, .modal, .dialogue-next")
      ) {
        ev.preventDefault();
        ev.stopPropagation();
        sfx("click");
        game.advanceDialogue();
        return;
      }
      return;
    }

    if (ev.code === "Space" && document.pointerLockElement === renderer.domElement) {
      ev.preventDefault();
      return;
    }
    if (ev.code === "KeyF" && !ev.repeat) {
      ev.preventDefault();
      toggleFlashlight();
      return;
    }
    if (ev.code === "KeyC" && !ev.repeat) {
      ev.preventDefault();
      toggleFpsLock();
      return;
    }
    if ((ev.code === "KeyR" || ev.code === "Digit0") && !ev.repeat) {
      ev.preventDefault();
      teleportToRoom(currentRoom);
      sfx("click");
      return;
    }
    if (ev.code === "KeyE" && !ev.repeat) {
      if (aimed) {
        ev.preventDefault();
        activateItem(aimed);
      }
      return;
    }
    if (WALK_KEYS.has(ev.code)) {
      ev.preventDefault();
      held.add(ev.code);
    }
  };

  const onKeyUp = (ev: KeyboardEvent) => held.delete(ev.code);
  const onBlur = () => held.clear();

  fpsBtn.addEventListener("click", (ev) => {
    (ev.currentTarget as HTMLElement).blur();
    toggleFpsLock();
  });
  flashBtn.addEventListener("click", (ev) => {
    (ev.currentTarget as HTMLElement).blur();
    toggleFlashlight();
  });
  controls.querySelector('[data-fp3d="reset"]')?.addEventListener("click", (ev) => {
    (ev.currentTarget as HTMLElement).blur();
    teleportToRoom(currentRoom);
    sfx("click");
  });
  fullBtn.addEventListener("click", (ev) => {
    (ev.currentTarget as HTMLElement).blur();
    sfx("click");
    void toggleFullscreen();
  });
  controls.querySelector('[data-fp3d="mode2d"]')?.addEventListener("click", (ev) => {
    (ev.currentTarget as HTMLElement).blur();
    sfx("click");
    handlers.onSwitchTo2D();
  });

  const onClickCapture = (ev: MouseEvent) => {
    if (!suppressClick) return;
    suppressClick = false;
    ev.stopPropagation();
    ev.preventDefault();
  };

  stage.addEventListener("pointerdown", onPointerDown);
  window.addEventListener("pointermove", onPointerMove, { passive: true });
  window.addEventListener("pointerup", onPointerUp);
  stage.addEventListener("click", onClickCapture, true);
  renderer.domElement.addEventListener("click", onCanvasClick);
  document.addEventListener("pointerlockchange", onPointerLockChange);
  window.addEventListener("keydown", onKeyDown, true);
  window.addEventListener("keyup", onKeyUp);
  window.addEventListener("blur", onBlur);

  // Raycast helper
  const updateAim = () => {
    if (game.activeDialogueId || externalPause || pausedByInspector) {
      aimed = null;
      clearAimHighlight();
      crosshair.classList.remove("has-target");
      focusPrompt.classList.remove("is-visible");
      return;
    }

    const candidates = floor.interactables.filter(isActiveInteractable);
    const meshes = candidates.map((c) => c.object);
    raycaster.setFromCamera(
      document.pointerLockElement === renderer.domElement || !usePointerRay
        ? new THREE.Vector2(0, 0)
        : pointerNdc,
      camera,
    );
    raycaster.far = 7.2;
    const hits = raycaster.intersectObjects(meshes, true);

    let found: Interactable3D | null = null;
    if (hits.length) {
      let cur: THREE.Object3D | null = hits[0].object;
      while (cur) {
        const match = candidates.find((c) => c.object === cur);
        if (match) {
          found = match;
          break;
        }
        cur = cur.parent;
      }
    }

    aimed = found;
    crosshair.classList.toggle("has-target", Boolean(found));
    if (found) {
      const hs = found.kind === "hotspot" ? findHotspotDef(found) : null;
      const label = hs?.label ?? found.label;
      focusPrompt.textContent = `[E] ${label}`;
      focusPrompt.classList.add("is-visible");
      applyAimHighlight(found.object);
    } else {
      focusPrompt.classList.remove("is-visible");
      clearAimHighlight();
    }
  };

  // Expose live 3D coords for automated tests & diagnostics in DEV
  if (import.meta.env.DEV) {
    (window as unknown as { __ORION_3D__?: unknown }).__ORION_3D__ = {
      get pos() {
        return { x: pos.x, z: pos.z, yaw, pitch, room: currentRoom };
      },
      get flashlight() {
        return flashlightOn;
      },
      teleportToRoom,
    };
  }

  let raf = 0;
  let lastT = performance.now();
  const startT = lastT;

  const loop = (now: number) => {
    if (disposed) return;
    raf = requestAnimationFrame(loop);

    const dt = Math.min(0.05, (now - lastT) / 1000);
    const elapsed = (now - startT) / 1000;
    lastT = now;

    let moved = false;
    if (game.activeDialogueId) held.clear();
    if (canControl(document.activeElement) && !game.activeDialogueId) {
      const speed = held.has("ShiftLeft") || held.has("ShiftRight") ? 3.5 : 2.35;
      const forwardX = -Math.sin(yaw);
      const forwardZ = -Math.cos(yaw);
      const rightX = Math.cos(yaw);
      const rightZ = -Math.sin(yaw);

      let vx = 0;
      let vz = 0;
      if (held.has("KeyW") || held.has("ArrowUp")) {
        vx += forwardX;
        vz += forwardZ;
      }
      if (held.has("KeyS") || held.has("ArrowDown")) {
        vx -= forwardX;
        vz -= forwardZ;
      }
      if (held.has("KeyD")) {
        vx += rightX;
        vz += rightZ;
      }
      if (held.has("KeyA")) {
        vx -= rightX;
        vz -= rightZ;
      }
      if (held.has("ArrowLeft")) {
        yaw += 1.9 * dt;
        dirtyProjection = true;
      }
      if (held.has("ArrowRight")) {
        yaw -= 1.9 * dt;
        dirtyProjection = true;
      }

      const len = Math.hypot(vx, vz);
      if (len > 0.001) {
        const nx = pos.x + (vx / len) * speed * dt;
        const nz = pos.z + (vz / len) * speed * dt;
        if (!isBlocked(nx, pos.z)) pos.x = nx;
        if (!isBlocked(pos.x, nz)) pos.z = nz;
        moved = true;
        dirtyProjection = true;
      }
    }

    if (moved) {
      bobPhase += dt * 11;
      pos.y = 1.62 + Math.sin(bobPhase) * 0.04;
      if (now - lastStepAt > 420) {
        lastStepAt = now;
        sfx("step");
      }
      const zone = detectRoom(pos.x, pos.z);
      if (zone && zone.pageId !== currentRoom && canEnterStage(game.save, zone.stage)) {
        currentRoom = zone.pageId;
        handlers.onRoomWalked(zone.pageId, zone.stage);
      }
      syncMiniMap();
    } else {
      pos.y += (1.62 - pos.y) * Math.min(1, dt * 10);
      if (dirtyProjection) syncMiniMap();
    }

    camera.position.copy(pos);
    camera.rotation.set(pitch, yaw, 0, "YXZ");

    floor.update(elapsed, dt, game.save, game.save.settings.allowFlash);
    updateAim();
    if (dirtyProjection) projectHotspots();

    renderer.render(scene, camera);
  };

  teleportToRoom(currentRoom);
  floor.syncSave(game.save);
  resize();
  raf = requestAnimationFrame(loop);

  return {
    syncState: (save: SaveData, pageId: string, teleportIfChanged = true) => {
      floor.syncSave(save);
      if (teleportIfChanged && pageId !== currentRoom) {
        teleportToRoom(pageId);
      } else {
        currentRoom = pageId as RoomPageId;
      }
      projectHotspots();
      syncMiniMap();
    },
    teleportToRoom,
    setPaused: (p: boolean) => {
      externalPause = p;
      if (p) {
        held.clear();
        relockAfterOverlay = document.pointerLockElement === renderer.domElement;
        if (relockAfterOverlay) document.exitPointerLock();
      } else if (relockAfterOverlay) {
        relockAfterOverlay = false;
        requestLockSafe();
      }
    },
    dispose: () => {
      disposed = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      stage.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      stage.removeEventListener("click", onClickCapture, true);
      renderer.domElement.removeEventListener("click", onCanvasClick);
      document.removeEventListener("pointerlockchange", onPointerLockChange);
      window.removeEventListener("keydown", onKeyDown, true);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
      unbindFullscreen();
      if (document.pointerLockElement === renderer.domElement) {
        document.exitPointerLock();
      }
      clearAimHighlight();
      floor.dispose();
      renderer.dispose();
      host.remove();
      controls.remove();
      minimap.remove();
      crosshair.remove();
      focusPrompt.remove();
      hint.remove();
    },
  };
}
