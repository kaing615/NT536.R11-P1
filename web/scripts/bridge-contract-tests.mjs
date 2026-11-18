import assert from "node:assert/strict";
import http from "node:http";
import { once } from "node:events";
import { chromium } from "playwright";
process.env.BRIDGE_TOKEN = "contract-fixture";
process.env.BRIDGE_ALLOWED_ORIGINS = "";
const { WsHub } = await import("../../services/event-bridge/src/ws-hub.js");
const { PlayerBuffer } = await import("../../services/event-bridge/src/buffer.js");
const server = http.createServer();
const hub = new WsHub(server, new PlayerBuffer({ size: 20, ttlMs: 60_000 }));
server.listen(0, "127.0.0.1");
await once(server, "listening");
const browser = await chromium.launch({
  headless: true,
  channel: process.env.CHROME_PATH ? undefined : "chrome",
  executablePath: process.env.CHROME_PATH || undefined,
});
try {
  const page = await browser.newPage();
  await page.goto(process.env.ORION_URL || "http://127.0.0.1:5173/?skipA11y=1");
  await page.evaluate(async (port) => {
    const { EventBridgeClient } = await import("/src/phone/bridge.ts");
    window.contractEvents = [];
    window.contractClient = new EventBridgeClient({
      bridgeWsUrl: `ws://127.0.0.1:${port}/ws/events`,
      bridgeToken: "contract-fixture",
    });
    window.contractClient.on((e) => window.contractEvents.push(e));
    window.contractClient.connect("sv01");
  }, server.address().port);
  // Confirm the actual browser hello, not a handcrafted server-test payload.
  await new Promise((resolve, reject) => {
    const until = Date.now() + 5000;
    const poll = setInterval(() => {
      if (hub.byPlayer.get("sv01")?.size === 1) {
        clearInterval(poll);
        resolve();
      } else if (Date.now() > until) {
        clearInterval(poll);
        reject(new Error("Browser did not authenticate"));
      }
    }, 20);
  });
  hub.broadcast({ v: 1, t: "END", player: "sv02", result: "ALARM", ts: Date.now() });
  hub.broadcast({ v: 1, t: "END", player: "sv01", result: "WIN", ts: Date.now() });
  await page.waitForFunction(() => window.contractEvents.length === 1);
  assert.equal(await page.evaluate(() => window.contractEvents[0].result), "WIN");
  // A pending reconnect must be cancelled when the phone is disposed.
  for (const ws of hub.wss.clients) ws.close();
  await page.waitForTimeout(150);
  await page.evaluate(() => window.contractClient.close());
  await page.waitForTimeout(2700);
  assert.equal(hub.clientCount, 0);
  console.log(
    "✓ Browser hello authenticates; player routing reaches the client; close cancels reconnect.",
  );
} finally {
  await browser.close();
  for (const ws of hub.wss.clients) ws.terminate();
  await new Promise((resolve) => server.close(resolve));
}
