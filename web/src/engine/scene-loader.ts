import type { DialogueFile, HintsFile, PageDef, ScenesFile } from "./types";
import scenesJson from "@/data/scenes.json";
import dialogueJson from "@/data/dialogue.json";
import hintsJson from "@/data/hints.json";
import { assetUrl } from "./assets";

const scenes = scenesJson as ScenesFile;
for (const page of scenes.pages) {
  for (const panel of page.panels) {
    const background = panel.background;
    background.desktop = assetUrl(background.desktop);
    for (const key of ["mobile", "avif", "rainMask", "mobileRainMask"] as const) {
      if (background[key]) background[key] = assetUrl(background[key]);
    }
    for (const prop of panel.props ?? []) prop.src = assetUrl(prop.src);
  }
}
const dialogue = dialogueJson as DialogueFile;
const hints = hintsJson as HintsFile;

export function getScenes(): ScenesFile {
  return scenes;
}

export function getPage(pageId: string): PageDef | undefined {
  return scenes.pages.find((p) => p.id === pageId);
}

export function getDialogue(id: string) {
  return dialogue.dialogues[id] ?? [];
}

export function getHints(): HintsFile {
  return hints;
}

/** URL ảnh cần preload cho một trang */
export function pageAssetUrls(page: PageDef, mobile: boolean): string[] {
  const urls: string[] = [];
  for (const panel of page.panels) {
    const bg = mobile && page.stage === "title" && panel.background.mobile ? panel.background.mobile : panel.background.desktop;
    urls.push(bg);
    for (const prop of panel.props ?? []) urls.push(prop.src);
  }
  return urls;
}

export async function preloadUrls(urls: string[]): Promise<void> {
  await Promise.all(
    urls.map(
      (url) =>
        new Promise<void>((resolve) => {
          const img = new Image();
          img.onload = () => resolve();
          img.onerror = () => resolve();
          img.src = url;
        }),
    ),
  );
}
