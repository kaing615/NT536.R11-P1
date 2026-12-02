import type { Game } from "@/engine/game";
import { evalCondition } from "@/engine/conditions";
import { getDialogue } from "@/engine/scene-loader";
import type { HotspotDef, PanelDef } from "@/engine/types";
import { applyTransition } from "./transitions";
import { BADGES } from "@/engine/badges";
import { renderOverlayBubble } from "./bubble";
import { bindHotspotLabels } from "./hotspot-labels";
import { requestNewGame } from "./new-game";
import { renderRain } from "./weather";
import { openSettingsModal } from "./settings";
import {
  DIFFICULTY_IDS,
  defaultDifficultyId,
  difficultyDef,
  isDifficultyId,
} from "@/engine/difficulty";

function renderDifficultyPicker(game: Game): HTMLElement {
  const current = game.save.settings.difficulty ?? defaultDifficultyId();
  const box = document.createElement("div");
  box.className = "title-difficulty";
  box.setAttribute("role", "radiogroup");
  box.setAttribute("aria-label", "Độ khó");
  box.innerHTML = `
    <div class="title-difficulty-row">
      ${DIFFICULTY_IDS.map(
        (id) =>
          `<button type="button" role="radio" class="diff-chip${id === current ? " is-on" : ""}" data-difficulty="${id}" aria-checked="${id === current}">${difficultyDef(id).label}</button>`,
      ).join("")}
    </div>
    <p class="title-difficulty-blurb">${difficultyDef(current).blurb}</p>
  `;
  box.querySelectorAll<HTMLButtonElement>("[data-difficulty]").forEach((btn) => {
    btn.tabIndex = btn.dataset.difficulty === current ? 0 : -1;
    btn.addEventListener("click", () => {
      const v = btn.dataset.difficulty;
      if (isDifficultyId(v)) {
        game.applySettingsPatch({ difficulty: v });
        document.querySelector<HTMLButtonElement>(`.title-difficulty [data-difficulty="${v}"]`)?.focus({ preventScroll: true });
      }
    });
    btn.addEventListener("keydown", event => {
      if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key)) return;
      event.preventDefault();
      const direction = event.key === "ArrowLeft" || event.key === "ArrowUp" ? -1 : 1;
      const index = DIFFICULTY_IDS.indexOf(current);
      const next = DIFFICULTY_IDS[(index + direction + DIFFICULTY_IDS.length) % DIFFICULTY_IDS.length];
      game.applySettingsPatch({ difficulty: next });
      document.querySelector<HTMLButtonElement>(`.title-difficulty [data-difficulty="${next}"]`)?.focus({ preventScroll: true });
    });
  });
  return box;
}

function pct(n: number): string {
  return `${n}%`;
}

function shapeStyle(hs: HotspotDef): string {
  if (hs.shape.kind === "rect") {
    const r = hs.shape.rect;
    return `left:${pct(r.x)};top:${pct(r.y)};width:${pct(r.w)};height:${pct(r.h)};`;
  }
  // polygon → bounding box + clip-path
  const xs = hs.shape.points.map((p) => p.x);
  const ys = hs.shape.points.map((p) => p.y);
  const minX = Math.min(...xs);
  const minY = Math.min(...ys);
  const maxX = Math.max(...xs);
  const maxY = Math.max(...ys);
  const clip = hs.shape.points
    .map((p) => `${((p.x - minX) / (maxX - minX || 1)) * 100}% ${((p.y - minY) / (maxY - minY || 1)) * 100}%`)
    .join(", ");
  return `left:${pct(minX)};top:${pct(minY)};width:${pct(maxX - minX)};height:${pct(maxY - minY)};clip-path:polygon(${clip});`;
}

const panMemory = new Map<string, number>();
const labelCleanup = new WeakMap<HTMLElement, () => void>();

/** Mobile dọc: cảnh chơi dùng art 16:9 + cuộn ngang để hotspot khớp tọa độ (art 9:16 chỉ cho title). */
export function usePanMode(stage: string): boolean {
  return stage !== "title" && window.matchMedia("(max-width: 960px) and (orientation: portrait)").matches;
}

