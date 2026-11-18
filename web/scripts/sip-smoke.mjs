/**
 * Smoke SIP thật: lease → WSS register → không offline → gọi ext 0.
 * Prefers Chrome with ignore-certificate-errors for Asterisk self-signed WSS.
 *
 * Usage: ORION_URL=http://127.0.0.1:5173/?debug=1&skipA11y=1 node scripts/sip-smoke.mjs
 */
import { chromium } from "playwright";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const ART = process.env.ORION_ART || "/opt/cursor/artifacts";
mkdirSync(ART, { recursive: true });
const BASE = process.env.ORION_URL || "http://127.0.0.1:5173/?debug=1&skipA11y=1";

const browser = await chromium.launch({
  headless: true,
  executablePath: process.env.CHROME_PATH || "/usr/local/bin/google-chrome",
  args: [
    "--no-sandbox",
    "--disable-gpu",
    "--ignore-certificate-errors",
    "--allow-insecure-localhost",
    "--use-fake-ui-for-media-stream",
    "--use-fake-device-for-media-stream",
  ],
});

const context = await browser.newContext({
  ignoreHTTPSErrors: true,
  permissions: ["microphone"],
  viewport: { width: 1280, height: 800 },
});
const page = await context.newPage();
const logs = [];
page.on("console", (m) => {
  if (m.type() === "error" || m.type() === "warning") logs.push(`[${m.type()}] ${m.text()}`);
});

try {
  await page.goto("https://127.0.0.1:8089/", { waitUntil: "domcontentloaded", timeout: 8000 });
} catch (e) {
  logs.push(`[cert-nav] ${e.message}`);
}

await page.goto(BASE, { waitUntil: "networkidle", timeout: 30000 });
await page.waitForSelector(".page-stage", { timeout: 15000 });
await page.locator('[data-hotspot-id="hs_start"]').click({ force: true });
for (let i = 0; i < 4; i++) {
  await page.keyboard.press("Space");
  await page.waitForTimeout(100);
}

let snap = null;
for (let i = 0; i < 60; i++) {
  snap = await page.evaluate(() => {
    const p = window.__ORION_PHONE__;
    return {
      mode: p?.mode ?? null,
      sipState: p?.sip?.state ?? null,
      playerId: p?.playerId ?? "",
      leaseId: p?.lease?.leaseId ?? null,
      wssUrl: p?.lease?.account?.wssUrl ?? null,
    };
  });
  if (snap.mode === "offline") break;
  // New game auto-dials 0 → may already be talking; both prove SIP path
  if (snap.mode === "sip" && ["ready", "talking", "dialing", "ringing"].includes(snap.sipState)) break;
  if (snap.sipState === "error") break;
  await page.waitForTimeout(400);
}

await page.evaluate(() => window.__ORION_GAME__?.openPhone?.());
await page.waitForTimeout(600);
await page.screenshot({ path: join(ART, "sip-smoke-phone.png") });

let call = null;
if (snap?.mode === "sip") {
  // If auto-reset already talking on 0, hangup then dial 101
  await page.evaluate(async () => {
    const p = window.__ORION_PHONE__;
    if (p?.sip?.state === "talking" || p?.sip?.state === "dialing") {
      await p.hangup?.();
      await new Promise((r) => setTimeout(r, 500));
    }
  });
  call = await page.evaluate(async () => {
    const p = window.__ORION_PHONE__;
    await p.callExt("101");
    await new Promise((r) => setTimeout(r, 4500));
    return {
      mode: p.mode,
      sipState: p.sip?.state,
      lcd: document.querySelector("[data-lcd-status]")?.textContent ?? null,
      msg: document.querySelector("[data-lcd-msg]")?.textContent ?? null,
    };
  });
  await page.screenshot({ path: join(ART, "sip-smoke-call-101.png") });
  await page.evaluate(async () => {
    await window.__ORION_PHONE__?.hangup?.();
  });
}

const ok =
  snap?.mode === "sip" &&
  Boolean(snap?.leaseId) &&
  call?.mode === "sip" &&
  (call?.sipState === "talking" || /Đang nói chuyện/.test(call?.msg || ""));

const out = { ok, snap, call, logs: logs.slice(-30) };
writeFileSync(join(ART, "sip-smoke.json"), JSON.stringify(out, null, 2));
console.log(JSON.stringify(out, null, 2));
await browser.close();
process.exit(ok ? 0 : 1);
