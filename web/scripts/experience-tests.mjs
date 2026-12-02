import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { chromium } from "playwright";

const BASE = process.env.ORION_URL || "http://127.0.0.1:5173/";
const ART = process.env.ORION_ARTIFACTS || fileURLToPath(new URL("../artifacts", import.meta.url));
mkdirSync(ART, { recursive: true });
const browser = await chromium.launch({
  headless: true,
  channel: process.env.CHROME_PATH ? undefined : "chrome",
  executablePath: process.env.CHROME_PATH || undefined,
});
const errors = [];
let checks = 0;
const ok = (label) => {
  checks++;
  console.log(`✓ ${label}`);
};
async function fresh(viewport = { width: 1440, height: 900 }, gate = false) {
  const page = await browser.newPage({ viewport });
  page.setDefaultTimeout(10_000);
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(BASE + (gate ? "" : "?skipA11y=1"), { waitUntil: "domcontentloaded" });
  return page;
}
async function intoOffice(page) {
  await page.locator('[data-hotspot-id="hs_start"]').click();
  for (let n = 0; n < 12; n++) {
    if (!(await page.locator(".dialogue-next").count())) break;
    await page.locator(".dialogue-next").click();
  }
  await page.waitForSelector('[data-page-id="page_office"]');
}
try {
  for (const viewport of [
    { width: 1440, height: 900 },
    { width: 390, height: 844 },
    { width: 320, height: 740 },
  ]) {
    const p = await fresh(viewport);
    await p.waitForSelector(".title-start");
    await p.evaluate(() => document.fonts.ready);
    const h = await p.locator(".title-brand-name").boundingBox();
    const start = await p.locator(".title-start").boundingBox();
    assert.ok(h.y + h.height < start.y, "title must not overlap the action");
    assert.ok(start.x >= 0 && start.x + start.width <= viewport.width, "CTA fits");
    assert.equal(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
    await p.screenshot({ path: join(ART, `title-${viewport.width}.png`), fullPage: true });
    await intoOffice(p);
    assert.match(await p.locator(".chapter-copy").innerText(), /0\/3/);
    await p.locator('[data-hud="look"]').click();
    assert.equal(await p.locator('[data-hud="look"]').getAttribute("aria-pressed"), "true");
    await p.screenshot({ path: join(ART, `office-${viewport.width}.png`), fullPage: true });
    await p.locator('[data-hud="note"]').click();
    assert.equal(
      await p.locator(".deduction-form").count(),
      0,
      "deduction remains locked without evidence",
    );
    await p.keyboard.press("Escape");
    assert.equal(await p.locator("#hud-note").isHidden(), true);
    assert.equal(
      await p.locator('[data-hud="note"]').evaluate((el) => el === document.activeElement),
      true,
    );
    ok(
      `title, touch dialogue, objective, observation, notebook and keyboard at ${viewport.width}px`,
    );
    if (viewport.width === 1440) {
      await p.setViewportSize({ width: 390, height: 844 });
      await p.waitForSelector(".page-stage.is-pan");
      await p.setViewportSize({ width: 1440, height: 900 });
      await p.waitForFunction(
        () => !document.querySelector(".page-stage")?.classList.contains("is-pan"),
      );
      ok("breakpoint changes preserve the scene and update hotspot geometry");
    }
    await p.close();
  }

  const p = await fresh();
  let randomPoolFetches = 0;
  p.on("request", (req) => {
    if (req.url().endsWith("/accounts.json")) randomPoolFetches++;
  });
  await p.route("http://127.0.0.1:8790/lease", (route) =>
    route.fulfill({
      status: 503,
      contentType: "application/json",
      headers: { "access-control-allow-origin": "*" },
      body: JSON.stringify({ message: "pool exhausted" }),
    }),
  );
  await intoOffice(p);
  await p.waitForFunction(() => window.__ORION_PHONE__.mode === "offline");
  assert.equal(
    randomPoolFetches,
    0,
    "exhausted lease pool must not fall back to occupied random accounts",
  );
  ok("pool exhaustion falls back to offline audio without stealing another SIP account");
  await p.evaluate(() => {
    const g = window.__ORION_GAME__;
    for (const id of ["plant", "drawer", "box"])
      g.runAction({ type: "secret", secretId: id, dialogueId: `secret_${id}` });
    g.activeDialogueId = null;
    g.notify();
  });
  await p.locator('[data-hud="note"]').click();
  await p.locator('[name="identity"][value="guard"]').check();
  await p.locator('[name="line"][value="103"]').check();
  await p.locator('[name="incident"][value="lock"]').check();
  await p.locator(".deduction-form button").click();
  assert.match(await p.locator("[data-deduction-result]").innerText(), /chưa khớp/);
  assert.equal(
    await p.evaluate(() => Boolean(window.__ORION_GAME__.save.flags.dossier_solved)),
    false,
  );
  await p.reload();
  await p.locator('[data-hotspot-id="hs_continue"]').click();
  await p.locator('[data-hud="note"]').click();
  assert.equal(
    await p.locator('[name="identity"]:checked').inputValue(),
    "guard",
    "partial deductions survive reload",
  );
  await p.locator('[name="identity"][value="minh"]').check();
  await p.locator(".deduction-form button").click();
  assert.equal(await p.evaluate(() => window.__ORION_GAME__.save.flags.dossier_solved), true);
  assert.equal(await p.locator(".deduction-form button").isDisabled(), true);
  await p.screenshot({ path: join(ART, "dossier-solved.png") });
  ok("evidence gating, wrong deduction, saved draft, correct deduction and completion lock");
  await p.keyboard.press("Escape");
  await p.evaluate(() => {
    const g = window.__ORION_GAME__;
    for (const id of ["scrap_a", "scrap_b", "scrap_c"]) g.debugAddItem(id);
    g.openPuzzle("directory_torn");
  });
  await p.waitForSelector(".dir-board");
  await p.keyboard.press("Shift+Tab");
  assert.equal(
    await p.evaluate(() => !!document.activeElement.closest(".modal-overlay-host")),
    true,
  );
  await p.evaluate(() => {
    const transfer = new DataTransfer();
    transfer.setData("text/plain", "external-not-a-piece");
    document
      .querySelector(".dir-slot")
      .dispatchEvent(new DragEvent("drop", { bubbles: true, dataTransfer: transfer }));
  });
  for (const [i, piece] of ["scrap_a", "scrap_b", "scrap_c"].entries()) {
    await p.locator(`[data-piece="${piece}"]`).click();
    await p.locator(".dir-slot").nth(i).click();
  }
  await p.locator(".dir-slot").first().click();
  assert.equal(await p.locator(".dir-slot.filled").count(), 3);
  await p.keyboard.press("Escape");
  assert.equal(await p.evaluate(() => window.__ORION_GAME__.activeDialogueId), "directory_done");
  assert.equal(
    await p.locator(".page-stage").getAttribute("data-transition"),
    null,
    "same scene must not replay entrance",
  );
  ok("modal focus, external drag rejection, solved puzzle lock and stable scene motion");
  await p.evaluate(() => window.__ORION_GAME__.goEnding("win"));
  assert.equal(await p.evaluate(() => window.__ORION_GAME__.save.badges.includes("giai_ma")), true);
  ok("deduction earns the new badge at the ending");
  await p.close();

  const gate = await fresh({ width: 390, height: 844 }, true);
  assert.equal(await gate.locator("#a11y-warn").count(), 0, "no redundant entry dialog");
  await gate.locator("[data-reduce]").check();
  await gate.waitForSelector(".title-start");
  assert.equal(await gate.evaluate(() => window.__ORION_GAME__.save.settings.reducedMotion), true);
  await intoOffice(gate);
  assert.equal(
    await gate.locator(".page-stage").evaluate((el) => getComputedStyle(el).animationName),
    "none",
  );
  await gate.close();
  ok("first-visit reduced-motion choice persists and disables scene movement");
  assert.deepEqual(errors, []);
  console.log(`${checks} experience checks passed; no browser runtime errors.`);
} finally {
  await browser.close();
}
