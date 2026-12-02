import type { SaveData, SettingsState, StageId } from "./types";
import { themeOf } from "./theme";

const KEY = "orion.comic.save.v1";

export function defaultSettings(): SettingsState {
  const reduce =
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  return {
    theme: "dossier",
    volVoice: 0.9,
    volSfx: 0.7,
    volMusic: 0.35,
    subtitles: true,
    fontScale: 1,
    reducedMotion: reduce,
    highContrast: false,
    allowFlash: true,
    autoAdvance: false,
    skipSeen: false,
    difficulty: "thuong",
  };
}

export function newSave(partial?: Partial<SaveData>): SaveData {
  return {
    v: 1,
    stage: "title",
    pageId: "page_title",
    lineIndex: 0,
    inventory: [],
    flags: {},
    unlocked: ["title"],
    endingsOpened: [],
    bestStars: 0,
    stats: {
      hintsUsed: 0,
      fails: 0,
      skips: 0,
      startedAt: Date.now(),
      elapsedMs: 0,
    },
    settings: defaultSettings(),
    seenPages: [],
    ...partial,
  };
}

export function loadSave(): SaveData | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const data = JSON.parse(raw) as SaveData;
    if (data?.v !== 1) return null;
    data.settings = { ...defaultSettings(), ...data.settings, theme: themeOf(data.settings ?? {}) };
    return data;
  } catch {
    return null;
  }
}

export function writeSave(data: SaveData): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

export function clearSave(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}

export function unlockStage(save: SaveData, stage: StageId): void {
  if (!save.unlocked.includes(stage)) save.unlocked.push(stage);
}