function renderPanel(
  panel: PanelDef,
  game: Game,
  lineIndex: number,
  showHotspotOutline: boolean,
  pan: boolean,
): HTMLElement {
  const el = document.createElement("article");
  el.className = "comic-panel";
  el.dataset.panelId = panel.id;
  const f = panel.frame;
  el.style.left = pct(f.x);
  el.style.top = pct(f.y);
  el.style.width = pct(f.w);
  el.style.height = pct(f.h);
  if (panel.clipPath) el.style.clipPath = panel.clipPath;

  const mobile = !pan && window.matchMedia("(max-width: 720px)").matches;
  const bg = mobile && panel.background.mobile ? panel.background.mobile : panel.background.desktop;
  const img = document.createElement("img");
  img.className = "panel-bg";
  img.src = bg;
  img.alt = "";
  img.decoding = "async";
  img.loading = "lazy";
  el.append(img);
  const rainMask = mobile && panel.background.mobileRainMask
    ? panel.background.mobileRainMask : panel.background.rainMask;
  if (rainMask) el.append(renderRain(rainMask, panel.id));

  for (const prop of panel.props ?? []) {
    const p = document.createElement("img");
    p.className = "panel-prop";
    p.src = prop.src;
    p.alt = "";
    p.dataset.propId = prop.id;
    p.style.left = pct(prop.rect.x);
    p.style.top = pct(prop.rect.y);
    p.style.width = pct(prop.rect.w);
    p.style.height = pct(prop.rect.h);
    p.style.zIndex = String(prop.z ?? 2);
    el.append(p);
  }

  // Intro: ẩn panel chưa tới dòng
  if (typeof panel.revealWithLine === "number" && lineIndex < panel.revealWithLine) {
    el.classList.add("is-hidden");
  } else if (typeof panel.revealWithLine === "number") {
    el.classList.add("is-revealed");
  }

  for (const sfx of panel.sfxLetters ?? []) {
    if (typeof panel.revealWithLine === "number" && lineIndex < panel.revealWithLine) continue;
    const s = document.createElement("span");
    s.className = `sfx-letter sfx-${sfx.anim ?? "pop"}`;
    s.textContent = sfx.text;
    s.style.left = pct(sfx.anchor.x);
    s.style.top = pct(sfx.anchor.y);
    el.append(s);
  }

  const hintHl = String(game.save.flags.hintHighlight ?? "").split(",").filter(Boolean);

  for (const hs of panel.hotspots ?? []) {
    if (game.save.stage === "title") continue;
    if (!evalCondition(hs.when, game.save)) continue;
    const btn = document.createElement("button");
    btn.type = "button";
    const chrome = hs.chrome ?? "glow";
    btn.className =
      chrome === "cta"
        ? "hotspot hotspot-cta"
        : chrome === "secret"
          ? "hotspot hotspot-glow hotspot-secret"
          : "hotspot hotspot-glow";
    btn.dataset.hotspotId = hs.id;
    btn.setAttribute("aria-label", hs.label);
    btn.setAttribute("style", shapeStyle(hs));
    let label: HTMLElement | undefined;
    if (chrome === "cta") {
      // Title menu: nút hiện sẵn
      const span = document.createElement("span");
      span.className = "hotspot-cta-label";
      span.textContent = hs.label;
      btn.append(span);
    } else {
      // Scene: hover sáng vàng + hiện tên (không box)
      const tag = document.createElement("span");
      tag.className = "hotspot-name";
      tag.textContent = hs.label;
      tag.setAttribute("aria-hidden", "true");
      label = tag;
    }
    if (showHotspotOutline || hintHl.includes(hs.id)) btn.classList.add("is-hinted");
    btn.addEventListener("focus", () => {
      if (hs.highlightProp) {
        el.querySelector(`[data-prop-id="${hs.highlightProp}"]`)?.classList.add("is-lit");
      }
    });
    btn.addEventListener("blur", () => {
      el.querySelectorAll(".panel-prop.is-lit").forEach((n) => n.classList.remove("is-lit"));
    });
    btn.addEventListener("mouseenter", () => {
      if (hs.highlightProp) {
        el.querySelector(`[data-prop-id="${hs.highlightProp}"]`)?.classList.add("is-lit");
      }
    });
    btn.addEventListener("mouseleave", () => {
      if (document.activeElement !== btn) {
        el.querySelectorAll(".panel-prop.is-lit").forEach((n) => n.classList.remove("is-lit"));
      }
    });
    btn.addEventListener("click", () => game.runAction(hs.action));
    el.append(btn);
    if (label) el.append(label);
  }

  return el;
}

