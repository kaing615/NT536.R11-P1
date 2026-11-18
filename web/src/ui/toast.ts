export const TOAST_EVENT = "orion:toast";

export function showToast(text: string): void {
  window.dispatchEvent(new CustomEvent(TOAST_EVENT, { detail: { text } }));
}
