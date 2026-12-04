/**
 * Điều phối save + state machine + hành động hotspot.
 */
import type { HotspotAction, SaveData, StageId } from "./types";
import { addItem } from "./inventory";
import { getDialogue, getPage, pageAssetUrls, preloadUrls } from "./scene-loader";
import { clearSave, loadSave, newSave, unlockStage, writeSave } from "./save";
import { canEnterStage, finishIntro, goToStage, openEnding } from "./state-machine";
import { applySkipRewards, getPuzzle, type PuzzleId } from "@/puzzles";
import type { PhoneController } from "@/phone/controller";
import { isTimed, startClock } from "./clock";
import { addJournal } from "./journal";
import { findSecret } from "./secrets";
import { sfx } from "./sfx";
import { awardBadges } from "./badges";
import { endingStars } from "./scoring";
import { cctvJournalText } from "@/puzzles/cctv";
import { CONTENT } from "@/puzzles/content";
import { defaultDifficultyId, difficultyIdOf } from "./difficulty";
import { LOCAL_CLIPS } from "@/phone/clips";
import { themeOf } from "./theme";

export type GameListener = () => void;

export type OverlayKind = "puzzle" | "phone" | "door" | "ending" | null;

export class Game {
  save: SaveData;
  /** Giai đoạn C — gắn từ app.ts */
  phone: PhoneController | null = null;
  /** Thoại overlay hiện tại */
  activeDialogueId: string | null = null;
  activeLine = 0;
  listeners = new Set<GameListener>();
  storageOk = true;
  /** false khi đang hiện title boot — không ghi đè tiến trình trên disk */
  allowPersist = true;

  /** Overlay đang mở (puzzle / phone / door / ending) */
  overlay: OverlayKind = null;
  activePuzzleId: PuzzleId | null = null;

  private audioEl: HTMLAudioElement | null = null;

  constructor() {
    const existing = loadSave();
    this.save = existing ?? newSave();
    if (existing) this.save.flags.hasSave = true;
    if (typeof this.save.flags.door_tries !== "number") {
      this.save.flags.door_tries = 3;
    }
  }

  subscribe(fn: GameListener): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  private emit() {
    this.persist();
    for (const fn of this.listeners) fn();
  }

  /** Cho HUD/debug kích hoạt render lại */
  notify() {
    this.emit();
  }

  persist() {
    if (!this.allowPersist) return;
    this.save.stats.elapsedMs = Date.now() - this.save.stats.startedAt;
    this.storageOk = writeSave(this.save);
  }

  announce(text: string) {
    const live = document.getElementById("live");
    if (live) live.textContent = text;
  }

  playLocal(src: string) {
    try {
      this.audioEl?.pause();
      this.audioEl = new Audio(src);
      this.audioEl.volume = this.save.settings.volVoice;
      void this.audioEl.play().catch(() => {
        this.announce("Không phát được audio local");
      });
    } catch {
      this.announce("Không phát được audio local");
    }
  }

  getPage() {
    return getPage(this.save.pageId);
  }

  async preloadForPage(pageId: string) {
    const page = getPage(pageId);
    if (!page) return;
    const mobile = window.matchMedia("(max-width: 720px)").matches;
    await preloadUrls(pageAssetUrls(page, mobile));
    for (const nextId of page.preloadNext ?? []) {
      const next = getPage(nextId);
      if (next) void preloadUrls(pageAssetUrls(next, mobile));
    }
  }

  startNewGame() {
    this.audioEl?.pause();
    const settings = this.save.settings;
    const endings = this.save.endingsOpened;
    const badges = this.save.badges ?? [];
    const best = this.save.bestStars;
    clearSave();
    this.allowPersist = true;
    this.overlay = null;
    this.activePuzzleId = null;
    this.save = newSave({
      settings,
      endingsOpened: endings,
      badges,
      bestStars: best,
      stage: "intro",
      pageId: "page_intro",
      unlocked: ["title", "intro"],
      flags: { door_tries: 3, difficulty: settings.difficulty ?? defaultDifficultyId() },
    });
    startClock(this.save);
    this.activeDialogueId = "intro_sequence";
    this.activeLine = 0;
    this.announce("Bắt đầu truyện mở màn");
    void this.preloadForPage("page_intro");
    this.emit();
  }

