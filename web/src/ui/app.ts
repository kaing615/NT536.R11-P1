import { Game } from "@/engine/game";
import { loadSave } from "@/engine/save";
import { getPuzzle, type PuzzleId } from "@/puzzles";
import { mountPhonePanel } from "@/phone";
import { mountDoorKeypad } from "@/door/keypad";
import { renderHud } from "./hud";
import { renderPageView } from "./page";
import { openSettingsModal } from "./settings";
import { clearOverlayHost, ensureOverlayHost, showOverlayHost } from "./overlay-host";
import { mountEndingOverlay } from "./ending";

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
  game.overlay = null;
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
  const overlayHost = ensureOverlayHost(shell);
  overlayHost.hidden = true;
  shell.append(pageMount, hudMount, debugMount);
  root.append(shell);

  let disposeOverlay: (() => void) | null = null;

  const paintOverlay = () => {
    disposeOverlay?.();
    disposeOverlay = null;
    clearOverlayHost(overlayHost);

    if (!game.overlay) {
      overlayHost.hidden = true;
      return;
    }
    showOverlayHost(overlayHost);

    if (game.overlay === "puzzle" && game.activePuzzleId) {
      const mod = getPuzzle(game.activePuzzleId);
      if (!mod) return;
      const puzzleId = game.activePuzzleId;
      disposeOverlay = mod.mount({
        save: game.save,
        root: overlayHost,
        announce: (m) => game.announce(m),
        onComplete: (id) => game.completePuzzle(id),
        onClose: () => game.closePuzzleOverlay(),
        onFail: () => game.persist(),
        onSkip: () => game.skipPuzzle(puzzleId as PuzzleId),
        onHintUsed: () => {
          game.persist();
          game.notify();
        },
      });
      return;
    }

    if (game.overlay === "phone") {
      disposeOverlay = mountPhonePanel(overlayHost, {
        save: game.save,
        announce: (m) => game.announce(m),
        playLocal: (src) => game.playLocal(src),
        onEmergency113: () => game.goEnding("police"),
        onClose: () => game.closeOverlay(),
      });
      return;
    }

    if (game.overlay === "door") {
      disposeOverlay = mountDoorKeypad(overlayHost, {
        announce: (m) => game.announce(m),
        playLocal: (src) => game.playLocal(src),
        getTries: () => Number(game.save.flags.door_tries ?? 3),
        setTries: (n) => {
          game.save.flags.door_tries = n;
          game.persist();
        },
        onWin: () => game.goEnding("win"),
        onAlarm: () => game.goEnding("alarm"),
        onClose: () => game.closeOverlay(),
      });
      return;
    }

    if (game.overlay === "ending") {
      disposeOverlay = mountEndingOverlay(overlayHost, game, () => {
        /* ending buttons mutate game; paint via subscribe */
      });
    }
  };

  const paint = () => {
    const outline = document.documentElement.dataset.debugHotspots === "1";
    renderPageView(pageMount, game, { showHotspotOutline: outline });
    const showHud = game.save.stage !== "title" && !String(game.save.stage).startsWith("ending_");
    hudMount.hidden = !showHud;
    if (showHud) {
      renderHud(hudMount, game, () => openSettingsModal(game, paint));
    } else {
      hudMount.replaceChildren();
    }
    paintOverlay();
  };

  game.subscribe(paint);
  paint();
  void game.preloadForPage(game.save.pageId);

  window.addEventListener("keydown", (ev) => {
    if (ev.key === " " || ev.key === "Enter") {
      const t = ev.target as HTMLElement;
      if (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT") return;
      if (t.closest(".puzzle-shell") || t.closest(".phone-panel") || t.closest(".door-keypad"))
        return;
      if (game.activeDialogueId || game.save.stage === "intro") {
        ev.preventDefault();
        game.advanceDialogue();
      }
    }
    if (ev.key === "Escape") {
      document.getElementById("settings-modal")?.remove();
      if (game.overlay && game.overlay !== "ending") game.closeOverlay();
    }
  });

  window.setInterval(() => {
    if (!game.save.settings.autoAdvance) return;
    if (!game.activeDialogueId) return;
    if (game.overlay) return;
    game.advanceDialogue();
  }, 4200);

  void (async () => {
    const mod = await import("./debug-panel");
    if (mod.wantDebug()) mod.mountDebugPanel(game, debugMount);
  })();

  if (import.meta.env.DEV) {
    (window as unknown as { __ORION_GAME__?: Game }).__ORION_GAME__ = game;
  }

  return game;
}
