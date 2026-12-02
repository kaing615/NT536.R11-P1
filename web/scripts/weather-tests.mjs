import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright';

const out = '../outputs/rain-20261202';
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const errors = [], checks = [];
try {
  for (const [width, height] of [[1440, 900], [390, 844]]) {
    const page = await browser.newPage({ viewport: { width, height }, reducedMotion: 'no-preference' });
    page.on('pageerror', error => errors.push(error.message));
    await page.route('http://127.0.0.1:8790/**', route => route.abort());
    await page.goto('http://127.0.0.1:5173/');
    await page.waitForFunction(() => !!window.__ORION_GAME__);
    assert.equal(await page.locator('.panel-rain').count(), 1);
    assert.match(await page.locator('.panel-rain').evaluate(el => el.style.maskImage), width < 720 ? /title_rain_mask_m/ : /office_rain_mask/);
    await page.screenshot({ path: `${out}/title-${width}.png`, fullPage: true });
    await page.locator('[data-hotspot-id="hs_start"]').click();
    assert.equal(await page.locator('[data-panel-id="p1"] .panel-rain').count(), 1);
    while (await page.locator('.dialogue-next').count()) await page.locator('.dialogue-next').click();
    const rain = page.locator('.panel-rain');
    assert.equal(await rain.count(), 1);
    assert.equal(await rain.getAttribute('aria-hidden'), 'true');
    assert.equal(await rain.evaluate(el => getComputedStyle(el).pointerEvents), 'none');
    await page.waitForFunction(async () => {
      const el = document.querySelector('.panel-rain');
      const src = el.style.maskImage.slice(5, -2);
      const img = new Image(); img.src = src;
      await img.decode(); return img.naturalWidth > 0;
    });
    const transform = () => page.locator('.rain-near').evaluate(el => getComputedStyle(el).transform);
    const before = await transform();
    await page.waitForTimeout(180);
    assert.notEqual(await transform(), before, 'rain should fall when motion is enabled');
    await page.screenshot({ path: `${out}/office-${width}.png`, fullPage: true });
    await page.evaluate(() => window.__ORION_GAME__.applySettingsPatch({ reducedMotion: true }));
    assert.equal(await page.locator('.rain-near').evaluate(el => getComputedStyle(el).animationName), 'none');
    await page.screenshot({ path: `${out}/still-${width}.png`, fullPage: true });
    await page.locator('[data-hotspot-id="hs_window"]').click();
    assert.equal(await page.locator('.bubble-text').count(), 1, 'rain must not block inspecting the window');
    while (await page.locator('.dialogue-next').count()) await page.locator('.dialogue-next').click();
    await page.evaluate(() => window.__ORION_GAME__.applySettingsPatch({ reducedMotion: false }));
    await page.emulateMedia({ reducedMotion: 'reduce' });
    assert.equal(await page.locator('.rain-near').evaluate(el => getComputedStyle(el).animationName), 'none');
    await page.evaluate(() => {
      const g = window.__ORION_GAME__; g.save.stage = 'guard'; g.save.pageId = 'page_guard'; g.notify();
    });
    assert.equal(await rain.count(), 0, 'windowless rooms must not have rain indoors');
    checks.push({ width, animated: true, appReducedMotion: true, osReducedMotion: true, windowInteractive: true });
    await page.close();
  }
  assert.deepEqual(errors, []);
  writeFileSync(`${out}/verification.json`, JSON.stringify({ checks, errors }, null, 2));
  console.log(JSON.stringify({ checks, errors }, null, 2));
} finally { await browser.close(); }
