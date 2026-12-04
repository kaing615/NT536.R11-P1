import { Game } from "@/engine/game";
import { loadSave } from "@/engine/save";
import { getPuzzle, type PuzzleId } from "@/puzzles";
import { mountPhonePanel, PhoneController } from "@/phone";
import { mountDoorKeypad } from "@/door/keypad";
import { renderHud, updateHudClock } from "./hud";
import {
  clockRunning,
  formatPenalty,
  PENALTY_EVENT,
  tickClock,
  timeLeftMs,
  TOAST_BONUS_EVENT,
} from "@/engine/clock";
import { mountAmbience } from "./ambience";
import { sfx } from "@/engine/sfx";
import { TOAST_EVENT } from "./toast";
import { addJournal, type JournalKey } from "@/engine/journal";
import { renderPageView } from "./page";
import { openSettingsModal } from "./settings";
import { clearOverlayHost, ensureOverlayHost, showOverlayHost } from "./overlay-host";
import { mountEndingOverlay } from "./ending";
import { toggleFullscreen } from "./fullscreen";
import { trapDialogFocus } from "./focus";
import phoneDialogue from "@/data/phone-dialogue.json";
import { EXT_CLIP } from "@/phone/types";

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
  game.save.flags.hasSave = hasProgress;
  if (disk) {
    game.save.settings = { ...disk.settings };
    game.save.endingsOpened = [...disk.endingsOpened];
    game.save.badges = [...(disk.badges ?? [])];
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
  overlayHost.setAttribute("aria-label", "Tương tác trong phòng");
  trapDialogFocus(overlayHost);
  shell.append(pageMount, hudMount, debugMount);
  root.append(shell);

  let disposeOverlay: (() => void) | null = null;
  let phoneBootstrapped = false;
  const hudSizeObserver = new ResizeObserver(() => {
    const header = hudMount.querySelector<HTMLElement>(".investigation-bar");
    document.documentElement.style.setProperty("--scene-top", `${header?.offsetHeight ?? 0}px`);
    document.documentElement.style.setProperty("--scene-bottom", `${hudMount.offsetHeight}px`);
  });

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
          paintHud();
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
          const who: Record<string, string> = { "101": "Bảo vệ", "102": "Kho lưu trữ", "103": "M." };
          if (who[ext]) {
            const clip = (phoneDialogue as Record<string, { text: string }>)[EXT_CLIP[ext]];
            addJournal(game.save, `call${ext}` as JournalKey,
              clip ? `Máy ${ext} (${who[ext]}): ${clip.text}` : `Đã nghe máy ${ext} (${who[ext]}).`);
          }
          game.persist();
          paintHud();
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

  const paintHud = () => {
    hudSizeObserver.disconnect();
    const showHud = game.save.stage !== "title" && !String(game.save.stage).startsWith("ending_");
    hudMount.hidden = !showHud;
    if (showHud) {
      renderHud(hudMount, game, () => openSettingsModal(game, paint));
      hudSizeObserver.observe(hudMount);
      const header = hudMount.querySelector(".investigation-bar");
      if (header) hudSizeObserver.observe(header);
    } else {
      hudMount.replaceChildren();
    }
  };

  let overlayWasOpen = false;
  let returnFocusKey: { attribute: string; value: string } | null = null;
  const paint = () => {
    if (game.overlay && !overlayWasOpen) {
      const focused = document.activeElement as HTMLElement | null;
      const attribute = focused?.hasAttribute("data-hud") ? "data-hud" : "data-hotspot-id";
      const value = focused?.getAttribute(attribute);
      returnFocusKey = value ? { attribute, value } : null;
    }
    const outline = document.documentElement.dataset.debugHotspots === "1";
    renderPageView(pageMount, game, { showHotspotOutline: outline });
    paintHud();
    paintOverlay();
    pageMount.inert = Boolean(game.overlay);
    hudMount.inert = Boolean(game.overlay);
    if (game.overlay) {
      queueMicrotask(() => overlayHost.querySelector<HTMLElement>("button:not(:disabled)")?.focus({ preventScroll: true }));
    } else if (overlayWasOpen && returnFocusKey) {
      const key = returnFocusKey;
      shell.querySelector<HTMLElement>(`[${key.attribute}="${CSS.escape(key.value)}"]`)?.focus({ preventScroll: true });
    }
    overlayWasOpen = Boolean(game.overlay);
  };

  game.subscribe(paint);
  window.matchMedia("(max-width: 960px) and (orientation: portrait)").addEventListener("change", () => {
    renderPageView(pageMount, game, { showHotspotOutline: document.documentElement.dataset.debugHotspots === "1" });
  });
  paint();
  mountAmbience(game);
  void game.preloadForPage(game.save.pageId);

  // Offline khi mất mạng
  window.addEventListener("offline", () => {
    phone.forceOffline("Mất kết nối mạng");
    game.announce("Chế độ ngoại tuyến — tiến trình được giữ");
  });

  window.addEventListener("keydown", (ev) => {
    if (ev.altKey && ev.key === "Enter" && !ev.repeat) {
      ev.preventDefault();
      sfx("click");
      void toggleFullscreen();
      return;
    }
    if ((ev.key === " " || (ev.key === "Enter" && !ev.altKey))) {
      const t = ev.target as HTMLElement;
      if (t.closest("button, input, textarea, select, .hud-panel, .modal")) return;
      if (t.closest(".puzzle-shell") || t.closest(".phone-panel") || t.closest(".door-keypad"))
        return;
      if (game.activeDialogueId || game.save.stage === "intro") {
        ev.preventDefault();
        game.advanceDialogue();
      }
    }
    if (ev.key === "Escape") {
      const modal = document.getElementById("settings-modal");
      if (modal) {
        modal.querySelector<HTMLButtonElement>("[data-close]")?.click();
        return;
      }
      // Câu đố đi qua closePuzzleOverlay để không mất thoại chờ sau khi giải
      if (game.overlay === "puzzle") game.closePuzzleOverlay();
      else if (game.overlay && game.overlay !== "ending") game.closeOverlay();
    }
  });

  const toastHost = document.createElement("div");
  toastHost.className = "toast-host";
  toastHost.setAttribute("aria-live", "polite");
  shell.append(toastHost);
  const toast = (text: string, kind: "penalty" | "warn" | "info" | "bonus" = "info") => {
    const el = document.createElement("div");
    el.className = `toast toast-${kind}`;
    el.textContent = text;
    toastHost.append(el);
    while (toastHost.childElementCount > 3) toastHost.firstElementChild?.remove();
    window.setTimeout(() => el.remove(), kind === "info" ? 6000 : 2600);
  };
  window.addEventListener(TOAST_EVENT, (ev) => {
    const d = (ev as CustomEvent<{ text: string }>).detail;
    if (d?.text) toast(d.text);
  });
  window.addEventListener(PENALTY_EVENT, (ev) => {
    const d = (ev as CustomEvent<{ ms: number; kind: string }>).detail;
    toast(`−${formatPenalty(d.ms)} ${d.kind === "hint" ? "(gợi ý)" : "(sai)"}`, "penalty");
    updateHudClock(hudMount, timeLeftMs(game.save));
  });

  window.addEventListener(TOAST_BONUS_EVENT, (ev) => {
    const d = (ev as CustomEvent<{ ms: number }>).detail;
    toast(`+${formatPenalty(d.ms)} (hồ sơ ẩn)`, "bonus");
    updateHudClock(hudMount, timeLeftMs(game.save));
  });

  const setTension = () => {
    const html = document.documentElement;
    const left = clockRunning(game.save) ? timeLeftMs(game.save) : Infinity;
    const level = left <= 60_000 ? "critical" : left <= 300_000 ? "low" : "";
    if ((html.dataset.tension ?? "") !== level) {
      if (level) html.dataset.tension = level;
      else delete html.dataset.tension;
    }
  };
  game.subscribe(setTension);

  let lastTick = Date.now();
  let ticks = 0;
  window.setInterval(() => {
    const now = Date.now();
    const dt = now - lastTick;
    lastTick = now;
    setTension();
    // Tạm dừng khi tab ẩn hoặc đang mở Cài đặt
    if (document.hidden || !clockRunning(game.save) || document.getElementById("settings-modal")) {
      return;
    }
    const { crossedWarnMs, expired } = tickClock(game.save, Math.min(dt, 5000));
    updateHudClock(hudMount, timeLeftMs(game.save));
    if (expired) {
      game.timeUp();
      return;
    }
    if (crossedWarnMs !== null) {
      const min = Math.round(crossedWarnMs / 60_000);
      toast(`Tuần tra quay lại sau ${min} phút!`, "warn");
      // Mở thoại sẽ repaint và remount overlay — chỉ làm khi không có câu đố/điện thoại đang mở
      if (!game.overlay && !game.activeDialogueId) {
        game.activeDialogueId = `patrol_warning_${min}`;
        game.activeLine = 0;
        game.notify();
        return;
      }
    }
    if (++ticks % 5 === 0) game.persist();
  }, 1000);

  window.setInterval(() => {
    if (!game.save.settings.autoAdvance) return;
    if (!game.activeDialogueId) return;
    if (game.overlay) return;
    game.advanceDialogue();
  }, 4200);

  if (import.meta.env.DEV) {
    void (async () => {
      const mod = await import("./debug-panel");
      if (mod.wantDebug()) mod.mountDebugPanel(game, debugMount);
    })();
    (window as unknown as { __ORION_GAME__?: Game; __ORION_PHONE__?: PhoneController }).__ORION_GAME__ =
      game;
    (window as unknown as { __ORION_PHONE__?: PhoneController }).__ORION_PHONE__ = phone;
  }

  return game;
}
