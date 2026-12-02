import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync } from "node:fs";
import { chromium } from "playwright";

const manifest = JSON.parse(readFileSync("src/data/voice-manifest.json", "utf8"));
const transcript = JSON.parse(readFileSync("src/data/phone-dialogue.json", "utf8"));
assert.equal(manifest.engine, "vibi");
assert.equal(manifest.language, "vi");
assert.equal(Object.keys(manifest.clips).length, 14);
assert.equal(new Set(Object.values(manifest.clips).map((c) => c.voice_id)).size, 4);
for (const [id, clip] of Object.entries(manifest.clips)) {
  const bytes = readFileSync(`public/assets/audio/${id}.wav`);
  assert.equal(createHash("sha256").update(bytes).digest("hex"), clip.sha256, id);
  assert.ok(clip.seconds > 0.5 && transcript[id]?.text, id);
}
console.log("✓ 14 real Vibi clips, four voices, matching content hashes and transcripts");

mkdirSync("artifacts/story-voice", { recursive: true });
const browser = await chromium.launch({
  headless: true,
  channel: process.env.CHROME_PATH ? undefined : "chrome",
  executablePath: process.env.CHROME_PATH || undefined,
});
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
const errors = [];
page.on("pageerror", (error) => errors.push(error.message));
page.setDefaultTimeout(10_000);
await page.route("http://127.0.0.1:8790/**", (route) => route.abort());

async function resetCase(solved = false) {
  await page.evaluate((solved) => {
    const g = window.__ORION_GAME__;
    g.applySettingsPatch({ difficulty: "de", reducedMotion: true });
    g.startNewGame();
    while (g.activeDialogueId) g.advanceDialogue();
    for (const id of ["plant", "drawer", "box"]) g.save.flags[`secret_${id}`] = true;
    g.save.flags.dossier_solved = solved;
    g.activeDialogueId = null;
    g.phone.forceOffline("Test voice pack");
    g.notify();
  }, solved);
  await page.waitForFunction(() => window.__ORION_PHONE__.mode === "offline");
}

async function checkTypography() {
  const unexpected = await page.locator("body *").evaluateAll(elements => elements
    .filter(element => element.getClientRects().length && element.textContent.trim())
    .filter(element => {
      const font = getComputedStyle(element).fontFamily;
      if (/^Arial, sans-serif$/i.test(font)) return false;
      if (element.closest(".title-brand-name")) return !font.startsWith("Georgia,");
      if (element.closest("#hud-note h2, #hud-note h3")) return !font.startsWith("Cambria,");
      return true;
    }).map(element => `${element.tagName}.${element.className}: ${getComputedStyle(element).fontFamily}`));
  assert.deepEqual(unexpected, [], "serif belongs only to the title and notebook headings");
  assert.ok(!(await page.locator("body").innerText()).includes("·"), "visible copy must not use bullet separators");
}

try {
  await page.goto("http://127.0.0.1:5173/?skipA11y=1", { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => !!window.__ORION_GAME__);
  await checkTypography();
  assert.match(await page.locator(".title-brand-line").textContent(), /Bạn đến tầng 7.*tìm cách mở cửa/);
  assert.equal(await page.locator('link[href*="fonts.google"]').count(), 0);
  await page.screenshot({ path: "artifacts/story-voice/casefile-title-mobile.png", fullPage: true });
  await resetCase();
  assert.match(await page.locator(".chapter-copy p").textContent(), /Làm tiếp:.*0\/3.*Quan sát/);
  await page.screenshot({ path: "artifacts/story-voice/clear-objective-mobile.png", fullPage: true });
  await page.evaluate(() => {
    const g = window.__ORION_GAME__;
    g.save.settings.volVoice = 0.35;
    g.save.flags.phone_101 = g.save.flags.phone_102 = g.save.flags.phone_103 = true;
    g.openPhone();
  });
  for (const [ext, clip] of [["101", "guard_clue1"], ["102", "archive_clue2"], ["103", "friend_clue3"]]) {
    await page.locator(".phone-speed").filter({ hasText: ext }).click();
    await page.waitForFunction((clip) => {
      const audio = document.querySelector("[data-remote-audio]");
      return audio && audio.readyState >= 2 && !audio.paused && audio.currentSrc.includes(`${clip}.wav?v=`);
    }, clip);
    assert.equal(await page.locator("[data-clip-transcript]").textContent(), `${transcript[clip].speaker}: ${transcript[clip].text}`);
    assert.equal(await page.locator("[data-remote-audio]").evaluate((audio) => audio.volume), 0.35);
  }
  await page.screenshot({ path: "artifacts/story-voice/vibi-phone-mobile.png", fullPage: true });
  await checkTypography();
  const audio = await page.locator("[data-remote-audio]").elementHandle();
  await page.locator(".phone-x").click();
  assert.equal(await audio.evaluate((element) => element.paused), true);
  console.log("✓ actual browser audio playback, current Vibi assets, matching subtitles, volume and stop on close");

  await page.evaluate(() => window.__ORION_GAME__.goEnding("win"));
  assert.equal(await page.locator(".ending-frame").count(), 4, "finding evidence alone must not reveal the solved ending");
  await resetCase();
  await page.locator('[data-hud="note"]').click();
  await page.locator('[name="identity"][value="minh"]').check();
  await page.locator('[name="line"][value="103"]').check();
  await page.locator('[name="incident"][value="lock"]').check();
  await page.locator(".deduction-form button").click();
  assert.match(await page.locator("[data-deduction-result]").textContent(), /Duy ra lệnh/);
  await page.keyboard.press("Escape");
  await page.evaluate(() => window.__ORION_GAME__.goEnding("win"));
  assert.equal(await page.locator(".ending-frame").count(), 7);
  for (let i = 0; i < 6; i++) await page.locator("[data-next]").click();
  assert.match(await page.locator("[data-line]").textContent(), /kỷ luật Minh được rút lại/);
  assert.equal(await page.locator(".ending-frame:last-child").textContent(), "0711: Đã làm rõ");
  console.log("✓ solved conclusion requires deduction, identifies responsibility and resolves Minh's story");

  await resetCase();
  await page.evaluate(() => window.__ORION_GAME__.openPhone());
  await page.locator("[data-113]").click();
  await page.waitForSelector(".ending-overlay");
  assert.equal(await page.locator(".ending-frame").count(), 3);
  assert.match(await page.locator("[data-line]").textContent(), /tổ hỗ trợ đang tiếp cận/);
  await resetCase(true);
  await page.evaluate(() => window.__ORION_GAME__.goEnding("police"));
  assert.equal(await page.locator(".ending-frame").count(), 5);
  for (let i = 0; i < 4; i++) await page.locator("[data-next]").click();
  assert.match(await page.locator("[data-line]").textContent(), /giữ được chứng cứ/);
  await page.screenshot({ path: "artifacts/story-voice/police-evidence-ending-mobile.png", fullPage: true });
  await checkTypography();
  console.log("✓ emergency branch rescues the player and preserves solved evidence without treating help as a crime");
  assert.deepEqual(errors, []);
  console.log("Story and Vibi checks passed; no browser runtime errors.");
} finally {
  await browser.close();
}
