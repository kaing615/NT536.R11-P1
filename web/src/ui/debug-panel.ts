import type { Game } from "@/engine/game";
import { getScenes } from "@/engine/scene-loader";

/** Chỉ nạp khi DEV + ?debug=1 — không vào bundle demo. */
export function mountDebugPanel(game: Game, host: HTMLElement): () => void {
  const panel = document.createElement("aside");
  panel.className = "debug-panel";
  panel.innerHTML = `
    <h2>Debug</h2>
    <label>Trang
      <select data-dbg="page"></select>
    </label>
    <button type="button" data-dbg="goto">Nhảy trang</button>
    <button type="button" data-dbg="scrap">+ 3 mảnh giấy</button>
    <button type="button" data-dbg="flag">Flag directory_complete</button>
    <label><input type="checkbox" data-dbg="hs"/> Outline hotspot</label>
    <pre data-dbg="state"></pre>
  `;
  host.append(panel);

  const sel = panel.querySelector<HTMLSelectElement>('[data-dbg="page"]')!;
  for (const p of getScenes().pages) {
    const opt = document.createElement("option");
    opt.value = p.id;
    opt.textContent = `${p.id} (${p.stage})`;
    sel.append(opt);
  }

  const stateEl = panel.querySelector("[data-dbg=state]")!;
  const refresh = () => {
    stateEl.textContent = JSON.stringify(
      {
        stage: game.save.stage,
        page: game.save.pageId,
        line: game.activeLine,
        inv: game.save.inventory,
        flags: game.save.flags,
      },
      null,
      2,
    );
  };
  refresh();
  const unsub = game.subscribe(refresh);

  panel.querySelector('[data-dbg="goto"]')?.addEventListener("click", () => {
    game.debugGoto(sel.value);
  });
  panel.querySelector('[data-dbg="scrap"]')?.addEventListener("click", () => {
    game.debugAddItem("scrap_a");
    game.debugAddItem("scrap_b");
    game.debugAddItem("scrap_c");
    game.debugSetFlag("got_scrap_a", true);
    game.debugSetFlag("got_scrap_b", true);
    game.debugSetFlag("got_scrap_c", true);
  });
  panel.querySelector('[data-dbg="flag"]')?.addEventListener("click", () => {
    game.debugSetFlag("directory_complete", true);
  });

  const hs = panel.querySelector<HTMLInputElement>('[data-dbg="hs"]')!;
  hs.addEventListener("change", () => {
    document.documentElement.dataset.debugHotspots = hs.checked ? "1" : "0";
    game.notify();
  });

  return () => {
    unsub();
    panel.remove();
  };
}

export function wantDebug(): boolean {
  if (typeof __ORION_DEMO_BUILD__ !== "undefined" && __ORION_DEMO_BUILD__) return false;
  if (!import.meta.env.DEV) return false;
  return new URLSearchParams(location.search).has("debug");
}
