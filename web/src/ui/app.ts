import { Game } from "@/engine/game";
import { loadSave } from "@/engine/save";
import { renderHud } from "./hud";
import { renderPageView } from "./page";
import { openSettingsModal } from "./settings";

export function mountApp(root: HTMLElement): Game {
  const game = new Game();

  // Luôn mở ở title; Tiếp tục khôi phục từ localStorage (không ghi đè disk)
  const disk = loadSave();
  const hasProgress = Boolean(disk && disk.pageId !== "page_title" && disk.stage !== "title");
  game.allowPersist = false;
  game.save.stage = "title";
  game.save.pageId = "page_title";
  game.save.lineIndex = 0;
  game.activeDialogueId = null;
  if (hasProgress) game.save.flags.hasSave = true;
  if (disk) {
    game.save.settings = { ...disk.settings };
    game.save.endingsOpened = [...disk.endingsOpened];
    game.save.bestStars = disk.bestStars;
  }
  game.applySettingsPatch({});

  const shell = document.createElement("div");
  shell.className = "app-shell";
  const pageMount = document.createElement("div");
  pageMount.className = "page-mount";
  const hudMount = document.createElement("div");
  hudMount.className = "hud-mount";
  const debugMount = document.createElement("div");
  debugMount.className = "debug-mount";
  shell.append(pageMount, hudMount, debugMount);
  root.append(shell);

  const paint = () => {
    const outline = document.documentElement.dataset.debugHotspots === "1";
    renderPageView(pageMount, game, { showHotspotOutline: outline });
    const showHud = game.save.stage !== "title";
    hudMount.hidden = !showHud;
    if (showHud) {
      renderHud(hudMount, game, () => openSettingsModal(game, paint));
    } else {
      hudMount.replaceChildren();
    }
  };

  game.subscribe(paint);
  paint();
  void game.preloadForPage(game.save.pageId);

  window.addEventListener("keydown", (ev) => {
    if (ev.key === " " || ev.key === "Enter") {
      const t = ev.target as HTMLElement;
      if (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT") return;
      if (game.activeDialogueId || game.save.stage === "intro") {
        ev.preventDefault();
        game.advanceDialogue();
      }
    }
    if (ev.key === "Escape") {
      document.getElementById("settings-modal")?.remove();
    }
  });

  window.setInterval(() => {
    if (!game.save.settings.autoAdvance) return;
    if (!game.activeDialogueId) return;
    game.advanceDialogue();
  }, 4200);

  void (async () => {
    const mod = await import("./debug-panel");
    if (mod.wantDebug()) mod.mountDebugPanel(game, debugMount);
  })();

  return game;
}
