/**
 * Playwright — cơ chế Giai đoạn D: cảnh báo tuần tra, hết giờ, khóa terminal,
 * Khó không cho bỏ qua, gợi ý không reset câu đố đang mở, hồ sơ ẩn, huy hiệu,
 * Escape giữ thoại sau câu đố, Cài đặt dừng giờ, mobile cuộn ngang khớp hotspot.
 * Usage: node scripts/playthrough-d.mjs   (ORION_URL như playthrough-b)
 */
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const ART = process.env.ORION_ARTIFACTS || fileURLToPath(new URL("../artifacts", import.meta.url));
mkdirSync(ART, { recursive: true });
const BASE = process.env.ORION_URL || "http://127.0.0.1:5173/?debug=1&skipA11y=1";

async function freshGame(browser, difficulty, pageId, viewport = { width: 1280, height: 800 }) {
  const page = await browser.newPage({ viewport });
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
    executablePath: process.env.CHROME_PATH || undefined,
    channel: process.env.CHROME_PATH ? undefined : "chrome",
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

  // 6. Hồ sơ ẩn: +30s, toast tím, thoại lore, sổ tay đếm 1/3
  {
    const page = await freshGame(browser, "thuong");
    await page.evaluate(() => {
      window.__ORION_GAME__.save.flags.timeLeftMs = 600_000;
    });
    await page.locator('[data-hotspot-id="hs_secret_plant"]').click({ force: true });
    await page.waitForSelector(".toast-bonus");
    const bonus = await page.locator(".toast-bonus").innerText();
    const f = await flags(page);
    const dlg = await page.evaluate(() => window.__ORION_GAME__.activeDialogueId);
    console.log("SECRET:", bonus, "| left", f.timeLeftMs, "| dialogue", dlg);
    assert.match(bonus, /\+30s/);
    assert.ok(f.timeLeftMs > 620_000 && f.timeLeftMs <= 630_000);
    assert.equal(dlg, "secret_plant");
    await page.screenshot({ path: join(ART, "d-07-secret-bonus.png") });
    await page.evaluate(() => {
      const g = window.__ORION_GAME__;
      g.activeDialogueId = null;
      g.notify();
    });
    assert.equal(await page.locator('[data-hotspot-id="hs_secret_plant"]').count(), 0, "đã tìm thì ẩn");
    await page.locator('[data-hud="note"]').click();
    assert.match(await page.locator("[data-secrets]").innerText(), /1\/3/);
    await page.close();
  }

  // 7. Escape sau khi giải câu đố vẫn phát thoại «xong»; Cài đặt dừng đồng hồ; viền căng thẳng
  {
    const page = await freshGame(browser, "thuong", "page_guard");
    await page.evaluate(() => {
      const g = window.__ORION_GAME__;
      g.save.flags.cctv_complete = false;
      g.save.flags.hintHighlight = "hs_cctv";
      g.openPuzzle("cctv_timeline");
      g.completePuzzle("cctv_timeline");
    });
    await page.keyboard.press("Escape");
    const after = await page.evaluate(() => ({
      overlay: window.__ORION_GAME__.overlay,
      dlg: window.__ORION_GAME__.activeDialogueId,
      hl: window.__ORION_GAME__.save.flags.hintHighlight,
    }));
    console.log("ESC after solve:", JSON.stringify(after));
    assert.equal(after.overlay, null);
    assert.equal(after.dlg, "cctv_done");
    assert.equal(after.hl, undefined, "xóa highlight gợi ý khi giải xong");

    await page.evaluate(() => {
      const g = window.__ORION_GAME__;
      g.activeDialogueId = null;
      g.save.flags.timeLeftMs = 50_000;
      g.notify();
    });
    await page.waitForFunction(() => document.documentElement.dataset.tension === "critical");
    await page.locator('[data-hud="settings"]').click();
    await page.waitForSelector("#settings-modal");
    const t0 = (await flags(page)).timeLeftMs;
    await page.waitForTimeout(2500);
    const t1 = (await flags(page)).timeLeftMs;
    console.log("SETTINGS pause:", t0, "→", t1);
    assert.equal(t1, t0, "đồng hồ dừng khi mở Cài đặt");
    await page.keyboard.press("Escape");
    await page.waitForTimeout(2200);
    assert.ok((await flags(page)).timeLeftMs < t0, "đóng Cài đặt thì chạy tiếp");
    await page.screenshot({ path: join(ART, "d-08-tension-critical.png") });
    await page.close();
  }

  // 8. Kết thắng đủ 3 hồ sơ: danh hiệu, sao, huy hiệu, đoạn kết 103; kỷ lục ở màn title
  {
    const page = await freshGame(browser, "kho", "page_door");
    await page.evaluate(() => {
      const g = window.__ORION_GAME__;
      g.save.flags.timeLeftMs = 800_000;
      for (const id of ["plant", "drawer", "box"]) g.runAction({ type: "secret", secretId: id, dialogueId: `secret_${id}` });
      g.activeDialogueId = null;
      g.goEnding("win");
      g.goEnding("win");
    });
    await page.waitForSelector(".ending-overlay");
    assert.equal(await page.locator("[data-ending-rank]").innerText(), "Bóng ma tầng 7");
    const lines = [];
    for (let i = 0; i < 12; i++) {
      lines.push(await page.locator("[data-line]").innerText());
      if (await page.locator("[data-next]").isHidden()) break;
      await page.locator("[data-next]").click();
    }
    console.log("WIN last lines:", lines.slice(-3).join(" | "));
    assert.ok(lines.some((l) => l.includes("103")), "đoạn kết phụ 103");
    const newBadges = await page.locator(".badge.is-new").allInnerTexts();
    console.log("NEW badges:", newBadges.join(", "));
    assert.ok(newBadges.includes("Kẻ tò mò") && newBadges.includes("Bóng ma tầng 7"));
    await page.screenshot({ path: join(ART, "d-09-win-badges.png") });
    await page.locator("[data-other]").click();
    await page.waitForSelector("[data-title-record]");
    await page.waitForTimeout(300);
    assert.equal(await page.locator(".ending-overlay").count(), 0, "về title thì đóng thẻ kết");
    const record = await page.locator("[data-title-record]").innerText();
    console.log("TITLE record:", record);
    assert.match(record, /Huy hiệu \d+\/10/);
    await page.screenshot({ path: join(ART, "d-10-title-record.png") });
    await page.close();
  }

  // 9. Gọi 113: không có sao
  {
    const page = await freshGame(browser, "thuong");
    await page.evaluate(() => window.__ORION_GAME__.goEnding("police"));
    await page.waitForSelector(".ending-overlay");
    const meta = await page.locator(".ending-meta").first().innerText();
    console.log("POLICE meta:", meta);
    assert.doesNotMatch(meta, /★/);
    assert.equal(await page.evaluate(() => window.__ORION_GAME__.save.bestStars), 0);
    for (let i = 0; i < 8; i++) {
      if (await page.locator("[data-next]").isHidden()) break;
      await page.locator("[data-next]").click();
    }
    await page.locator("[data-hub]").click();
    await page.waitForTimeout(300);
    const hub = await page.evaluate(() => ({
      overlay: window.__ORION_GAME__.overlay,
      page: window.__ORION_GAME__.save.pageId,
    }));
    console.log("HUB after ending:", JSON.stringify(hub));
    assert.equal(await page.locator(".ending-overlay").count(), 0, "về văn phòng thì đóng thẻ kết");
    assert.equal(hub.page, "page_office");
    await page.close();
  }

  // 10. Mobile dọc: art 16:9 cuộn ngang, hotspot nằm đúng % trên ảnh, chạm được
  {
    const page = await freshGame(browser, "thuong", "page_guard", { width: 390, height: 844 });
    await page.evaluate(() => {
      const g = window.__ORION_GAME__;
      g.save.flags.cctv_complete = false;
      g.notify();
    });
    await page.addStyleTag({ content: ".debug-mount{display:none}" });
    await page.waitForFunction(() => {
      const img = document.querySelector(".panel-bg");
      return img?.complete && img.naturalWidth > 0 && !document.querySelector(".page-stage")?.dataset.transition;
    });
    await page.waitForTimeout(300);
    const geo = await page.evaluate(() => {
      const pan = document.querySelector(".page-pan");
      const img = document.querySelector(".panel-bg").getBoundingClientRect();
      const hs = document.querySelector('[data-hotspot-id="hs_cctv"]').getBoundingClientRect();
      return {
        src: document.querySelector(".panel-bg").getAttribute("src"),
        scrollable: pan.scrollWidth > pan.clientWidth,
        centered: pan.scrollLeft > 0,
        relX: ((hs.left - img.left) / img.width) * 100,
        relY: ((hs.top - img.top) / img.height) * 100,
        dialogueOutside: !document.querySelector(".page-pan .dialogue-layer"),
      };
    });
    console.log("MOBILE:", JSON.stringify(geo));
    assert.ok(!geo.src.endsWith("_m.webp"), "dùng art desktop");
    assert.ok(geo.scrollable && geo.centered && geo.dialogueOutside);
    assert.ok(Math.abs(geo.relX - 39) < 1 && Math.abs(geo.relY - 11) < 1, "hotspot khớp tọa độ art");
    await page.screenshot({ path: join(ART, "d-11-mobile-pan.png") });
    const cueAfterRepaint = await page.evaluate(() => {
      window.__ORION_GAME__.notify();
      return !document.querySelector(".page-pan-cue").hidden;
    });
    assert.ok(cueAfterRepaint, "repaint không làm mất gợi ý vuốt");
    await page.locator(".page-pan").evaluate((el) => el.scrollBy({ left: -200 }));
    await page.waitForFunction(() => document.querySelector(".page-pan-cue").hidden);
    const kept = await page.evaluate(() => {
      const before = document.querySelector(".page-pan").scrollLeft;
      window.__ORION_GAME__.notify();
      return [before, document.querySelector(".page-pan").scrollLeft];
    });
    assert.equal(kept[1], kept[0], "repaint giữ vị trí cuộn");
    await page.locator(".page-pan").evaluate((el) => el.scrollBy({ left: 200 }));
    await page.waitForTimeout(100);
    await page.locator('[data-hotspot-id="hs_cctv"]').tap().catch(async () => {
      await page.locator('[data-hotspot-id="hs_cctv"]').click();
    });
    await page.waitForSelector(".cctv-list");
    await page.waitForTimeout(400);
    await page.screenshot({ path: join(ART, "d-12-mobile-cctv.png") });
    await page.close();
  }

  await browser.close();
  console.log("OK Phase D playthrough");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
