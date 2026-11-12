/**
 * Playwright — cơ chế Giai đoạn D: cảnh báo tuần tra, hết giờ, khóa terminal,
 * Khó không cho bỏ qua, gợi ý không reset câu đố đang mở.
 * Usage: node scripts/playthrough-d.mjs   (ORION_URL như playthrough-b)
 */
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
import { join } from "node:path";

const ART = "/opt/cursor/artifacts";
mkdirSync(ART, { recursive: true });
const BASE = process.env.ORION_URL || "http://127.0.0.1:5174/?debug=1&skipA11y=1";

async function freshGame(browser, difficulty, pageId) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  page.on("pageerror", (e) => console.log("PAGEERROR", e.message));
  await page.goto(BASE, { waitUntil: "networkidle" });
  await page.waitForSelector(".page-stage");
  await page.locator(`.title-difficulty [data-difficulty="${difficulty}"]`).click();
  await page.evaluate((pid) => {
    const g = window.__ORION_GAME__;
    g.startNewGame();
    if (pid) g.debugGoto(pid);
    else g.runAction({ type: "goto", pageId: "page_office", stage: "office" });
    g.activeDialogueId = null;
    g.notify();
  }, pageId);
  await page.waitForFunction(() => !document.querySelector(".page-stage")?.dataset.transition);
  return page;
}

const flags = (page) => page.evaluate(() => window.__ORION_GAME__.save.flags);

