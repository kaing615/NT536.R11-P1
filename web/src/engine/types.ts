/** Schema dữ liệu trang truyện tranh — điều khiển bằng JSON, không hard-code layout trong UI. */

export type StageId =
  | "title"
  | "intro"
  | "office"
  | "guard"
  | "archive"
  | "hacker"
  | "door"
  | "ending_win"
  | "ending_alarm"
  | "ending_police";

export type BubbleStyle = "say" | "think" | "shout" | "orion";

export type HotspotAction =
  | { type: "dialogue"; dialogueId: string }
  | { type: "pickup"; itemId: string }
  | { type: "inspect"; flag: string; dialogueId: string }
  | { type: "secret"; secretId: string; dialogueId: string }
  | { type: "puzzle"; puzzleId: string }
  | { type: "goto"; pageId: string; stage?: StageId }
  | { type: "phone"; ext?: string }
  | { type: "door" }
  | { type: "advance" }
  | { type: "start_game" }
  | { type: "continue" }
  | { type: "new_game" };

export type RectPct = { x: number; y: number; w: number; h: number };
export type PointPct = { x: number; y: number };

export interface Condition {
  /** Cờ trạng thái phải true (vd. hasKey) */
  flagsAll?: string[];
  flagsNone?: string[];
  /** Phải có vật phẩm */
  hasItems?: string[];
  /** Stage tối thiểu đã mở khóa */
  unlockedIncludes?: StageId[];
}

export interface BackgroundAsset {
  desktop: string;
  mobile?: string;
  avif?: string;
}

export interface PropLayer {
  id: string;
  src: string;
  rect: RectPct;
  z?: number;
  /** Chỉ hiện khi điều kiện đúng (vật nhặt xong thì biến mất) */
  when?: Condition;
  /** Xoay nhẹ (độ) để vật nằm tự nhiên trên bàn */
  rotate?: number;
  /** clip-path CSS: chỉ để lộ một phần vật (vd. thò ra dưới khung ảnh) */
  clip?: string;
}

/** Cảnh rộng hơn khung nhìn: khung trượt giữa các điểm dừng. Đơn vị là toạ độ SVG của nền. */
export interface PanelCamera {
  worldX: number;
  worldW: number;
  viewW: number;
  /** x trái của khung nhìn tại mỗi điểm dừng; điểm đầu là mặc định */
  stops: number[];
  /** Tên vùng tại mỗi điểm dừng, dùng cho nút mũi tên */
  stopLabels: string[];
}

export interface BubbleDef {
  id: string;
  speaker: string;
  text: string;
  style: BubbleStyle;
  /** Neo theo % trong panel */
  anchor: PointPct;
  /** Chỉ hiện khi điều kiện đúng */
  when?: Condition;
}

export interface SfxLettering {
  id: string;
  text: string;
  anchor: PointPct;
  anim?: "pop" | "shake" | "fade";
}

export type HotspotShape =
  | { kind: "rect"; rect: RectPct }
  | { kind: "polygon"; points: PointPct[] };

export interface HotspotDef {
  id: string;
  label: string;
  shape: HotspotShape;
  action: HotspotAction;
  when?: Condition;
  /** Highlight prop layer id */
  highlightProp?: string;
  /** cta = nút comic hiện label (title); glow = hotspot art (mặc định) */
  chrome?: "cta" | "glow" | "secret";
}

export interface PanelDef {
  id: string;
  /** Hình chữ nhật % trên trang (0–100) */
  frame: RectPct;
  /** clip-path CSS tùy chọn (khung xiên) */
  clipPath?: string;
  background: BackgroundAsset;
  props?: PropLayer[];
  camera?: PanelCamera;
  bubbles?: BubbleDef[];
  sfxLetters?: SfxLettering[];
  hotspots?: HotspotDef[];
  /** Hiện panel theo chỉ số thoại (intro tuần tự) */
  revealWithLine?: number;
}

export type PageTransition = "flip" | "wipe" | "panel-slide" | "zoom" | "glitch" | "fade";

export interface PageDef {
  id: string;
  stage: StageId;
  title: string;
  panels: PanelDef[];
  /** Chuỗi dialogue tuần tự khi vào trang (intro) */
  sequenceDialogueId?: string;
  transitionIn?: PageTransition;
  preloadNext?: string[];
  /** Sau khi hết thoại sequence → hành động */
  onSequenceEnd?: HotspotAction;
}

export interface ScenesFile {
  version: 1;
  startPage: string;
  pages: PageDef[];
}

export interface DialogueLine {
  id: string;
  speaker: string;
  text: string;
  style?: BubbleStyle;
  panelId?: string;
  sfxLetter?: string;
}

export interface DialogueFile {
  version: 1;
  dialogues: Record<string, DialogueLine[]>;
}

export interface HintTier {
  level: 1 | 2 | 3;
  text: string;
  /** Highlight hotspot ids (cấp 3) */
  highlightHotspots?: string[];
}

export interface HintsFile {
  version: 1;
  puzzles: Record<
    string,
    {
      unlockAfterMs: number;
      tiers: HintTier[];
    }
  >;
}

export interface ScoringConfig {
  baseStars: 3;
  penalties: {
    hintUsed: number;
    fail: number;
    skip: number;
    /** Mỗi N phút trừ 1 sao (phần thập phân) */
    perMinutes: number;
  };
  /** Số phút đầu không bị trừ điểm thời gian */
  parMinutes?: number;
  /** Cộng vào điểm theo độ khó (vd. kho: 0.5) */
  difficultyBonus?: Partial<Record<"de" | "thuong" | "kho", number>>;
  thresholds: { three: number; two: number };
}

export interface InventoryItem {
  id: string;
  name: string;
  description: string;
  icon: string;
}

export interface GameFlags {
  [key: string]: boolean | number | string;
}

export interface SaveData {
  v: 1;
  stage: StageId;
  pageId: string;
  lineIndex: number;
  inventory: string[];
  flags: GameFlags;
  unlocked: StageId[];
  endingsOpened: Array<"win" | "alarm" | "police">;
  /** Huy hiệu đã mở qua mọi ván (giữ khi chơi lại) */
  badges?: string[];
  bestStars: number;
  stats: {
    hintsUsed: number;
    fails: number;
    skips: number;
    startedAt: number;
    elapsedMs: number;
  };
  settings: SettingsState;
  seenPages: string[];
}

export type ThemeId = "exit" | "dossier" | "acetate" | "section" | "canon";

export interface SettingsState {
  volVoice: number;
  volSfx: number;
  volMusic: number;
  subtitles: boolean;
  fontScale: number;
  reducedMotion: boolean;
  highContrast: boolean;
  allowFlash: boolean;
  autoAdvance: boolean;
  skipSeen: boolean;
  /** Áp dụng cho ván mới; ván đang chơi khóa trong flags.difficulty */
  difficulty?: "de" | "thuong" | "kho";
  /** Thế giới thị giác của giao diện; đổi được bất cứ lúc nào */
  theme?: ThemeId;
}