  continueGame() {
    const s = loadSave();
    if (!s || s.pageId === "page_title" || s.stage === "title") {
      this.announce("Chưa có tiến trình để tiếp tục");
      return;
    }
    this.allowPersist = true;
    this.save = s;
    this.save.flags.hasSave = true;
    if (typeof this.save.flags.door_tries !== "number") this.save.flags.door_tries = 3;
    this.overlay = null;
    this.activePuzzleId = null;
    if (this.save.pageId === "page_intro" && this.save.stage === "intro") {
      this.activeDialogueId = "intro_sequence";
      this.activeLine = this.save.lineIndex;
    } else if (String(this.save.stage).startsWith("ending_")) {
      this.overlay = "ending";
      this.activeDialogueId = null;
      this.activeLine = 0;
    } else {
      this.activeDialogueId = null;
      this.activeLine = 0;
    }
    this.announce("Tiếp tục");
    void this.preloadForPage(this.save.pageId);
    this.emit();
  }

  applySettingsPatch(patch: Partial<SaveData["settings"]>) {
    Object.assign(this.save.settings, patch);
    this.save.settings.theme = themeOf(this.save.settings);
    document.documentElement.dataset.theme = this.save.settings.theme;
    document.documentElement.dataset.allowFlash = this.save.settings.allowFlash ? "1" : "0";
    document.documentElement.dataset.reducedMotion = this.save.settings.reducedMotion
      ? "1"
      : "0";
    document.documentElement.dataset.highContrast = this.save.settings.highContrast ? "1" : "0";
    document.documentElement.style.setProperty(
      "--font-scale",
      String(this.save.settings.fontScale),
    );
    // Title preferences must survive reload without replacing the saved playthrough.
    if (!this.allowPersist && Object.keys(patch).length) {
      const disk = loadSave() ?? newSave();
      this.storageOk = writeSave({ ...disk, settings: { ...this.save.settings } });
    }
    this.emit();
  }

  closeOverlay() {
    this.overlay = null;
    this.activePuzzleId = null;
    this.emit();
  }

  openPuzzle(puzzleId: string) {
    const mod = getPuzzle(puzzleId);
    if (!mod) {
      this.announce(`Không tìm thấy câu đố ${puzzleId}`);
      return;
    }
    if (mod.isComplete(this.save)) {
      this.announce("Câu đố đã hoàn thành");
      return;
    }
    this.activePuzzleId = puzzleId as PuzzleId;
    this.overlay = "puzzle";
    this.emit();
  }

  openPhone() {
    this.overlay = "phone";
    this.emit();
  }

  openDoor() {
    if (!this.save.flags.cables_complete) {
      this.activeDialogueId = "door_main_locked";
      this.activeLine = 0;
      this.emit();
      return;
    }
    this.overlay = "door";
    this.emit();
  }

  completePuzzle(puzzleId: PuzzleId, opts?: { close?: boolean }) {
    applySkipRewards(puzzleId, this.save.flags);
    // cassette on cctv
    if (puzzleId === "cctv_timeline" && !this.save.inventory.includes("cassette")) {
      addItem(this.save, "cassette");
    }
    const dialogueAfter: Partial<Record<PuzzleId, string>> = {
      directory_torn: "directory_done",
      cctv_timeline: "cctv_done",
      terminal_password: "terminal_done",
      cable_patch: "cables_done",
    };
    this.save.flags[`pendingDialogue_${puzzleId}`] = dialogueAfter[puzzleId] ?? "";
    delete this.save.flags.hintHighlight;
    sfx("solve");
    // unlock next stage in save.unlocked
    if (puzzleId === "directory_torn") {
      unlockStage(this.save, "guard");
      window.setTimeout(() => sfx("ring"), 450);
    }
    if (puzzleId === "cctv_timeline") unlockStage(this.save, "archive");
    if (puzzleId === "terminal_password") {
      unlockStage(this.save, "hacker");
      window.setTimeout(() => sfx("ring"), 450);
    }
    if (puzzleId === "cable_patch") {
      unlockStage(this.save, "door");
      window.setTimeout(() => sfx("ring"), 450);
    }
    this.announce("Câu đố hoàn thành");
    if (opts?.close) {
      this.finishPuzzleClose(puzzleId);
      return;
    }
    // Giữ overlay để hiện kết quả thắng; đóng bằng nút Đóng
    this.persist();
    // không emit full paint (tránh remount puzzle); chỉ persist
  }