async function main() {
  const browser = await chromium.launch({
    headless: true,
    executablePath: process.env.CHROME_PATH || "/usr/local/bin/google-chrome",
    args: ["--no-sandbox", "--disable-gpu"],
  });

  // 1. Cảnh báo 1 phút → hết giờ → KẾT 2 (hết giờ)
  {
    const page = await freshGame(browser, "kho");
    assert.equal((await flags(page)).difficulty, "kho");
    await page.evaluate(() => {
      window.__ORION_GAME__.save.flags.timeLeftMs = 61_500;
    });
    await page.waitForSelector(".toast-warn", { timeout: 5000 });
    const warn = await page.locator(".toast-warn").innerText();
    await page.waitForSelector(".hud-clock.is-critical");
    const dlg = await page.evaluate(() => window.__ORION_GAME__.activeDialogueId);
    console.log("WARN toast:", warn, "| dialogue:", dlg);
    assert.equal(dlg, "patrol_warning_1");
    await page.screenshot({ path: join(ART, "d-01-patrol-warning.png") });

    await page.evaluate(() => {
      window.__ORION_GAME__.save.flags.timeLeftMs = 2_000;
    });
    await page.waitForSelector(".ending-overlay", { timeout: 6000 });
    const f = await flags(page);
    assert.equal(f.timeout, true);
    assert.equal(await page.evaluate(() => window.__ORION_GAME__.save.stage), "ending_alarm");
    for (let i = 0; i < 5; i++) {
      if (await page.locator("[data-next]").isHidden()) break;
      await page.locator("[data-next]").click();
    }
    const line = await page.locator("[data-line]").innerText();
    const stats = await page.locator("[data-ending-stats]").innerText();
    console.log("TIMEOUT ending:", line, "|", stats);
    assert.match(stats, /hết giờ/);
    assert.equal(await page.locator("[data-hub]").isHidden(), true, "hết giờ không cho về văn phòng");
    await page.screenshot({ path: join(ART, "d-02-timeout-ending.png") });
    await page.close();
  }

  // 2. Terminal: 3 lần sai liên tiếp → tạm khóa (Thường 20s)
  {
    const page = await freshGame(browser, "thuong", "page_archive");
    await page.evaluate(() => window.__ORION_GAME__.openPuzzle("terminal_password"));
    await page.waitForSelector("[data-term-pin]");
    const before = (await flags(page)).timeLeftMs;
    for (let i = 0; i < 3; i++) {
      await page.fill("[data-term-name]", "khai");
      await page.fill("[data-term-pin]", `000${i}`);
      await page.locator("[data-submit]").click();
    }
    const screen = await page.locator(".term-screen").innerText();
    console.log("LOCKOUT:", screen.replace(/\n/g, " | "));
    assert.match(screen, /TẠM KHÓA/);
    assert.equal(await page.locator("[data-submit]").isDisabled(), true);
    const after = (await flags(page)).timeLeftMs;
    assert.ok(before - after >= 90_000, `3 lần sai trừ ≥ 90s (trừ ${before - after})`);
    await page.screenshot({ path: join(ART, "d-03-terminal-lockout.png") });
    await page.close();
  }

  // 3. Khó: không có nút bỏ qua dù sai 3 lần; 2 cấp gợi ý; gợi ý không reset thứ tự CCTV
  {
    const page = await freshGame(browser, "kho", "page_guard");
    await page.evaluate(() => {
      const g = window.__ORION_GAME__;
      g.save.flags.cctv_complete = false;
      g.openPuzzle("cctv_timeline");
    });
    await page.waitForSelector(".cctv-list");
    const noisy = await page.locator(".cctv-time.is-noise").count();
    assert.equal(noisy, 4);
    await page.locator(".cctv-item").nth(1).locator("[data-up]").click();
    const orderBefore = await page
      .locator(".cctv-item")
      .evaluateAll((els) => els.map((e) => e.dataset.id).join(","));
    for (let i = 0; i < 3; i++) await page.locator("[data-check]").click();
    const hintBtn = page.locator(".puzzle-shell [data-hint]");
    assert.match(await hintBtn.innerText(), /\(2\)/);
    await hintBtn.click();
    await page.waitForTimeout(150);
    const orderAfter = await page
      .locator(".cctv-item")
      .evaluateAll((els) => els.map((e) => e.dataset.id).join(","));
    const hintText = await page.locator(".puzzle-hint-text").innerText();
    console.log("KHO hint:", hintText, "| order kept:", orderBefore === orderAfter);
    assert.equal(orderAfter, orderBefore, "gợi ý không remount câu đố");
    assert.ok(hintText.length > 0, "chữ gợi ý còn hiện");
    await hintBtn.click();
    assert.equal(await hintBtn.isDisabled(), true, "Khó hết gợi ý sau 2 cấp");
    const skipHidden = await page
      .locator(".puzzle-hint-bar .btn", { hasText: "Bỏ qua" })
      .isHidden();
    assert.equal(skipHidden, true, "Khó không cho bỏ qua");
    const penalties = await page.locator(".toast-penalty").count();
    console.log("KHO penalties toasts:", penalties, "| skip hidden:", skipHidden);
    await page.screenshot({ path: join(ART, "d-04-kho-cctv-noskip.png") });
    await page.close();
  }

  // 4. Thường: sai 3 lần thì hiện bỏ qua
  {
    const page = await freshGame(browser, "thuong", "page_guard");
    await page.evaluate(() => {
      const g = window.__ORION_GAME__;
      g.save.flags.cctv_complete = false;
      g.openPuzzle("cctv_timeline");
    });
    await page.waitForSelector(".cctv-list");
    for (let i = 0; i < 3; i++) await page.locator("[data-check]").click();
    const skipVisible = await page
      .locator(".puzzle-hint-bar .btn", { hasText: "Bỏ qua" })
      .isVisible();
    console.log("THUONG skip visible after 3 fails:", skipVisible);
    assert.equal(skipVisible, true);
    await page.close();
  }

  // 5. Sổ tay ghi nhật ký sau khi đọc tờ ghi chú tủ rack
  {
    const page = await freshGame(browser, "thuong", "page_hacker");
    await page.locator('[data-hotspot-id="hs_rack_note"]').click({ force: true });
    await page.waitForTimeout(200);
    await page.screenshot({ path: join(ART, "d-05-rack-note.png") });
    await page.evaluate(() => {
      const g = window.__ORION_GAME__;
      g.activeDialogueId = null;
      g.notify();
    });
    await page.locator('[data-hud="note"]').click();
    const journal = await page.locator(".note-journal").innerText();
    console.log("JOURNAL:", journal.replace(/\n/g, " | ").slice(0, 160));
    assert.match(journal, /Ghi chú tủ rack/);
    await page.screenshot({ path: join(ART, "d-06-notebook-journal.png") });
    await page.close();
  }

  await browser.close();
  console.log("OK Phase D playthrough");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
