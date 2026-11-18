/**
 * Playwright playthrough → KẾT 1 (+ khóa màn, sai cửa) với cơ chế Giai đoạn D.
 * Usage: node scripts/playthrough-b.mjs
 * ORION_DIFFICULTY=de|thuong|kho (mặc định thuong)
 */
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ART = process.env.ORION_ARTIFACTS || join(__dirname, "..", "artifacts");
mkdirSync(ART, { recursive: true });

const BASE = process.env.ORION_URL || "http://127.0.0.1:5173/?debug=1&skipA11y=1";
const DIFFICULTY = process.env.ORION_DIFFICULTY || "thuong";
const PREFIX = DIFFICULTY === "thuong" ? "b" : `b-${DIFFICULTY}`;
const CABLE_ANSWER = { red: "p3", blue: "p4", yellow: "p1", green: "p2" };

async function clickDebug(page, sel) {
  await page.locator(`.debug-panel ${sel}`).click({ timeout: 8000, force: true });
}

async function clickHs(page, id) {
  // dismiss leftover dialogue
  for (let i = 0; i < 3; i++) {
    const next = page.locator(".dialogue-next");
    if (await next.count()) await next.click();
    await page.waitForTimeout(80);
  }
  // Hotspot không nhận click khi trang đang chạy hiệu ứng chuyển
  await page.waitForFunction(() => !document.querySelector(".page-stage")?.dataset.transition);
  await page.locator(`[data-hotspot-id="${id}"]`).click({ force: true, timeout: 10000 });
}

async function advanceIntro(page, difficulty = DIFFICULTY) {
  await page.locator(`.title-difficulty [data-difficulty="${difficulty}"]`).click();
  await page.waitForTimeout(100);
  await page.locator('[data-hotspot-id="hs_start"]').click();
  for (let i = 0; i < 10; i++) {
    const next = page.locator(".dialogue-next");
    if (await next.count()) await next.click();
    await page.waitForTimeout(120);
  }
  await page.waitForSelector('[data-page-id="page_office"]', { timeout: 10000 });
}

