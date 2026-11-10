/**
 * Điều phối save + state machine + hành động hotspot.
 */
import type { HotspotAction, SaveData } from "./types";
import { addItem } from "./inventory";
import { getDialogue, getPage, pageAssetUrls, preloadUrls } from "./scene-loader";
import { clearSave, loadSave, newSave, unlockStage, writeSave } from "./save";
import { finishIntro, goToStage } from "./state-machine";

export type GameListener = () => void;

export class Game {
  save: SaveData;
  /** Thoại overlay hiện tại */
  activeDialogueId: string | null = null;
  activeLine = 0;
  listeners = new Set<GameListener>();
  storageOk = true;
  /** false khi đang hiện title boot — không ghi đè tiến trình trên disk */
  allowPersist = true;

  constructor() {
    const existing = loadSave();
    this.save = existing ?? newSave();
    if (existing) this.save.flags.hasSave = true;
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
    const settings = this.save.settings;
    const endings = this.save.endingsOpened;
    const best = this.save.bestStars;
    clearSave();
    this.allowPersist = true;
    this.save = newSave({
      settings,
      endingsOpened: endings,
      bestStars: best,
      stage: "intro",
      pageId: "page_intro",
      unlocked: ["title", "intro"],
    });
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
    if (this.save.pageId === "page_intro" && this.save.stage === "intro") {
      this.activeDialogueId = "intro_sequence";
      this.activeLine = this.save.lineIndex;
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
    document.documentElement.dataset.reducedMotion = this.save.settings.reducedMotion
      ? "1"
      : "0";
    document.documentElement.dataset.highContrast = this.save.settings.highContrast ? "1" : "0";
    document.documentElement.style.setProperty(
      "--font-scale",
      String(this.save.settings.fontScale),
    );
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
      case "goto":
        goToStage(this.save, action.stage ?? getPage(action.pageId)?.stage ?? "office", action.pageId);
        this.activeDialogueId = null;
        this.activeLine = 0;
        void this.preloadForPage(action.pageId);
        this.announce(`Chuyển tới ${action.pageId}`);
        this.emit();
        break;
      case "dialogue":
        this.activeDialogueId = action.dialogueId;
        this.activeLine = 0;
        this.announce("Thoại mới");
        this.emit();
        break;
      case "pickup": {
        const ok = addItem(this.save, action.itemId);
        if (ok) {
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
          // Giai đoạn B: ghép danh bạ. A: đủ 3 mảnh → flag tạm
          if (
            this.save.flags.got_scrap_a &&
            this.save.flags.got_scrap_b &&
            this.save.flags.got_scrap_c
          ) {
            this.save.flags.scraps_ready = true;
          }
        }
        this.emit();
        break;
      }
      case "advance":
        this.advanceDialogue();
        break;
      case "puzzle":
        this.announce(`Câu đố ${action.puzzleId} — mở ở Giai đoạn B`);
        break;
      case "phone":
        this.announce("Điện thoại — Giai đoạn C");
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
    this.save.stage = page.stage;
    this.save.pageId = pageId;
    this.activeDialogueId = page.sequenceDialogueId ?? null;
    this.activeLine = 0;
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
