type FullscreenDoc = Document & {
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => Promise<void> | void;
};

type FullscreenEl = HTMLElement & {
  webkitRequestFullscreen?: () => Promise<void> | void;
};

export const FULLSCREEN_ICON_ENTER =
  '<svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true"><path d="M2.5 5.5V2.5H5.5M10.5 2.5H13.5V5.5M13.5 10.5V13.5H10.5M5.5 13.5H2.5V10.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';

export const FULLSCREEN_ICON_EXIT =
  '<svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true"><path d="M5.5 2.5V5.5H2.5M10.5 2.5V5.5H13.5M10.5 13.5V10.5H13.5M5.5 13.5V10.5H2.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';

export const RESET_ICON =
  '<svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true"><path d="M13 8a5 5 0 1 1-1.5-3.6M13 2.5v3h-3" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';

function nativeFullscreenElement(): Element | null {
  const d = document as FullscreenDoc;
  return d.fullscreenElement ?? d.webkitFullscreenElement ?? null;
}

const listeners = new Set<(active: boolean) => void>();
let bound = false;

function notify() {
  const active = isFullscreenActive();
  for (const fn of listeners) fn(active);
}

function bindNativeEvents() {
  if (bound || typeof document === "undefined") return;
  bound = true;
  const sync = () => {
    if (nativeFullscreenElement()) {
      document.documentElement.dataset.fullscreen = "1";
    } else {
      delete document.documentElement.dataset.fullscreen;
    }
    notify();
  };
  document.addEventListener("fullscreenchange", sync);
  document.addEventListener("webkitfullscreenchange", sync);
}

export function isFullscreenActive(): boolean {
  if (typeof document === "undefined") return false;
  return Boolean(nativeFullscreenElement() || document.documentElement.dataset.fullscreen === "1");
}

export function onFullscreenChange(cb: (active: boolean) => void): () => void {
  bindNativeEvents();
  listeners.add(cb);
  cb(isFullscreenActive());
  return () => {
    listeners.delete(cb);
  };
}

export function syncFullscreenButton(btn: HTMLButtonElement): () => void {
  return onFullscreenChange((active) => {
    btn.setAttribute("aria-pressed", String(active));
    btn.setAttribute("aria-label", active ? "Thu nhỏ cửa sổ" : "Toàn màn hình");
    btn.title = active ? "Thu nhỏ cửa sổ (Alt+Enter)" : "Toàn màn hình (Alt+Enter)";
    btn.innerHTML = active ? FULLSCREEN_ICON_EXIT : FULLSCREEN_ICON_ENTER;
  });
}

export async function toggleFullscreen(): Promise<boolean> {
  bindNativeEvents();
  const root = document.documentElement as FullscreenEl;
  const doc = document as FullscreenDoc;

  if (isFullscreenActive()) {
    delete root.dataset.fullscreen;
    try {
      if (nativeFullscreenElement()) {
        if (doc.exitFullscreen) await doc.exitFullscreen();
        else if (doc.webkitExitFullscreen) await doc.webkitExitFullscreen();
      }
    } catch {
      /* Ignore exit error */
    }
    notify();
    return false;
  }

  root.dataset.fullscreen = "1";
  notify();
  try {
    if (root.requestFullscreen) await root.requestFullscreen();
    else if (root.webkitRequestFullscreen) await root.webkitRequestFullscreen();
  } catch {
    /* Immersive full-viewport fallback stays active via data-fullscreen="1" */
  }
  return isFullscreenActive();
}
