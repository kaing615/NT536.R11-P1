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
    <button type="button" data-dbg="flags-win">Flags → cửa</button>
    <button type="button" data-dbg="end-win">KẾT 1</button>
    <button type="button" data-dbg="end-alarm">KẾT 2</button>
    <button type="button" data-dbg="end-police">KẾT 3</button>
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
        overlay: game.overlay,
        line: game.activeLine,
        inv: game.save.inventory,
        flags: game.save.flags,
        endings: game.save.endingsOpened,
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
    game.debugSetFlag("scraps_ready", true);
  });
  panel.querySelector('[data-dbg="flags-win"]')?.addEventListener("click", () => {
    for (const k of [
      "directory_complete",
      "cctv_complete",
      "terminal_complete",
      "cables_complete",
      "phone_101",
      "phone_102",
      "phone_103",
      "heard101",
    ]) {
      game.debugSetFlag(k, true);
    }
  });
  panel.querySelector('[data-dbg="end-win"]')?.addEventListener("click", () => game.goEnding("win"));
  panel.querySelector('[data-dbg="end-alarm"]')?.addEventListener("click", () => game.goEnding("alarm"));
  panel.querySelector('[data-dbg="end-police"]')?.addEventListener("click", () =>
    game.goEnding("police"),
  );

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