async function main() {
  const browser = await chromium.launch({
    headless: true,
    executablePath: process.env.CHROME_PATH || undefined,
    channel: process.env.CHROME_PATH ? undefined : "chrome",
    args: ["--no-sandbox", "--disable-gpu"],
  });
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  globalThis.__orionPage = page;

  await page.goto(BASE, { waitUntil: "networkidle" });
  await page.waitForSelector(".page-stage", { timeout: 15000 });
  await page.screenshot({ path: join(ART, `${PREFIX}-01-title.png`) });
  await advanceIntro(page);
  await page.screenshot({ path: join(ART, `${PREFIX}-02-office.png`) });

  // --- Directory puzzle ---
  await clickDebug(page, '[data-dbg="scrap"]');
  await page.waitForTimeout(200);
  await clickHs(page, "hs_assemble");
  await page.waitForSelector(".puzzle-shell");
  const hasDecoy = (await page.locator('.dir-piece[data-piece="scrap_decoy"]').count()) > 0;
  console.log("DIRECTORY decoy:", hasDecoy);
  if (hasDecoy) {
    // Sai có chủ đích: mảnh nhiễu ở ô trên → bị trừ giờ
    for (const [i, id] of [["0", "scrap_decoy"], ["1", "scrap_b"], ["2", "scrap_c"]]) {
      await page.locator(`.dir-piece[data-piece="${id}"]`).click();
      await page.locator(".dir-slot").nth(Number(i)).click();
      await page.waitForTimeout(80);
    }
    console.log("DIRECTORY wrong:", await page.locator("[data-feedback]").innerText());
    await page.screenshot({ path: join(ART, `${PREFIX}-03a-directory-wrong.png`) });
  }
  for (const [i, id] of ["scrap_a", "scrap_b", "scrap_c"].entries()) {
    await page.locator(`.dir-piece[data-piece="${id}"]`).click();
    await page.locator(".dir-slot").nth(i).click();
    await page.waitForTimeout(100);
  }
  await page.waitForSelector(".dir-result:not([hidden])", { timeout: 8000 });
  await page.screenshot({ path: join(ART, `${PREFIX}-03-directory-win.png`) });
  await page.locator(".puzzle-shell [data-close]").click();
  await page.waitForTimeout(300);

  // Side door open
  await clickHs(page, "hs_door_side");
  await page.waitForSelector('[data-page-id="page_guard"]');

  // --- CCTV ---
  await clickHs(page, "hs_cctv");
  await page.waitForSelector(".cctv-list");
  const noisy = await page.locator(".cctv-time.is-noise").count();
  console.log("CCTV noisy frames:", noisy);
  await page.locator("[data-check]").click();
  console.log("CCTV first check:", await page.locator("[data-feedback]").innerText());
  await page.screenshot({ path: join(ART, `${PREFIX}-03b-cctv-noisy.png`) });
  // Bubble-sort theo data-id (f1…f6 = thứ tự thật)
  for (let pass = 0; pass < 40; pass++) {
    const ids = await page.locator(".cctv-item").evaluateAll((els) => els.map((e) => e.dataset.id));
    let swapped = false;
    for (let i = 0; i < ids.length - 1; i++) {
      if (ids[i] > ids[i + 1]) {
        await page.locator(".cctv-item").nth(i + 1).locator("[data-up]").click();
        swapped = true;
        await page.waitForTimeout(80);
        break;
      }
    }
    if (!swapped) break;
  }
  await page.locator("[data-check]").click();
  await page.screenshot({ path: join(ART, `${PREFIX}-03b-cctv-solved.png`) });
  await page.locator("[data-locker]").click();
  await page.waitForTimeout(300);
  await page.screenshot({ path: join(ART, `${PREFIX}-03b-cctv.png`) });
  await page.locator(".puzzle-shell [data-close]").click().catch(() => {});
  await page.waitForTimeout(300);

  await clickHs(page, "hs_to_archive");
  await page.waitForSelector('[data-page-id="page_archive"]');

  // --- Terminal ---
  await clickHs(page, "hs_terminal");
  await page.waitForSelector(".term-input");
  const needsPin = (await page.locator("[data-term-pin]").count()) > 0;
  console.log("TERMINAL needs PIN:", needsPin);
  // sai tên, rồi (nếu cần PIN) đúng tên sai mã, rồi đúng
  await page.fill("[data-term-name]", "Minh");
  await page.locator("[data-submit]").click();
  console.log("TERMINAL bad name:", (await page.locator(".term-screen").innerText()).replace(/\n/g, " | "));
  if (needsPin) {
    await page.fill("[data-term-name]", "Khải");
    await page.fill("[data-term-pin]", "22:41");
    await page.locator("[data-submit]").click();
    console.log("TERMINAL bad pin:", (await page.locator(".term-screen").innerText()).replace(/\n/g, " | "));
    await page.screenshot({ path: join(ART, `${PREFIX}-03c-terminal-badpin.png`) });
    await page.fill("[data-term-pin]", "22:44");
  }
  await page.fill("[data-term-name]", "Khải");
  await page.locator("[data-submit]").click();
  await page.waitForTimeout(300);
  await page.screenshot({ path: join(ART, `${PREFIX}-03c-terminal.png`) });
  await page.locator(".puzzle-shell [data-close]").click().catch(() => {});

  await clickHs(page, "hs_to_hacker");
  await page.waitForSelector('[data-page-id="page_hacker"]');

  // --- Cables ---
  await clickHs(page, "hs_cables");
  await page.waitForSelector(".cable-board");
  const rulesShown = (await page.locator("[data-rules]").count()) > 0;
  console.log("CABLES rules before note:", rulesShown);
  if (!rulesShown) {
    await page.screenshot({ path: join(ART, `${PREFIX}-03d-cables-nonote.png`) });
    await page.locator(".puzzle-shell [data-close]").click();
    await clickHs(page, "hs_rack_note");
    await page.waitForTimeout(200);
    await page.screenshot({ path: join(ART, `${PREFIX}-03d-rack-note.png`) });
    await clickHs(page, "hs_cables");
    await page.waitForSelector("[data-rules]");
  }
  for (const [id, port] of Object.entries(CABLE_ANSWER)) {
    await page.locator(`.cable-left .cable-jack[data-id="${id}"]`).click();
    await page.locator(`.cable-right .cable-jack[data-id="${port}"]`).click();
    await page.waitForTimeout(80);
  }
  await page.waitForFunction(() => document.body.innerText.includes("SÁNG"), null, {
    timeout: 5000,
  });
  await page.screenshot({ path: join(ART, `${PREFIX}-03d-cables.png`) });
  await page.locator(".puzzle-shell [data-close]").click().catch(() => {});

  // Phone listen 101
  await page.locator('[data-hud="phone"]').click();
  await page.waitForSelector(".phone-panel");
  await page.screenshot({ path: join(ART, `${PREFIX}-04-phone.png`) });
  await page.locator(".phone-speed:not([disabled])").first().click();
  await page.waitForTimeout(600);
  await page.locator("[data-hangup]").click();
  await page.waitForTimeout(200);
  await page.locator(".phone-panel [data-close]").click();

  // Door wrong then right
  await clickHs(page, "hs_to_door");
  await page.waitForSelector('[data-page-id="page_door"]');
  await clickHs(page, "hs_keypad");
  await page.waitForSelector(".door-keypad");
  await page.screenshot({ path: join(ART, `${PREFIX}-05-door.png`) });
  for (const d of ["1", "1", "1"]) await page.locator(`.door-key[data-key="${d}"]`).click();
  await page.locator('.door-key[data-key="ok"]').click();
  await page.waitForTimeout(400);
  for (const d of ["7", "3", "9"]) await page.locator(`.door-key[data-key="${d}"]`).click();
  await page.locator('.door-key[data-key="ok"]').click();
  await page.waitForSelector(".ending-overlay", { timeout: 10000 });
  const meta = (await page.locator(".ending-meta").allInnerTexts()).join(" | ");
  await page.screenshot({ path: join(ART, `${PREFIX}-06-ending-win.png`) });
  console.log("ENDING:", meta);

  // Stage lock fresh
  const page2 = await browser.newPage();
  await page2.goto(BASE, { waitUntil: "networkidle" });
  await page2.waitForSelector(".page-stage", { timeout: 15000 });
  await advanceIntro(page2);
  await page2.locator('[data-hotspot-id="hs_door_side_locked"]').click();
  await page2.waitForTimeout(200);
  const locked = await page2.locator(".dialogue-layer").innerText();
  console.log("LOCKED_SIDE:", locked.replace(/\s+/g, " ").slice(0, 100));
  await page2.screenshot({ path: join(ART, `${PREFIX}-07-stage-locked.png`) });

  // 113 → KẾT 3
  await page2.locator('[data-hud="phone"]').click();
  await page2.locator("[data-113]").click();
  await page2.waitForSelector(".ending-overlay");
  await page2.screenshot({ path: join(ART, `${PREFIX}-08-ending-police.png`) });
  console.log("ENDING3:", (await page2.locator(".ending-meta").allInnerTexts()).join(" | "));

  await browser.close();
  console.log("OK full Phase B playthrough");
}

main().catch(async (e) => {
  console.error(e);
  await globalThis.__orionPage
    ?.screenshot({ path: join(ART, `${PREFIX}-FAIL.png`) })
    .catch(() => {});
  process.exit(1);
});
