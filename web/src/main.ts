import "./styles/main.css";
import "./styles/comic.css";
import "./styles/hud.css";
import "./styles/puzzles.css";
import "./styles/experience.css";
import "./styles/fonts";
import "./styles/themes.css";

import { mountApp } from "./ui/app";
import { trapDialogFocus } from "./ui/focus";
import { loadSave, newSave, writeSave } from "./engine/save";

function initA11yGate(): Promise<void> {
  return new Promise((resolve) => {
    const gate = document.getElementById("a11y-warn");
    const enter = document.getElementById("a11y-enter");
    const reduce = document.getElementById("a11y-reduce") as HTMLInputElement | null;
    if (!gate || !enter) {
      resolve();
      return;
    }
    // Debug / agent: bỏ cổng cảnh báo để nghiệm thu tự động
    const qs = new URLSearchParams(location.search);
    if (qs.has("debug") || qs.has("skipA11y") || sessionStorage.getItem("orion.a11yOk") === "1") {
      sessionStorage.setItem("orion.a11yOk", "1");
      gate.hidden = true;
      resolve();
      return;
    }
    trapDialogFocus(gate);
    enter.addEventListener("click", () => {
      if (reduce?.checked) {
        const save = loadSave() ?? newSave();
        save.settings.reducedMotion = true;
        writeSave(save);
        document.documentElement.dataset.reducedMotion = "1";
      }
      sessionStorage.setItem("orion.a11yOk", "1");
      gate.hidden = true;
      resolve();
    });
  });
}

async function main() {
  const root = document.getElementById("game-root");
  if (!root) throw new Error("#game-root missing");
  root.inert = true;
  const game = mountApp(root);
  await initA11yGate();
  root.inert = false;
  if (document.documentElement.dataset.reducedMotion === "1") {
    game.applySettingsPatch({ reducedMotion: true });
  }
}

main();
