import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { chromium } from "playwright";

const out = process.env.ORION_ARTIFACTS || "../outputs/casefile-ui";
const base = process.env.ORION_URL || "http://127.0.0.1:5173/";
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ headless: true, channel: process.env.CI ? undefined : "chrome" });
const errors = [], checks = [];
const saveKey = "orion.comic.save.v1";
const themes = ["dossier", "section", "canon", "acetate", "exit"];

async function open(width, height = 900) {
  const page = await browser.newPage({ viewport: { width, height }, hasTouch: width < 721, isMobile: width < 721, reducedMotion: "no-preference" });
  page.on("pageerror", error => errors.push(error.message));
  await page.route("http://127.0.0.1:8790/**", route => route.abort());
  await page.goto(base, { waitUntil: "networkidle" });
  return page;
}
async function closeDialogue(page) {
  while (await page.locator(".dialogue-next").count()) await page.locator(".dialogue-next").click();
}
async function start(page) {
  await page.locator('[data-difficulty="de"]').click();
  await page.locator('[data-hotspot-id="hs_start"]').click();
  await closeDialogue(page);
}
async function inViewport(locator) {
  return locator.evaluate(el => {
    const r = el.getBoundingClientRect();
    return r.left >= 0 && r.right <= innerWidth + 1 && r.top >= 0 && r.bottom <= innerHeight + 1;
  });
}
async function screenshot(page, name) {
  await page.screenshot({ path: `${out}/${name}.png`, fullPage: true, animations: "disabled" });
}

