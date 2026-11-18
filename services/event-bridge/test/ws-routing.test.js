import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { WebSocket } from "ws";
import { PlayerBuffer } from "../src/buffer.js";
import { WsHub } from "../src/ws-hub.js";

// Ghi đè config trước khi import hub đã bind config — set env rồi dynamic import
process.env.AMI_SECRET = process.env.AMI_SECRET || "test-ami-secret";
process.env.BRIDGE_TOKEN = "test-bridge-token";
process.env.BRIDGE_ALLOWED_ORIGINS = "";

test("định tuyến theo player — sv01 không nhận sự kiện sv02", async () => {
  const { config } = await import("../src/config.js");
  // config đã load — token từ env lúc import module lần đầu
  assert.equal(config.bridgeToken, "test-bridge-token");

  const buffer = new PlayerBuffer({ size: 20, ttlMs: 60_000 });
  const server = http.createServer();
  const hub = new WsHub(server, buffer);
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const { port } = server.address();

  const ws1 = await openWs(port, "sv01");
  const ws2 = await openWs(port, "sv02");
  const got1 = [];
  const got2 = [];
  ws1.on("message", (d) => {
    const j = JSON.parse(String(d));
    if (j.t) got1.push(j);
  });
  ws2.on("message", (d) => {
    const j = JSON.parse(String(d));
    if (j.t) got2.push(j);
  });

  hub.broadcast({ v: 1, t: "SCENE_ENTER", player: "sv01", ext: "101", ts: Date.now() });
  hub.broadcast({ v: 1, t: "SCENE_ENTER", player: "sv02", ext: "102", ts: Date.now() });
  await delay(100);

  assert.equal(got1.length, 1);
  assert.equal(got1[0].ext, "101");
  assert.equal(got2.length, 1);
  assert.equal(got2[0].ext, "102");

  ws1.close();
  ws2.close();
  await new Promise((r) => server.close(r));
});

test("hello resume SCENE_ENTER từ buffer", async () => {
  const buffer = new PlayerBuffer({ size: 20, ttlMs: 60_000 });
  buffer.push("sv03", { v: 1, t: "SCENE_ENTER", player: "sv03", ext: "100", ts: Date.now() });
  const server = http.createServer();
  new WsHub(server, buffer);
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const { port } = server.address();

  const messages = [];
  const ws = new WebSocket(`ws://127.0.0.1:${port}/ws/events`);
  await new Promise((r, j) => {
    ws.once("open", r);
    ws.once("error", j);
  });
  ws.on("message", (d) => messages.push(JSON.parse(String(d))));
  ws.send(JSON.stringify({ hello: { player: "sv03", token: "test-bridge-token" } }));
  await delay(100);

  const resumed = messages.find((m) => m.ok && m.resumed);
  assert.ok(resumed);
  assert.equal(resumed.resumed.ext, "100");
  const scene = messages.find((m) => m.t === "SCENE_ENTER");
  assert.equal(scene.ext, "100");

  ws.close();
  await new Promise((r) => server.close(r));
});

function openWs(port, player) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(`ws://127.0.0.1:${port}/ws/events`);
    ws.once("open", () => {
      ws.send(JSON.stringify({ hello: { player, token: "test-bridge-token" } }));
      // đợi ack
      ws.once("message", () => resolve(ws));
    });
    ws.once("error", reject);
  });
}

function delay(ms) {
  return new Promise((r) => setTimeout(r, ms));
}
