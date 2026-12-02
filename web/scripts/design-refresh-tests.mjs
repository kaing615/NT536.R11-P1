import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const browser = await chromium.launch({ channel: 'chrome', headless: true });
const failures = [];
const errors = [];
async function check(name, run) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  page.on('pageerror', error => errors.push(error.message));
  await page.route('http://127.0.0.1:8790/**', route => route.abort());
  page.setDefaultTimeout(5000);
  try {
    await page.goto('http://127.0.0.1:5173/?skipA11y=1');
    await page.waitForFunction(() => !!window.__ORION_GAME__);
    await page.evaluate(() => {
      const g = window.__ORION_GAME__;
      g.applySettingsPatch({ difficulty: 'de', reducedMotion: true });
      g.startNewGame();
      while (g.activeDialogueId) g.advanceDialogue();
    });
    await run(page);
    console.log(`PASS ${name}`);
  } catch (error) {
    failures.push(`${name}: ${error.message}`);
    console.log(`FAIL ${name}: ${error.message}`);
  } finally { await page.close(); }
}

try {
  await check('returning player can cancel reset, continue, or confirm a new game', async page => {
    await page.locator('[data-hotspot-id="hs_scrap_keyboard"]').click();
    const before = await page.evaluate(() => localStorage.getItem('orion.comic.save.v1'));
    await page.reload();
    await page.locator('[data-hotspot-id="hs_start"]').click();
    assert.equal(await page.locator('#new-game-confirm[open]').count(), 1, 'reset must require confirmation');
    await page.keyboard.press('Escape');
    assert.equal(await page.evaluate(() => localStorage.getItem('orion.comic.save.v1')), before);
    assert.equal(await page.locator('[data-hotspot-id="hs_start"]').evaluate(el => el === document.activeElement), true);
    await page.locator('[data-hotspot-id="hs_continue"]').click();
    assert.match(await page.locator('[data-hud="inv"]').innerText(), /1/);
    await page.locator('[data-hud="settings"]').click();
    await page.locator('[data-reset]').click();
    assert.equal(await page.locator('#new-game-confirm[open]').count(), 1);
    await page.locator('[data-keep-game]').click();
    assert.equal(await page.locator('#settings-modal').count(), 1);
    await page.locator('[data-reset]').click();
    await page.locator('[data-confirm-new]').click();
    assert.equal(await page.evaluate(() => window.__ORION_GAME__.save.inventory.length), 0);
    assert.equal(await page.locator('#settings-modal').count(), 0);
  });

  await check('functional text grows with the 140% setting', async page => {
    const read = () => page.locator('.hud-btn, .chapter-copy p').evaluateAll(els => els.map(el => parseFloat(getComputedStyle(el).fontSize)));
    const before = await read();
    await page.locator('[data-hud="settings"]').click();
    await page.locator('[data-k="fontScale"]').fill('1.4');
    await page.locator('[data-close]').click();
    const after = await read();
    assert.ok(after.every((size, i) => size >= before[i] * 1.39), `${before} -> ${after}`);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
  });

  await check('blocked voice playback reports failure and retry recovers', async page => {
    await page.evaluate(() => {
      const g = window.__ORION_GAME__;
      g.save.flags.phone_101 = true;
      g.phone.forceOffline('Test');
      g.openPhone();
      const audio = document.querySelector('[data-remote-audio]');
      audio.play = () => Promise.reject(new DOMException('Test blocked playback', 'NotAllowedError'));
    });
    await page.locator('.phone-speed').filter({ hasText: '101' }).click();
    await page.waitForTimeout(150);
    assert.match(await page.locator('[data-lcd-msg]').innerText(), /Không phát được/);
    assert.equal(await page.locator('[data-audio-retry]').isVisible(), true);
    assert.equal(await page.locator('.phone-wave').isHidden(), true, 'offline must not draw fake signal');
    await page.locator('[data-remote-audio]').evaluate(audio => { delete audio.play; });
    await page.locator('[data-audio-retry]').click();
    await page.waitForFunction(() => {
      const audio = document.querySelector('[data-remote-audio]');
      return !audio.paused && audio.readyState >= 2 && audio.currentTime > 0.05;
    });
    assert.match(await page.locator('[data-lcd-msg]').innerText(), /Đang nghe/);
    await page.locator('[data-remote-audio]').evaluate(audio => { audio.currentTime = audio.duration - 0.1; });
    await page.waitForFunction(() => document.querySelector('[data-remote-audio]').ended);
    assert.match(await page.locator('[data-lcd-msg]').innerText(), /Đã nghe xong/);
    await page.locator('[data-hangup]').click();
    assert.match(await page.locator('[data-lcd-msg]').innerText(), /Đã cúp/);
  });

  assert.deepEqual(errors, [], 'no browser runtime errors');
  assert.deepEqual(failures, []);
} finally { await browser.close(); }