try {
  for (const width of [320, 390, 768, 1280, 1920]) {
    const page = await open(width, width < 721 ? 844 : 900);
    assert.equal(await page.locator("html").getAttribute("data-theme"), "dossier");
    assert.equal(await page.locator(".title-theme").count(), 0);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
    await page.locator("[data-title-settings]").scrollIntoViewIfNeeded();
    assert.equal(await inViewport(page.locator("[data-title-settings]")), true);
    await screenshot(page, `title-dossier-${width}`);
    await page.locator("[data-title-settings]").click();
    assert.equal(await inViewport(page.locator(".modal-card")), true, "settings card must fit the viewport");
    assert.equal(await page.locator('[name="visual-theme"]').count(), 5);
    for (const theme of themes) {
      await page.locator(`[name="visual-theme"][value="${theme}"]`).check();
      assert.equal(await page.locator("html").getAttribute("data-theme"), theme);
    }
    await page.locator('[name="visual-theme"][value="dossier"]').check();
    await page.keyboard.press("ArrowDown");
    assert.equal(await page.locator("html").getAttribute("data-theme"), "section", "native radio keyboard navigation");
    await page.locator('[name="visual-theme"][value="dossier"]').check();
    await screenshot(page, `settings-${width}`);
    await page.keyboard.press("Escape");
    assert.equal(await page.locator("[data-title-settings]").evaluate(el => el === document.activeElement), true);
    await page.reload();
    assert.equal(await page.locator('[data-hotspot-id="hs_continue"]').count(), 0, "title preferences alone are not game progress");
    await start(page);
    await page.locator('[data-hud="settings"]').click();
    await page.locator('[data-k="fontScale"]').fill("1.4");
    await page.locator("[data-close]").click();
    const sizes = await page.locator(".hud-btn").evaluateAll(els => els.map(el => parseFloat(getComputedStyle(el).fontSize)));
    assert.ok(sizes.every(size => size >= 19.5), `HUD did not scale: ${sizes}`);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
    await page.locator('[data-hud="note"]').click();
    await screenshot(page, `notebook-large-${width}`);
    assert.equal(await inViewport(page.locator("#hud-note [data-panel-close]")), true, "notebook close must stay reachable");
    assert.equal(await page.locator("#hud-note").evaluate(el => el.scrollWidth > el.clientWidth), false, "large text must wrap within notebook");
    await page.locator("#hud-note [data-panel-close]").click();
    await page.evaluate(() => window.__ORION_GAME__.applySettingsPatch({ fontScale: 1 }));
    await screenshot(page, `office-${width}`);
    if (width === 320 || width === 390) {
      const scroller = page.locator(".page-pan");
      const beforeSwipe = await scroller.evaluate(el => el.scrollLeft);
      const scene = await scroller.boundingBox();
      const cdp = await page.context().newCDPSession(page);
      const y = scene.y + scene.height / 2;
      await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: 50, y }] });
      for (let x = 70; x <= width - 40; x += 20) {
        await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x, y }] });
        await page.waitForTimeout(20);
      }
      await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
      await page.waitForFunction(before => document.querySelector(".page-pan").scrollLeft < before - 40, beforeSwipe);
      await cdp.detach();
      await page.evaluate(() => {
        const game = window.__ORION_GAME__;
        game.save.flags.directory_complete = true;
        game.notify();
      });
      const left = page.locator('[data-pan="left"]');
      while (await left.isEnabled()) {
        await left.focus();
        await page.keyboard.press("Enter");
      }
      assert.match(await page.locator(".chapter-copy").innerText(), /cửa bên trái/);
      const door = page.locator('[data-hotspot-id="hs_door_side"]');
      const doorBox = await door.boundingBox();
      assert.ok(doorBox.width >= 44, `door target too narrow: ${doorBox.width}`);
      assert.equal(await inViewport(door), true, "entire guard door must be reachable");
      await screenshot(page, `guard-door-${width}`);
      await door.tap();
      assert.equal(await page.locator(".page-stage").getAttribute("data-page-id"), "page_guard");
      checks.push(`guard door at ${width}px: native touch swipe, complete target, correct direction, tap enters room`);
    }
    checks.push(`layout ${width}px, five themes, keyboard selection, 140% HUD text`);
    await page.close();
  }

  const zoomPage = await open(640, 450);
  await zoomPage.locator("[data-title-settings]").click();
  assert.equal(await inViewport(zoomPage.locator(".modal-card")), true);
  await zoomPage.locator('[data-k="fontScale"]').fill("1.4");
  await zoomPage.locator("[data-close]").click();
  await start(zoomPage);
  await zoomPage.locator('[data-hud="note"]').click();
  await screenshot(zoomPage, "notebook-zoom-reflow");
  assert.equal(await inViewport(zoomPage.locator("#hud-note [data-panel-close]")), true);
  assert.equal(await zoomPage.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
  await zoomPage.close();
  checks.push("640×450 reflow (200% desktop viewport) with 140% text: settings and notebook remain usable");

  const page = await open(1280);
  for (const theme of themes) {
    await page.locator("[data-title-settings]").click();
    await page.locator(`[name="visual-theme"][value="${theme}"]`).check();
    await page.locator("[data-close]").click();
    await screenshot(page, `theme-${theme}`);
  }
  await start(page);
  await page.locator('[data-hotspot-id="hs_scrap_keyboard"]').click();
  await closeDialogue(page);
  const before = await page.evaluate(key => JSON.parse(localStorage.getItem(key)), saveKey);
  await page.reload();
  await page.locator("[data-title-settings]").click();
  await page.locator('[name="visual-theme"][value="section"]').check();
  await page.locator("[data-close]").click();
  await page.reload();
  assert.equal(await page.locator("html").getAttribute("data-theme"), "section");
  const after = await page.evaluate(key => JSON.parse(localStorage.getItem(key)), saveKey);
  assert.deepEqual({ ...after, settings: null }, { ...before, settings: null }, "title settings must preserve the saved game");
  await page.locator('[data-hotspot-id="hs_continue"]').click();
  assert.equal(await page.locator(".page-stage").getAttribute("data-page-id"), before.pageId);
  checks.push("theme preference persists on title without changing saved progress");

  await page.evaluate(() => window.__ORION_GAME__.applySettingsPatch({ allowFlash: false, reducedMotion: false }));
  assert.equal(await page.locator(".rain-lightning").evaluate(el => getComputedStyle(el).animationName), "none");
  assert.notEqual(await page.locator(".rain-near").evaluate(el => getComputedStyle(el).animationName), "none");
  await page.evaluate(() => window.__ORION_GAME__.applySettingsPatch({ allowFlash: true }));
  assert.equal(await page.locator(".rain-lightning").evaluate(el => getComputedStyle(el).animationName), "window-lightning");
  for (const mode of ["app", "os"]) {
    await page.evaluate(mode => window.__ORION_GAME__.applySettingsPatch({ reducedMotion: mode === "app" }), mode);
    if (mode === "os") await page.emulateMedia({ reducedMotion: "reduce" });
    const animations = await page.locator(".panel-rain svg *").evaluateAll(els => els.map(el => getComputedStyle(el).animationName));
    assert.ok(animations.every(name => name === "none"), `${mode}: ${animations}`);
  }
  checks.push("flash opt-out keeps rain; app and OS reduced motion stop every weather layer");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.evaluate(key => {
    const save = JSON.parse(localStorage.getItem(key));
    delete save.settings.theme;
    localStorage.setItem(key, JSON.stringify(save));
  }, saveKey);
  await page.reload();
  assert.equal(await page.locator("html").getAttribute("data-theme"), "dossier", "old saves migrate to the default theme");
  checks.push("old save migration retains game and selects Dossier");
  await page.close();
  assert.deepEqual(errors, []);
  writeFileSync(`${out}/verification.json`, JSON.stringify({ checks, errors }, null, 2));
  console.log(JSON.stringify({ checks, errors }, null, 2));
} finally {
  await browser.close();
}
