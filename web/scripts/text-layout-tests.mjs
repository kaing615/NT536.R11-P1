import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
mkdirSync("artifacts", { recursive: true });
const dialogues = JSON.parse(readFileSync("src/data/dialogue.json", "utf8")).dialogues;
const browser = await chromium.launch({
  headless: true,
  channel: process.env.CHROME_PATH ? undefined : "chrome",
  executablePath: process.env.CHROME_PATH || undefined,
});
const page = await browser.newPage();
const errors = [];
page.on("pageerror", (error) => errors.push(error.message));
page.setDefaultTimeout(8000);
const issues = [];
let states = 0;
async function audit(name) {
  await page.evaluate(
    () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))),
  );
  const found = await page.evaluate(() => {
    const out = [];
    const visible = (el) => {
      if (
        el.closest(
          '[hidden], [inert], .sr-only, .skip-link, .debug-mount, script, style, option, [aria-hidden="true"]',
        )
      )
        return false;
      for (let p = el; p; p = p.parentElement) {
        const s = getComputedStyle(p);
        if (s.visibility === "hidden" || Number(s.opacity) === 0 || s.display === "none")
          return false;
      }
      return el.getClientRects().length > 0;
    };
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const node = walker.currentNode,
        el = node.parentElement,
        text = node.textContent.trim();
      if (!text || !visible(el)) continue;
      const range = document.createRange();
      range.selectNodeContents(node);
      for (const r of range.getClientRects()) {
        let scrollY = false,
          fixed = false,
          reason = "";
        for (let p = el; p; p = p.parentElement) {
          const s = getComputedStyle(p),
            b = p.getBoundingClientRect();
          if (s.position === "fixed") fixed = true;
          if (/auto|scroll/.test(s.overflowY) && p.scrollHeight > p.clientHeight + 2) {
            if (!scrollY && r.top + p.scrollTop < b.top - 2)
              reason = "unreachable scroll start: " + p.className;
            scrollY = true;
          }
          if (
            /hidden|clip/.test(s.overflowY) &&
            !scrollY &&
            (r.top < b.top - 2 || r.bottom > b.bottom + 2)
          )
            reason = "vertical clip: " + p.className;
          if (
            /hidden|clip|auto|scroll/.test(s.overflowX) &&
            !p.classList.contains("page-pan") &&
            (r.left < b.left - 2 || r.right > b.right + 2)
          )
            reason = "horizontal clip: " + p.className;
        }
        if (fixed && !scrollY && (r.top < -2 || r.bottom > innerHeight + 2))
          reason = "outside fixed viewport";
        if (reason) {
          out.push({ text, el: el.className || el.tagName, reason });
          break;
        }
      }
    }
    for (const el of document.querySelectorAll(
      ".modal-card,.a11y-card,.puzzle-shell,.hud-panel,.ending-card,.title-brand,.bubble,.phone-panel",
    )) {
      if (visible(el) && el.scrollWidth > el.clientWidth + 2)
        out.push({
          el: el.className,
          reason: "horizontal overflow",
          width: el.clientWidth,
          content: el.scrollWidth,
        });
    }
    for (const el of document.querySelectorAll("select")) {
      if (!visible(el)) continue;
      const s = getComputedStyle(el),
        ctx = document.createElement("canvas").getContext("2d");
      ctx.font = s.font;
      const text = el.selectedOptions[0]?.textContent || "";
      if (
        ctx.measureText(text).width >
        el.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight) - 20
      )
        out.push({ el: el.className || el.tagName, reason: "selected option truncated", text });
    }
    return out;
  });
  states++;
  if (found.length) {
    issues.push({ name, found });
    await page.screenshot({ path: `artifacts/audit-${name.replaceAll(/[^a-z0-9-]/gi, "-")}.png` });
  }
  if (
    /^(320-568|844-390)-1\.4-(settings|note-selected|directory-solved|dialogue-secret_box-1)$/.test(
      name,
    )
  ) {
    if (name.endsWith("note-selected"))
      await page.locator(".deduction-form").evaluate((el) => el.scrollIntoView({ block: "start" }));
    await page.screenshot({
      path: `artifacts/text-layout-${name.replaceAll(/[^a-z0-9-]/gi, "-")}.png`,
    });
  }
}
async function scene() {
  await page.evaluate(() => {
    const g = window.__ORION_GAME__;
    g.closeOverlay();
    g.debugGoto("page_office");
    g.activeDialogueId = null;
    g.notify();
  });
}
try {
  await page.goto("http://127.0.0.1:5173/", { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => !!window.__ORION_GAME__);
  await page.evaluate(() =>
    Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 10000))]),
  );
  await page.locator("#a11y-enter").click();
  await page.evaluate(() =>
    window.__ORION_GAME__.applySettingsPatch({ reducedMotion: true, difficulty: "de" }),
  );
  for (const [w, h] of [
    [1366, 768],
    [1024, 600],
    [768, 600],
    [390, 844],
    [320, 568],
    [844, 390],
    [640, 400],
  ]) {
    await page.setViewportSize({ width: w, height: h });
    for (const scale of [1, 1.4]) {
      const prefix = `${w}-${h}-${scale}`;
      await page.evaluate((scale) => {
        const g = window.__ORION_GAME__;
        g.closeOverlay();
        g.applySettingsPatch({ fontScale: scale });
        g.save.flags.hasSave = true;
        g.save.bestStars = 3;
        g.save.endingsOpened = ["win", "alarm", "police"];
        g.debugGoto("page_title");
      }, scale);
      await audit(prefix + "-title-record");
      await page.evaluate(() => (document.querySelector("#a11y-warn").hidden = false));
      await audit(prefix + "-gate");
      await page.evaluate(() => (document.querySelector("#a11y-warn").hidden = true));
      await scene();
      // Every dialogue line on the shortest scene frame tests long, scaled captions.
      const longest = Object.entries(dialogues)
        .flatMap(([id, lines]) =>
          lines.map((line, index) => ({ id, index, len: line.text.length })),
        )
        .sort((a, b) => b.len - a.len)
        .slice(0, 5);
      for (const d of longest) {
        await page.evaluate((d) => {
          const g = window.__ORION_GAME__;
          g.activeDialogueId = d.id;
          g.activeLine = d.index;
          g.notify();
        }, d);
        await audit(prefix + "-dialogue-" + d.id + "-" + d.index);
      }
      await scene();
      await page.locator('[data-hud="settings"]').click();
      await audit(prefix + "-settings");
      await page.locator("#settings-modal [data-close]").scrollIntoViewIfNeeded();
      assert.equal(
        await page.locator("#settings-modal [data-close]").evaluate((el) => {
          const r = el.getBoundingClientRect();
          return r.top >= 0 && r.bottom <= innerHeight;
        }),
        true,
        "settings close button is reachable by scrolling",
      );
      await page.locator("#settings-modal [data-close]").evaluate((el) => el.click());
      await page.evaluate(() => {
        const g = window.__ORION_GAME__;
        for (const id of ["scrap_a", "scrap_b", "scrap_c", "cassette"]) g.debugAddItem(id);
        for (const id of ["plant", "drawer", "box"]) g.save.flags["secret_" + id] = true;
        g.save.flags.seen_cable_note = true;
        g.notify();
      });
      for (const panel of ["inv", "note"]) {
        await page.locator(`[data-hud="${panel}"]`).click();
        await audit(prefix + "-" + panel);
        if (panel === "note") {
          await page.locator(".deduction-form fieldset").evaluateAll((els) =>
            els.forEach((el) => {
              const radios = [...el.querySelectorAll("input")];
              radios.sort(
                (a, b) => b.parentElement.textContent.length - a.parentElement.textContent.length,
              );
              radios[0].click();
            }),
          );
          await audit(prefix + "-note-selected");
        }
        await page.locator(`#hud-${panel} [data-panel-close]`).click();
      }
      for (const puzzle of [
        "directory_torn",
        "cctv_timeline",
        "terminal_password",
        "cable_patch",
      ]) {
        await page.evaluate((id) => {
          const g = window.__ORION_GAME__;
          for (const key of [
            "directory_complete",
            "cctv_complete",
            "terminal_complete",
            "cables_complete",
          ])
            g.save.flags[key] = false;
          g.save.flags.difficulty = "kho";
          g.save.flags.got_rack_note = true;
          g.save.flags.timeLeftMs = 999999;
          g.openPuzzle(id);
        }, puzzle);
        await page.waitForSelector(".puzzle-shell");
        await audit(prefix + "-" + puzzle);
        if (puzzle === "directory_torn") {
          for (const [i, id] of ["scrap_a", "scrap_b", "scrap_c"].entries()) {
            await page.locator(`[data-piece="${id}"]`).evaluate((el) => el.click());
            await page
              .locator(".dir-slot")
              .nth(i)
              .evaluate((el) => el.click());
          }
          await audit(prefix + "-directory-solved");
        }
        await page.evaluate(() => window.__ORION_GAME__.closeOverlay());
      }
      for (const overlay of ["phone", "door"]) {
        await page.evaluate((overlay) => {
          const g = window.__ORION_GAME__;
          g.overlay = overlay;
          g.notify();
        }, overlay);
        await audit(prefix + "-" + overlay);
        await page.evaluate(() => window.__ORION_GAME__.closeOverlay());
      }
      for (const ending of ["win", "alarm", "police"]) {
        await page.evaluate((ending) => {
          window.__ORION_GAME__.closeOverlay();
          window.__ORION_GAME__.goEnding(ending);
        }, ending);
        for (let i = 0; i < 8; i++) {
          if (!(await page.locator("[data-next]:visible").count())) break;
          await page.locator("[data-next]").evaluate((el) => el.click());
        }
        await audit(prefix + "-ending-" + ending);
      }
    }
    console.log(`audited ${w}x${h}`);
  }
  writeFileSync("artifacts/full-text-audit.json", JSON.stringify({ states, issues }, null, 2));
  const grouped = {};
  for (const s of issues)
    for (const i of s.found) {
      const key = i.reason + " / " + i.el;
      grouped[key] ??= { count: 0, sample: i.text, state: s.name };
      grouped[key].count++;
    }
  console.log(JSON.stringify({ states, issueStates: issues.length, grouped }, null, 2));
  assert.deepEqual(issues, [], "every checked text must be readable without horizontal scrolling");
  assert.deepEqual(errors, [], "no browser runtime errors");
} finally {
  await browser.close();
}