  private finishPuzzleClose(puzzleId: PuzzleId) {
    const d = String(this.save.flags[`pendingDialogue_${puzzleId}`] ?? "");
    this.overlay = null;
    this.activePuzzleId = null;
    if (d) {
      this.activeDialogueId = d;
      this.activeLine = 0;
      delete this.save.flags[`pendingDialogue_${puzzleId}`];
    }
    this.emit();
  }

  skipPuzzle(puzzleId: PuzzleId) {
    if (puzzleId === "directory_torn") {
      for (const id of ["scrap_a", "scrap_b", "scrap_c"] as const) {
        if (!this.save.inventory.includes(id)) addItem(this.save, id);
      }
      this.save.flags.scraps_ready = true;
    }
    if (puzzleId === "cctv_timeline") addJournal(this.save, "cctv", cctvJournalText());
    this.completePuzzle(puzzleId, { close: true });
  }

  /** Đóng overlay puzzle — nếu vừa thắng thì phát thoại sau. */
  closePuzzleOverlay() {
    const id = this.activePuzzleId;
    if (id && this.save.flags[`pendingDialogue_${id}`] !== undefined) {
      this.finishPuzzleClose(id);
      return;
    }
    this.closeOverlay();
  }

  /** Hết giờ: bảo vệ quay lại tuần tra → kết báo động. */
  timeUp() {
    if (String(this.save.stage).startsWith("ending_")) return;
    this.save.flags.timeout = true;
    this.save.flags.timeLeftMs = 0;
    void this.phone?.hangup();
    sfx("alarm");
    this.goEnding("alarm");
  }

  goEnding(kind: "win" | "alarm" | "police") {
    // Cửa (cục bộ) và bridge SIP có thể cùng báo kết — chỉ chốt một lần
    if (this.overlay === "ending" && String(this.save.stage).startsWith("ending_")) return;
    this.phone?.getWave().detach();
    const clip = kind === "win" ? "ending1_escape" : kind === "alarm" ? "ending2_alarm" : "ending3_police";
    this.playLocal(LOCAL_CLIPS[clip]);
    this.overlay = null;
    this.activePuzzleId = null;
    this.save.flags.finishedMs = Date.now() - this.save.stats.startedAt;
    openEnding(this.save, kind);
    const stars = endingStars(this.save, kind);
    this.save.flags.endStars = stars;
    if (stars > this.save.bestStars) this.save.bestStars = stars;
    this.save.flags.newBadges = awardBadges(this.save, kind)
      .map((b) => b.id)
      .join(",");
    this.overlay = "ending";
    this.activeDialogueId = null;
    this.activeLine = 0;
    this.announce(kind === "win" ? "KẾT 1" : kind === "alarm" ? "KẾT 2" : "KẾT 3");
    this.emit();
  }

