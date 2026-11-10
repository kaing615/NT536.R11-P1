/**
 * Playwright playthrough Giai đoạn B → KẾT 1 (+ khóa màn, sai cửa).
 * Usage: node scripts/playthrough-b.mjs
 */
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ART = "/opt/cursor/artifacts";
mkdirSync(ART, { recursive: true });

const BASE = process.env.ORION_URL || "http://127.0.0.1:5174/?debug=1&skipA11y=1";

async function clickDebug(page, sel) {
  await page.locator(`.debug-panel ${sel}`).click({ timeout: 8000, force: true });
}

async function clickHs(page, id) {
  // dismiss leftover dialogue
  for (let i = 0; i < 3; i++) {
    await page.keyboard.press("Space");
    await page.waitForTimeout(80);
  }
  await page.locator(`[data-hotspot-id="${id}"]`).click({ force: true, timeout: 10000 });
}

async function advanceIntro(page) {
  await page.locator('[data-hotspot-id="hs_start"]').click();
  for (let i = 0; i < 10; i++) {
    await page.keyboard.press("Space");
    await page.waitForTimeout(120);
  }
  await page.waitForSelector('[data-page-id="page_office"]', { timeout: 10000 });
}

async function main() {
  const browser = await chromium.launch({
    headless: true,
    executablePath: process.env.CHROME_PATH || "/usr/local/bin/google-chrome",
    args: ["--no-sandbox", "--disable-gpu"],
  });
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });

  await page.goto(BASE, { waitUntil: "networkidle" });
  await page.waitForSelector(".page-stage", { timeout: 15000 });
  await page.screenshot({ path: join(ART, "b-01-title.png") });
  await advanceIntro(page);
  await page.screenshot({ path: join(ART, "b-02-office.png") });

  // --- Directory puzzle ---
  await clickDebug(page, '[data-dbg="scrap"]');
  await page.waitForTimeout(200);
  await clickHs(page, "hs_assemble");
  await page.waitForSelector(".puzzle-shell");
  for (let i = 0; i < 3; i++) {
    await page.locator(".dir-piece").first().click();
    await page.locator(".dir-slot").nth(i).click();
    await page.waitForTimeout(100);
  }
  await page.waitForSelector(".dir-result:not([hidden])", { timeout: 8000 });
  await page.screenshot({ path: join(ART, "b-03-directory-win.png") });
  await page.locator(".puzzle-shell [data-close]").click();
  await page.waitForTimeout(300);

  // Side door open
  await clickHs(page, "hs_door_side");
  await page.waitForSelector('[data-page-id="page_guard"]');

  // --- CCTV ---
  await clickHs(page, "hs_cctv");
  await page.waitForSelector(".cctv-list");
  // Bubble-sort via up buttons until times ascending
  for (let pass = 0; pass < 6; pass++) {
    const times = await page.locator(".cctv-time").allTextContents();
    let swapped = false;
    for (let i = 0; i < times.length - 1; i++) {
      if (times[i] > times[i + 1]) {
        await page.locator(".cctv-item").nth(i + 1).locator("[data-up]").click();
        swapped = true;
        await page.waitForTimeout(80);
        break;
      }
    }
    if (!swapped) break;
  }
  await page.locator("[data-check]").click();
  await page.locator("[data-locker]").click();
  await page.waitForTimeout(300);
  await page.screenshot({ path: join(ART, "b-03b-cctv.png") });
  await page.locator(".puzzle-shell [data-close]").click().catch(() => {});
  await page.waitForTimeout(300);

  await clickHs(page, "hs_to_archive");
  await page.waitForSelector('[data-page-id="page_archive"]');

  // --- Terminal ---
  await clickHs(page, "hs_terminal");
  await page.waitForSelector(".term-input");
  // wrong then right
  await page.fill(".term-input", "Minh");
  await page.locator("[data-submit]").click();
  await page.fill(".term-input", "Khải");
  await page.locator("[data-submit]").click();
  await page.waitForTimeout(300);
  await page.screenshot({ path: join(ART, "b-03c-terminal.png") });
  await page.locator(".puzzle-shell [data-close]").click().catch(() => {});

  await clickHs(page, "hs_to_hacker");
  await page.waitForSelector('[data-page-id="page_hacker"]');

  // --- Cables ---
  await clickHs(page, "hs_cables");
  await page.waitForSelector(".cable-board");
  const leftIds = await page.locator(".cable-left .cable-jack").evaluateAll((els) =>
    els.map((e) => e.getAttribute("data-id")),
  );
  for (const id of leftIds) {
    await page.locator(`.cable-left .cable-jack[data-id="${id}"]`).click();
    await page.locator(`.cable-right .cable-jack[data-id="${id}"]`).click();
    await page.waitForTimeout(80);
  }
  await page.waitForFunction(() => document.body.innerText.includes("SÁNG"), null, {
    timeout: 5000,
  });
  await page.screenshot({ path: join(ART, "b-03d-cables.png") });
  await page.locator(".puzzle-shell [data-close]").click().catch(() => {});

  // Phone listen 101
  await page.locator('[data-hud="phone"]').click();
  await page.waitForSelector(".phone-panel");
  await page.screenshot({ path: join(ART, "b-04-phone.png") });
  await page.locator(".phone-row .btn", { hasText: "Nghe thử" }).first().click();
  await page.waitForTimeout(300);
  await page.locator(".phone-panel [data-close]").click();

  // Door wrong then right
  await clickHs(page, "hs_to_door");
  await page.waitForSelector('[data-page-id="page_door"]');
  await clickHs(page, "hs_keypad");
  await page.waitForSelector(".door-keypad");
  await page.screenshot({ path: join(ART, "b-05-door.png") });
  for (const d of ["1", "1", "1"]) await page.locator(`.door-key[data-key="${d}"]`).click();
  await page.locator('.door-key[data-key="ok"]').click();
  await page.waitForTimeout(400);
  for (const d of ["7", "3", "9"]) await page.locator(`.door-key[data-key="${d}"]`).click();
  await page.locator('.door-key[data-key="ok"]').click();
  await page.waitForSelector(".ending-overlay", { timeout: 10000 });
  const meta = await page.locator(".ending-meta").innerText();
  await page.screenshot({ path: join(ART, "b-06-ending-win.png") });
  console.log("ENDING:", meta);

  // Stage lock fresh
  const page2 = await browser.newPage();
  await page2.goto(BASE, { waitUntil: "networkidle" });
  await advanceIntro(page2);
  await page2.locator('[data-hotspot-id="hs_door_side_locked"]').click();
  await page2.waitForTimeout(200);
  const locked = await page2.locator(".dialogue-layer").innerText();
  console.log("LOCKED_SIDE:", locked.replace(/\s+/g, " ").slice(0, 100));
  await page2.screenshot({ path: join(ART, "b-07-stage-locked.png") });

  // 113 → KẾT 3
  await page2.locator('[data-hud="phone"]').click();
  await page2.locator("[data-113]").click();
  await page2.waitForSelector(".ending-overlay");
  await page2.screenshot({ path: join(ART, "b-08-ending-police.png") });
  console.log("ENDING3:", await page2.locator(".ending-meta").innerText());

  await browser.close();
  console.log("OK full Phase B playthrough");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
