/** Record real UI actions in a separate browser; never solve a puzzle or show a code. */
import { chromium } from "playwright";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve, join } from "node:path";
import { performance } from "node:perf_hooks";
import assert from "node:assert/strict";

const outIndex = process.argv.indexOf("--out");
const out = resolve(outIndex >= 0 ? process.argv[outIndex + 1] : "../outputs/tutorial");
mkdirSync(out, { recursive: true });
const timings = JSON.parse(readFileSync(join(out, "timings.json"), "utf8"));
// A small removable corner slate provides frame-accurate sync despite screencast delays.
const syncColors = ['#4040e0', '#40e040', '#e04040', '#40e0e0', '#e040e0', '#e0e040', '#404080', '#408040', '#804040'];
const endColor = '#e0e0e0';
const browser = await chromium.launch({ headless: true, channel: "chrome" });
const context = await browser.newContext({
  viewport: { width: 1440, height: 800 }, deviceScaleFactor: 1,
  recordVideo: { dir: join(out, "raw"), size: { width: 1440, height: 800 } },
});
await context.route("http://127.0.0.1:8790/**", (route) => route.abort());
await context.addInitScript(() => {
  document.addEventListener("DOMContentLoaded", () => {
    const cursor = document.createElement("div");
    cursor.style.cssText = "position:fixed;left:0;top:0;width:28px;height:34px;z-index:2147483647;pointer-events:none;transform:translate(-100px,-100px)";
    cursor.innerHTML = '<svg width="28" height="34" viewBox="0 0 28 34"><path d="M3 2v26l7-7 6 11 5-3-6-10h10Z" fill="white" stroke="#132631" stroke-width="2"/></svg>';
    document.body.append(cursor);
    const sync = document.createElement('div');
    sync.dataset.tutorialSync = '1';
    sync.style.cssText = 'position:fixed;left:0;top:0;width:16px;height:16px;z-index:2147483647;pointer-events:none';
    sync.style.background = sessionStorage.getItem('orion.tutorial.sync') ?? '#202020';
    document.body.append(sync);
    document.addEventListener("mousemove", (event) => cursor.style.transform = `translate(${event.clientX}px,${event.clientY}px)`);
    document.addEventListener("mousedown", () => cursor.style.filter = "drop-shadow(0 0 5px #e8b367)");
    document.addEventListener("mouseup", () => cursor.style.filter = "none");
  });
});
const page = await context.newPage();
page.setDefaultTimeout(12_000);
const errors = [];
page.on("pageerror", (error) => errors.push(error.message));
const video = page.video();
const timeline = [];
let origin;
async function point(locator) {
  await locator.scrollIntoViewIfNeeded();
  const box = await locator.boundingBox();
  assert.ok(box);
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 18 });
  await page.waitForTimeout(200);
}
async function click(locator) { await point(locator); await locator.click(); await page.waitForTimeout(250); }
async function closeDialogue() {
  for (let i = 0; i < 8 && await page.locator(".dialogue-next").count(); i++) {
    await click(page.locator(".dialogue-next"));
  }
}
async function take(id, action) {
  const source = timings.find((step) => step.id === id);
  const syncColor = syncColors[timings.indexOf(source)];
  await page.evaluate(color => {
    sessionStorage.setItem('orion.tutorial.sync', color);
    document.querySelector('[data-tutorial-sync]').style.background = color;
  }, syncColor);
  const start = performance.now();
  origin ??= start;
  console.log(`Recording ${id}...`, { seconds: source.duration.toFixed(2) });
  await action();
  await page.waitForTimeout(Math.max(0, source.duration * 1000 - (performance.now() - start)));
  const duration = (performance.now() - start) / 1000;
  timeline.push({ ...source, syncColor, start: (start - origin) / 1000, duration });
  await page.screenshot({ path: join(out, `${id}-capture.png`) });
}
try {
  await page.goto("http://127.0.0.1:5173/?skipA11y=1", { waitUntil: "networkidle" });
  await page.waitForSelector(".title-start");
  await take("overview", async () => { await point(page.locator(".title-brand-line")); });
  await take("start", async () => {
    await click(page.locator('[data-difficulty="de"]'));
    await click(page.locator(".title-start"));
    await closeDialogue();
    await page.waitForSelector('[data-page-id="page_office"]');
  });
  assert.match(await page.locator('[data-panel-id="office_wide"] .panel-bg').getAttribute("src"), /\/noir\//);
  await take("objective", async () => {
    await point(page.locator(".chapter-copy p"));
    await page.waitForTimeout(1200);
    await click(page.locator('[data-hud="look"]'));
    await point(page.locator('[data-hotspot-id="hs_scrap_keyboard"]'));
  });
  await take("inventory", async () => {
    await click(page.locator('[data-hotspot-id="hs_scrap_keyboard"]'));
    await closeDialogue();
    await click(page.locator('[data-hud="inv"]'));
    await click(page.locator('[data-item="scrap_a"]'));
    await point(page.locator("[data-inv-desc]"));
  });
  await take("puzzle", async () => {
    await click(page.locator('#hud-inv [data-panel-close]'));
    for (const id of ["hs_scrap_mug", "hs_scrap_frame"]) {
      await click(page.locator(`[data-hotspot-id="${id}"]`));
      await closeDialogue();
    }
    await click(page.locator('[data-hotspot-id="hs_assemble"]'));
    await click(page.locator('[data-piece="scrap_b"]'));
    await click(page.locator('.dir-slot[data-slot="0"]'));
    // Remove the demonstration placement; it is deliberately not a solution.
    await click(page.locator('.dir-slot[data-slot="0"]'));
    assert.equal(await page.locator(".dir-result").isHidden(), true);
    assert.equal(await page.locator(".dir-slot.filled").count(), 0);
  });
  await take("notebook", async () => {
    await click(page.locator(".puzzle-shell [data-close]"));
    await click(page.locator('[data-hud="note"]'));
    await point(page.locator('[data-note="0"]'));
    await page.waitForTimeout(1200);
    await point(page.locator(".dossier-heading"));
  });
  await take("phone", async () => {
    await click(page.locator('#hud-note [data-panel-close]'));
    await click(page.locator('[data-hud="phone"]'));
    await point(page.locator(".phone-quick"));
    for (const digit of ["1", "0", "1"]) await click(page.locator(`[data-digit="${digit}"]`));
    await point(page.locator("[data-call]"));
    // Do not call: spoken clues would disclose code digits.
  });
  await take("settings", async () => {
    await click(page.locator(".phone-x"));
    await point(page.locator('[data-hud="hint"]'));
    await click(page.locator('[data-hud="settings"]'));
    await point(page.locator('[data-k="volVoice"]'));
    await page.locator('[data-k="volVoice"]').fill("0.65");
    await page.locator('[data-k="volVoice"]').dispatchEvent("input");
    await point(page.locator('[data-k="fontScale"]'));
    await page.locator('[data-k="fontScale"]').fill("1.1");
    await click(page.locator('[data-k="reducedMotion"]'));
  });
  await take("resume", async () => {
    await click(page.locator('#settings-modal [data-close]'));
    await page.reload({ waitUntil: "networkidle" });
    const resume = page.locator('[data-hotspot-id="hs_continue"]');
    await resume.waitFor({ state: "visible" });
    await point(resume);
    await page.waitForTimeout(1400);
    await click(resume);
    await page.waitForSelector('[data-page-id="page_office"]');
    assert.equal(await page.locator("#new-game-confirm").count(), 0);
    assert.equal(await page.evaluate(() => window.__ORION_GAME__.save.inventory.length), 3, "Continue must preserve collected evidence");
    await page.mouse.move(1380, 760, { steps: 12 });
  });
  const audit = await page.evaluate(() => {
    const save = window.__ORION_GAME__.save;
    return { stage: save.stage, directorySolved: !!save.flags.directory_complete,
      cctvSolved: !!save.flags.cctv_complete, archiveSolved: !!save.flags.terminal_complete,
      cablesSolved: !!save.flags.cables_complete, heardAnyCode: !!(save.flags.heard101 || save.flags.heard102 || save.flags.heard103),
      notes: [save.flags.noteA, save.flags.noteB, save.flags.noteC].filter(Boolean), endings: save.endingsOpened };
  });
  assert.equal(audit.directorySolved || audit.cctvSolved || audit.archiveSolved || audit.cablesSolved || audit.heardAnyCode, false);
  assert.deepEqual(audit.notes, []);
  assert.deepEqual(audit.endings, []);
  assert.deepEqual(errors, []);
  const end = performance.now();
  const contentSeconds = (end - origin) / 1000;
  for (let i = 0; i < timeline.length; i++) {
    // Include screenshot/transition gaps so later narration cannot drift early.
    timeline[i].duration = (timeline[i + 1]?.start ?? contentSeconds) - timeline[i].start;
  }
  await page.evaluate(color => {
    document.querySelector('[data-tutorial-sync]').style.background = color;
  }, endColor);
  await page.waitForTimeout(350);
  await page.close();
  await video.saveAs(join(out, "orion-tutorial-raw.webm"));
  writeFileSync(join(out, "recording.json"), JSON.stringify({ timeline, audit,
    content_seconds: contentSeconds, sync_end_color: endColor, artwork: "noir", viewport: { width: 1440, height: 800 } }, null, 2));
  console.log("Recording complete. Spoiler audit passed; no puzzle solved, code heard, digits entered in notes, or ending shown.");
} finally {
  await context.close();
  await browser.close();
}