  runAction(action: HotspotAction) {
    switch (action.type) {
      case "start_game":
        this.startNewGame();
        break;
      case "continue":
        this.continueGame();
        break;
      case "new_game":
        this.startNewGame();
        break;
      case "goto": {
        const stage = (action.stage ?? getPage(action.pageId)?.stage ?? "office") as StageId;
        if (!canEnterStage(this.save, stage) && stage !== "office") {
          this.activeDialogueId = "stage_locked";
          this.activeLine = 0;
          this.announce("Màn chưa mở khóa");
          this.emit();
          break;
        }
        const ok = goToStage(this.save, stage, action.pageId);
        if (!ok) {
          this.activeDialogueId = "stage_locked";
          this.activeLine = 0;
          this.announce("Không vào được màn");
          this.emit();
          break;
        }
        this.activeDialogueId = null;
        this.activeLine = 0;
        sfx("step");
        void this.preloadForPage(action.pageId);
        this.announce(`Chuyển tới ${action.pageId}`);
        this.emit();
        break;
      }
      case "dialogue":
        this.activeDialogueId = action.dialogueId;
        this.activeLine = 0;
        this.announce("Thoại mới");
        this.emit();
        break;
      case "pickup": {
        const ok = addItem(this.save, action.itemId);
        if (ok) {
          sfx("pickup");
          const flag =
            action.itemId === "scrap_a"
              ? "got_scrap_a"
              : action.itemId === "scrap_b"
                ? "got_scrap_b"
                : action.itemId === "scrap_c"
                  ? "got_scrap_c"
                  : `got_${action.itemId}`;
          this.save.flags[flag] = true;
          this.activeDialogueId = "scrap_found";
          this.activeLine = 0;
          this.announce(`Nhặt ${action.itemId}`);
          if (
            this.save.flags.got_scrap_a &&
            this.save.flags.got_scrap_b &&
            this.save.flags.got_scrap_c
          ) {
            this.save.flags.scraps_ready = true;
            this.activeDialogueId = "scraps_ready";
          }
        }
        this.emit();
        break;
      }
      case "inspect":
        this.save.flags[action.flag] = true;
        if (action.flag === "got_rack_note") {
          addJournal(this.save, "rack", "Ghi chú tủ rack: " + CONTENT.cables.rules.join(" "));
        }
        this.activeDialogueId = action.dialogueId;
        this.activeLine = 0;
        this.emit();
        break;
      case "secret":
        findSecret(this.save, action.secretId);
        sfx("secret");
        this.activeDialogueId = action.dialogueId;
        this.activeLine = 0;
        this.emit();
        break;
      case "advance":
        this.advanceDialogue();
        break;
      case "puzzle":
        this.openPuzzle(action.puzzleId);
        break;
      case "phone":
        this.openPhone();
        break;
      case "door":
        this.openDoor();
        break;
      default:
        break;
    }
  }

  advanceDialogue() {
    if (!this.activeDialogueId) {
      const page = this.getPage();
      if (page?.sequenceDialogueId) {
        this.activeDialogueId = page.sequenceDialogueId;
        this.activeLine = this.save.lineIndex;
      } else return;
    }
    const lines = getDialogue(this.activeDialogueId);
    if (!lines.length) {
      this.activeDialogueId = null;
      this.emit();
      return;
    }
    if (this.activeLine >= lines.length - 1) {
      const page = this.getPage();
      const endedId = this.activeDialogueId;
      this.activeDialogueId = null;
      this.save.lineIndex = 0;
      if (endedId === "intro_sequence" && page?.onSequenceEnd) {
        if (page.onSequenceEnd.type === "goto") {
          finishIntro(this.save);
          void this.preloadForPage("page_office");
          if (isTimed(this.save)) {
            this.activeDialogueId = `timer_start_${difficultyIdOf(this.save)}`;
            this.activeLine = 0;
          }
        } else {
          this.runAction(page.onSequenceEnd);
          return;
        }
      }
      this.emit();
      return;
    }
    this.activeLine += 1;
    this.save.lineIndex = this.activeLine;
    this.emit();
  }

  /** Debug helpers */
  debugGoto(pageId: string) {
    const page = getPage(pageId);
    if (!page) return;
    unlockStage(this.save, page.stage);
    // set required flags so canEnter works when jumping mid-flow
    if (page.stage === "guard") this.save.flags.directory_complete = true;
    if (page.stage === "archive") {
      this.save.flags.directory_complete = true;
      this.save.flags.cctv_complete = true;
    }
    if (page.stage === "hacker") {
      this.save.flags.directory_complete = true;
      this.save.flags.cctv_complete = true;
      this.save.flags.terminal_complete = true;
    }
    if (page.stage === "door") {
      this.save.flags.directory_complete = true;
      this.save.flags.cctv_complete = true;
      this.save.flags.terminal_complete = true;
      this.save.flags.cables_complete = true;
    }
    this.save.stage = page.stage;
    this.save.pageId = pageId;
    this.activeDialogueId = page.sequenceDialogueId ?? null;
    this.activeLine = 0;
    if (String(page.stage).startsWith("ending_")) this.overlay = "ending";
    this.emit();
  }

  debugAddItem(itemId: string) {
    addItem(this.save, itemId);
    this.emit();
  }

  debugSetFlag(key: string, value: boolean) {
    this.save.flags[key] = value;
    this.emit();
  }
}
