import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { chromium } from "playwright";

const ART = fileURLToPath(new URL("../artifacts", import.meta.url));
mkdirSync(ART, { recursive: true });
const browser = await chromium.launch({
  headless: true,
  channel: process.env.CHROME_PATH ? undefined : "chrome",
  executablePath: process.env.CHROME_PATH || undefined,
});
const page = await browser.newPage();
const errors = [];
page.on("pageerror", (error) => errors.push(error.message));
let checked = 0;
try {
  await page.goto((process.env.ORION_URL || "http://127.0.0.1:5173/") + "?skipA11y=1");
  await page.waitForFunction(() => !!window.__ORION_GAME__);
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() => window.__ORION_GAME__.applySettingsPatch({ reducedMotion: true, difficulty: "de", fontScale: 1.4 }));
  await page.locator(".title-start").click();
  for (const viewport of [
    { width: 1366, height: 768 },
    { width: 1024, height: 600 },
    { width: 768, height: 600 },
    { width: 390, height: 844 },
    { width: 320, height: 740 },
    { width: 844, height: 390 },
  ]) {
    await page.setViewportSize(viewport);
    // Visit office again after guard unlocks its side door.
    for (const scene of ["page_office", "page_guard", "page_office", "page_archive", "page_hacker", "page_door"]) {
      await page.evaluate((id) => {
        const game = window.__ORION_GAME__;
        game.debugGoto(id);
        game.activeDialogueId = null;
        game.notify();
      }, scene);
      const ids = await page.locator(".hotspot").evaluateAll((els) => els.map((el) => el.dataset.hotspotId));
      for (const id of ids) {
        const target = page.locator(`[data-hotspot-id="${id}"]`);
        await target.focus();
        await target.scrollIntoViewIfNeeded();
        // Allow the scroll listener and ResizeObserver to position the label.
        await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
        const result = await target.evaluate((el) => {
          const label = el.nextElementSibling;
          const rect = label.getBoundingClientRect();
          let left = 0, right = innerWidth, top = 0, bottom = innerHeight;
          let clippedByShape = false;
          for (let ancestor = label.parentElement; ancestor; ancestor = ancestor.parentElement) {
            const style = getComputedStyle(ancestor);
            const bounds = ancestor.getBoundingClientRect();
            if (style.clipPath !== "none") clippedByShape = true;
            if (/hidden|clip|auto|scroll/.test(style.overflowX)) {
              left = Math.max(left, bounds.left);
              right = Math.min(right, bounds.right);
            }
            if (/hidden|clip|auto|scroll/.test(style.overflowY)) {
              top = Math.max(top, bounds.top);
              bottom = Math.min(bottom, bounds.bottom);
            }
          }
          return {
            text: label.textContent,
            expected: el.getAttribute("aria-label"),
            hidden: label.hidden,
            clippedByShape,
            clipped: rect.left < left - 1 || rect.right > right + 1 || rect.top < top - 1 || rect.bottom > bottom + 1,
            truncated: label.scrollWidth > label.clientWidth + 1 || label.scrollHeight > label.clientHeight + 1,
            rect: { left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom },
            bounds: { left, right, top, bottom },
          };
        });
        assert.equal(result.text, result.expected);
        if (result.clipped) await page.screenshot({ path: join(ART, `text-failure-${viewport.width}-${id}.png`) });
        assert.equal(result.hidden || result.clippedByShape || result.clipped || result.truncated, false,
          `${viewport.width}×${viewport.height} ${id}: ${JSON.stringify(result)}`);
        checked++;
        if (["hs_door_side", "hs_scrap_frame"].includes(id) && [1024, 390].includes(viewport.width)) {
          await target.hover();
          await page.screenshot({ path: join(ART, `text-fixed-${viewport.width}-${id}.png`) });
          assert.equal(await target.evaluate((el) => getComputedStyle(el.nextElementSibling).opacity), "1");
        }
      }
    }
    console.log(`PASS labels at ${viewport.width}×${viewport.height}, including scene edges, polygons and mobile panning`);
  }
  // Keep a hovered label on screen when resizing without crossing a breakpoint.
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.evaluate(() => window.__ORION_GAME__.debugGoto("page_office"));
  await page.locator('[data-hotspot-id="hs_scrap_frame"]').hover();
  await page.setViewportSize({ width: 1024, height: 600 });
  await page.waitForFunction(() => {
    const label = document.querySelector('[data-hotspot-id="hs_scrap_frame"]').nextElementSibling;
    return label.getBoundingClientRect().right <= label.parentElement.getBoundingClientRect().right;
  });
  assert.deepEqual(errors, []);
  console.log(`PASS ${checked} complete labels; resize updates positions; no runtime errors`);
} finally {
  await browser.close();
}
