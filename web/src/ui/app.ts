import { Game } from "@/engine/game";
import { loadSave } from "@/engine/save";
import { getPuzzle, type PuzzleId } from "@/puzzles";
import { mountPhonePanel, PhoneController } from "@/phone";
import { mountDoorKeypad } from "@/door/keypad";
import { renderHud } from "./hud";
import { renderPageView } from "./page";
import { openSettingsModal } from "./settings";
import { clearOverlayHost, ensureOverlayHost, showOverlayHost } from "./overlay-host";
import { mountEndingOverlay } from "./ending";

export function mountApp(root: HTMLElement): Game {
  const game = new Game();
  const phone = new PhoneController();
  game.phone = phone;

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

  // Bridge → endings (113 / door)
  phone.addHooks({
    onBridgeEnd: (result) => {
      if (result === "WIN") game.goEnding("win");
      else if (result === "ALARM") game.goEnding("alarm");
      else game.goEnding("police");
    },
    onDoorWrong: (triesLeft) => {
      game.save.flags.door_tries = triesLeft;
      game.persist();
      game.announce(`Còn ${triesLeft} lần`);
    },
    onClipStart: (clip) => {
      // Giai đoạn D: phụ đề theo clip
      game.announce(`♪ ${clip}`);
    },
    announce: (m) => game.announce(m),
  });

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
  let phoneBootstrapped = false;

  const ensurePhone = async (isNewGame: boolean) => {
    if (phoneBootstrapped && !isNewGame) return;
    phoneBootstrapped = true;
    await phone.bootstrap({
      isNewGame,
      alreadyResetFlag: Boolean(game.save.flags.ast_reset_done),
    });
    if (phone.didResetAstDb()) {
      game.save.flags.ast_reset_done = true;
      game.persist();
    }
  };

  // Hook start/continue
  const origStart = game.startNewGame.bind(game);
  game.startNewGame = () => {
    origStart();
    phoneBootstrapped = false;
    void phone.dispose().then(() => {
      phoneBootstrapped = false;
      void ensurePhone(true);
    });
  };
  const origContinue = game.continueGame.bind(game);
  game.continueGame = () => {
    origContinue();
    void ensurePhone(false);
  };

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
      void ensurePhone(false);
      disposeOverlay = mountPhonePanel(overlayHost, {
        save: game.save,
        controller: phone,
        announce: (m) => game.announce(m),
        onEmergency113: () => {
          // SIP sẽ phát ending; offline cũng fire END POLICE
          if (phone.mode === "offline") game.goEnding("police");
          // sip: chờ bridge END hoặc timeout
          window.setTimeout(() => {
            if (game.save.stage !== "ending_police") game.goEnding("police");
          }, 2500);
        },
        onClose: () => game.closeOverlay(),
        onExtHeard: (ext) => {
          if (ext === "101") game.save.flags.heard101 = true;
          if (ext === "102") game.save.flags.heard102 = true;
          if (ext === "103") game.save.flags.heard103 = true;
          game.persist();
        },
      });
      return;
    }

    if (game.overlay === "door") {
      void ensurePhone(false);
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
        phone,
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

  // Offline khi mất mạng
  window.addEventListener("offline", () => {
    phone.forceOffline("Mất kết nối mạng");
    game.announce("Chế độ ngoại tuyến — tiến trình được giữ");
  });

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
    (window as unknown as { __ORION_GAME__?: Game; __ORION_PHONE__?: PhoneController }).__ORION_GAME__ =
      game;
    (window as unknown as { __ORION_PHONE__?: PhoneController }).__ORION_PHONE__ = phone;
  }

  return game;
}
