/** Lớp overlay dùng chung cho puzzle / phone / door / ending. */
export function ensureOverlayHost(parent: HTMLElement): HTMLElement {
  let host = parent.querySelector<HTMLElement>(".modal-overlay-host");
  if (!host) {
    host = document.createElement("div");
    host.className = "modal-overlay-host";
    host.setAttribute("role", "dialog");
    host.setAttribute("aria-modal", "true");
    parent.append(host);
  }
  return host;
}

export function clearOverlayHost(host: HTMLElement): void {
  host.replaceChildren();
  host.hidden = true;
}

export function showOverlayHost(host: HTMLElement): void {
  host.hidden = false;
}