export function renderPageView(
  mount: HTMLElement,
  game: Game,
  opts: { showHotspotOutline: boolean },
): void {
  const page = game.getPage();
  if (!page) {
    mount.textContent = "Thiếu trang";
    return;
  }

  const previousPage = mount.querySelector<HTMLElement>(".page-stage")?.dataset.pageId;
  labelCleanup.get(mount)?.();
  const revealed = new Set([...mount.querySelectorAll<HTMLElement>(".comic-panel.is-revealed")].map(p => p.dataset.panelId));
  const pan = usePanMode(page.stage);
  mount.classList.toggle("is-title", page.stage === "title");
  const stage = document.createElement("div");
  stage.className = pan ? "page-stage is-pan" : "page-stage";
  stage.dataset.pageId = page.id;

  const board = document.createElement("div");
  board.className = "page-board";
  board.setAttribute("role", "main");
  board.setAttribute("aria-label", page.title);

  const seqLines = page.sequenceDialogueId ? getDialogue(page.sequenceDialogueId) : [];
  const lineIndex =
    game.activeDialogueId === page.sequenceDialogueId
      ? game.activeLine
      : page.sequenceDialogueId
        ? game.save.lineIndex
        : 99;

  for (const panel of page.panels) {
    const rendered = renderPanel(panel, game, lineIndex, opts.showHotspotOutline, pan);
    if (previousPage === page.id && revealed.has(panel.id)) rendered.style.animation = "none";
    board.append(rendered);
  }

  const overlay = document.createElement("div");
  overlay.className = "dialogue-layer";
  overlay.dataset.dialogue = "1";

  if (game.activeDialogueId) {
    const lines = getDialogue(game.activeDialogueId);
    const line = lines[game.activeLine];
    if (line) {
      renderOverlayBubble(overlay, line, game.save.settings.fontScale);
      const next = document.createElement("button");
      next.type = "button";
      next.className = "dialogue-next";
      next.textContent = "Tiếp tục →";
      next.addEventListener("click", () => game.advanceDialogue());
      overlay.querySelector(".bubble")?.append(next);
      if (line.sfxLetter) {
        const sfx = document.createElement("span");
        sfx.className = "sfx-letter sfx-pop sfx-overlay";
        sfx.textContent = line.sfxLetter;
        overlay.append(sfx);
      }
    }
  } else if (page.sequenceDialogueId && seqLines.length && game.save.stage === "intro") {
    // Chưa mở overlay — auto mở sequence
    game.activeDialogueId = page.sequenceDialogueId;
    game.activeLine = game.save.lineIndex;
    const line = seqLines[game.activeLine];
    if (line) renderOverlayBubble(overlay, line, game.save.settings.fontScale);
  }

  // Title: brand + CTA nằm trong vùng wash trái của art (không đè điện thoại)
  if (page.stage === "title") {
    const brand = document.createElement("div");
    brand.className = "title-brand";
    brand.innerHTML = `
      <p class="title-brand-kicker">Hồ sơ 0711 <span>Chưa khép lại</span></p>
      <h1 class="title-brand-name">Tòa nhà<br>đóng cửa.</h1>
      <p class="title-brand-line">Bạn đến tầng 7 để kiểm tra một vụ tai nạn, nhưng cửa bất ngờ bị khóa. Hãy tìm cách mở cửa và thu thập bằng chứng về vụ việc.</p>
      <div class="title-actions">
        ${game.save.flags.hasSave
          ? '<button type="button" class="title-start" data-hotspot-id="hs_continue">Tiếp tục hồ sơ đang mở</button><button type="button" class="title-continue" data-hotspot-id="hs_start">Chơi ván mới</button>'
          : '<button type="button" class="title-start" data-hotspot-id="hs_start">Bắt đầu điều tra</button>'}
      </div>
    `;
    brand.querySelector('[data-hotspot-id="hs_start"]')?.addEventListener("click", () => requestNewGame(game));
    brand.querySelector('[data-hotspot-id="hs_continue"]')?.addEventListener("click", () => game.continueGame());
    brand.append(renderDifficultyPicker(game));
    const preferences = document.createElement("div");
    preferences.className = "title-preferences";
    preferences.innerHTML = `<label><input type="checkbox" data-reduce ${game.save.settings.reducedMotion ? "checked" : ""}> Giảm chuyển động</label><p>Có lời thoại và phụ đề. Tai nghe giúp bạn nghe rõ hơn.</p>`;
    preferences.querySelector<HTMLInputElement>("[data-reduce]")!.addEventListener("change", event => {
      game.applySettingsPatch({ reducedMotion: (event.currentTarget as HTMLInputElement).checked });
      document.querySelector<HTMLInputElement>("[data-reduce]")?.focus({ preventScroll: true });
    });
    brand.append(preferences);
    const settingsButton = document.createElement("button");
    settingsButton.type = "button";
    settingsButton.className = "title-settings";
    settingsButton.dataset.titleSettings = "";
    settingsButton.textContent = "Giao diện và âm thanh";
    settingsButton.addEventListener("click", () => openSettingsModal(game, () => {}));
    brand.append(settingsButton);
    const owned = game.save.badges?.length ?? 0;
    if (owned || game.save.bestStars) {
      const record = document.createElement("p");
      record.className = "title-record";
      record.dataset.titleRecord = "1";
      record.textContent = `Kỷ lục ${"★".repeat(game.save.bestStars)}${"☆".repeat(3 - game.save.bestStars)}, Huy hiệu ${owned}/${BADGES.length}, Kết ${game.save.endingsOpened.length}/3`;
      brand.append(record);
    }
    stage.append(brand);
    const chrome = document.createElement("div");
    chrome.className = "title-chrome";
    chrome.innerHTML = `<header><span class="orion-wordmark">ORION</span><span class="title-timestamp">22:47 / Tầng 7</span></header>`;
    stage.append(chrome);
  }

  if (pan) {
    stage.append(board);
    const scroller = document.createElement("div");
    scroller.className = "page-pan";
    scroller.append(stage);
    const wrap = document.createElement("div");
    wrap.className = "page-pan-wrap";
    wrap.append(scroller, overlay);
    const navigation = document.createElement("nav");
    navigation.className = "scene-pan-nav";
    navigation.setAttribute("aria-label", "Góc nhìn căn phòng");
    navigation.innerHTML = `<button type="button" data-pan="left">← Nhìn trái</button><span>Vuốt để nhìn quanh</span><button type="button" data-pan="right">Nhìn phải →</button>`;
    const left = navigation.querySelector<HTMLButtonElement>('[data-pan="left"]')!;
    const right = navigation.querySelector<HTMLButtonElement>('[data-pan="right"]')!;
    const syncNavigation = () => {
      left.disabled = scroller.scrollLeft <= 2;
      right.disabled = scroller.scrollLeft >= scroller.scrollWidth - scroller.clientWidth - 2;
    };
    for (const [button, direction] of [[left, -1], [right, 1]] as const) {
      button.addEventListener("click", event => {
        const reduce = game.save.settings.reducedMotion || matchMedia("(prefers-reduced-motion: reduce)").matches;
        scroller.scrollBy({ left: direction * scroller.clientWidth * 0.8, behavior: reduce || event.detail === 0 ? "instant" : "smooth" });
      });
    }
    wrap.append(navigation);
    mount.replaceChildren(wrap);
    const remembered = panMemory.get(page.id);
    scroller.scrollLeft = remembered ?? (scroller.scrollWidth - scroller.clientWidth) / 2;
    panMemory.set(page.id, scroller.scrollLeft);
    syncNavigation();
    scroller.addEventListener(
      "scroll",
      () => {
        // Sự kiện xếp hàng từ khung đã bị thay khi repaint đọc scrollLeft = 0
        if (!scroller.isConnected) return;
        panMemory.set(page.id, scroller.scrollLeft);
        syncNavigation();
      },
      { passive: true },
    );
  } else {
    stage.append(board, overlay);
    mount.replaceChildren(stage);
  }
  labelCleanup.set(mount, bindHotspotLabels(mount));
  if (previousPage !== page.id) void applyTransition(stage, page.transitionIn, game.save.settings.reducedMotion);
}
