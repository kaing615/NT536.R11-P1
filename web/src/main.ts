import "./styles/main.css";
import "./styles/comic.css";
import "./styles/hud.css";
import "./styles/puzzles.css";

import { mountApp } from "./ui/app";
import { loadSave, writeSave } from "./engine/save";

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
    enter.addEventListener("click", () => {
      if (reduce?.checked) {
        const save = loadSave();
        if (save) {
          save.settings.reducedMotion = true;
          writeSave(save);
        }
        document.documentElement.dataset.reducedMotion = "1";
      }
      sessionStorage.setItem("orion.a11yOk", "1");
      gate.hidden = true;
      resolve();
    });
  });
}

async function main() {
  await initA11yGate();
  const root = document.getElementById("game-root");
  if (!root) throw new Error("#game-root missing");
  mountApp(root);
}

main();
