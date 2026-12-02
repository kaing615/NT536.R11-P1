import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync, mkdirSync } from 'node:fs';
import { resolve, extname, sep } from 'node:path';
import { chromium } from 'playwright';

const base = '/NT536.R11-P1/';
const dist = resolve('dist');
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.wav': 'audio/wav', '.json': 'application/json' };
let server;
let target = process.env.PAGES_URL;
if (!target) {
  server = createServer((req, res) => {
    const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    const file = resolve(dist, pathname.slice(base.length) || 'index.html');
    if (!pathname.startsWith(base) || !file.startsWith(dist + sep) || !existsSync(file) || !statSync(file).isFile()) {
      res.writeHead(404); res.end(); return;
    }
    res.writeHead(200, { 'Content-Type': mime[extname(file)] || 'application/octet-stream' });
    res.end(readFileSync(file));
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  target = `http://127.0.0.1:${server.address().port}${base}`;
}
const browser = await chromium.launch({ headless: true, channel: process.env.CI ? undefined : 'chrome' });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errors = [], requests = [], sockets = [];
page.on('pageerror', e => errors.push(e.message));
page.on('request', r => requests.push(r.url()));
page.on('response', r => { if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`); });
page.on('websocket', socket => sockets.push(socket.url()));
async function closeDialogue() {
  while (await page.locator('.dialogue-next').count()) await page.locator('.dialogue-next').click();
}
try {
  // Probe all scene images/masks and all voice files at the actual deployment prefix.
  const scenes = JSON.parse(readFileSync('src/data/scenes.json', 'utf8'));
  const manifest = JSON.parse(readFileSync('src/data/voice-manifest.json', 'utf8'));
  const assets = new Set(scenes.pages.flatMap(p => p.panels.flatMap(panel => Object.values(panel.background))));
  for (const id of Object.keys(manifest.clips)) assets.add(`/assets/audio/${id}.wav`);
  for (const path of assets) {
    const response = await page.request.get(new URL(path.slice(1), target).href);
    assert.equal(response.status(), 200, `asset missing: ${path}`);
    assert.ok(!(response.headers()['content-type'] || '').includes('text/html'), `HTML fallback for ${path}`);
  }
  assert.equal((await page.request.get(new URL('accounts.json', target).href)).status(), 404);
  await page.goto(target, { waitUntil: 'networkidle' });
  assert.equal(await page.evaluate(() => '__ORION_GAME__' in window), false, 'production must not expose debug game');
  await page.locator('[data-difficulty="de"]').click();
  await page.locator('[data-hotspot-id="hs_start"]').click();
  await closeDialogue();
  await page.waitForSelector('[data-page-id="page_office"]');
  assert.match(await page.locator('.panel-rain').evaluate(el => el.style.maskImage), /\/NT536\.R11-P1\/assets\//);
  for (const id of ['hs_scrap_keyboard', 'hs_scrap_mug', 'hs_scrap_frame']) {
    await page.locator(`[data-hotspot-id="${id}"]`).click(); await closeDialogue();
  }
  await page.locator('[data-hud="inv"]').click();
  await page.waitForFunction(() => [...document.querySelectorAll('.inv-item img')].every(img => img.complete && img.naturalWidth > 0));
  await page.locator('#hud-inv [data-panel-close]').click();
  await page.locator('[data-hotspot-id="hs_assemble"]').click();
  for (const [index, piece] of ['scrap_a', 'scrap_b', 'scrap_c'].entries()) {
    await page.locator(`[data-piece="${piece}"]`).click();
    await page.locator(`.dir-slot[data-slot="${index}"]`).click();
  }
  await page.locator('.puzzle-shell [data-close]').click();
  await closeDialogue();
  await page.locator('[data-hud="phone"]').click();
  await page.locator('.phone-speed').filter({ hasText: '101' }).click();
  await page.waitForFunction(() => {
    const audio = document.querySelector('[data-remote-audio]');
    return audio && !audio.paused && audio.currentTime > 0.2 && audio.currentSrc.includes('/NT536.R11-P1/assets/audio/');
  });
  assert.match(await page.locator('[data-lcd-msg]').innerText(), /Đang nghe/);
  await page.locator('.phone-x').click();
  await page.reload({ waitUntil: 'networkidle' });
  await page.locator('[data-hotspot-id="hs_continue"]').click();
  assert.match(await page.locator('[data-hud="inv"]').innerText(), /3/);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(200);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
  assert.equal(await page.locator('.panel-bg').evaluate(img => img.complete && img.naturalWidth > 0), true);
  mkdirSync('artifacts/pages', { recursive: true });
  await page.screenshot({ path: 'artifacts/pages/mobile.png', fullPage: true });
  const origin = new URL(target).origin;
  assert.ok(requests.every(url => url.startsWith(origin + base)), `unexpected network request: ${requests.filter(url => !url.startsWith(origin + base))}`);
  assert.deepEqual(sockets, [], 'static build must not connect to SIP/bridge');
  assert.deepEqual(errors, []);
  console.log(`PASS ${assets.size} images/masks/voices; inventory, puzzle, real audio, resume and mobile; no backend calls or browser errors.`);
} finally {
  await browser.close();
  if (server) await new Promise(resolve => server.close(resolve));
}
