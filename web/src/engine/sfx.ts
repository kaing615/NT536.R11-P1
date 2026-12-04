/** Bus hiệu ứng âm thanh: engine phát tên sự kiện, ui/ambience.ts tổng hợp âm bằng WebAudio. */
export const SFX_EVENT = "orion:sfx";

export type SfxName =
  | "solve"
  | "wrong"
  | "spark"
  | "secret"
  | "alarm"
  | "pickup"
  | "click"
  | "paper"
  | "plug"
  | "beep"
  | "type"
  | "step"
  | "unlock"
  | "ring"
  | "switch"
  | "blinds"
  | "creak"
  | "clunk"
  | "keytap";

export function sfx(name: SfxName): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(SFX_EVENT, { detail: { name } }));
}
