import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { createLeaseServer } from "../src/server.js";

async function fixture(t, options = {}) {
  let time = 1000;
  const server = createLeaseServer({ accounts: [{ id: "test", webrtcUser: "testw", password: "fixture-only" }], ttlMs: 100, now: () => time, ...options });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => new Promise(resolve => { server.closeAllConnections(); server.close(resolve); }));
  const base = `http://127.0.0.1:${server.address().port}`;
  return {
    advance: ms => { time += ms; },
    post: (path, data, headers = {}) => fetch(base + path, { method: "POST", headers: { "content-type": "application/json", ...headers }, body: typeof data === "string" ? data : JSON.stringify(data) }),
    health: () => fetch(base + "/healthz").then(r => r.json()),
  };
}

test("exclusive leases, capacity, release and non-cacheable credentials", async t => {
  const f = await fixture(t);
  const r = await f.post("/lease", { clientId: "a" });
  assert.equal(r.headers.get("cache-control"), "no-store");
  const lease = await r.json();
  assert.equal((await f.health()).free, 0);
  assert.equal((await f.post("/lease", { clientId: "b" })).status, 503);
  assert.equal((await f.post("/lease/release", { leaseId: lease.leaseId })).status, 200);
  assert.equal((await f.health()).free, 1);
  assert.equal((await f.post("/lease/release", { leaseId: lease.leaseId })).status, 200);
});

test("expired heartbeat cannot revive or release a reassigned account", async t => {
  const f = await fixture(t);
  const old = await (await f.post("/lease", {})).json();
  f.advance(100);
  assert.equal((await f.post("/lease/heartbeat", { leaseId: old.leaseId })).status, 404);
  const next = await (await f.post("/lease", {})).json();
  await f.post("/lease/release", { leaseId: old.leaseId });
  assert.equal((await f.health()).free, 0);
  assert.equal((await f.post("/lease/heartbeat", { leaseId: next.leaseId })).status, 200);
});

test("heartbeat extends an active lease", async t => {
  const f = await fixture(t);
  const a = await (await f.post("/lease", {})).json();
  f.advance(80);
  await f.post("/lease/heartbeat", { leaseId: a.leaseId });
  f.advance(80);
  assert.equal((await f.health()).free, 0);
  f.advance(20);
  assert.equal((await f.health()).free, 1);
});

test("all mutation endpoints reject invalid and oversized JSON", async t => {
  const f = await fixture(t);
  for (const path of ["/lease", "/lease/heartbeat", "/lease/release"]) {
    for (const bad of ["{", "null", "[]"]) assert.equal((await f.post(path, bad)).status, 400);
    assert.equal((await f.post(path, JSON.stringify({ value: "x".repeat(5000) }))).status, 413);
  }
  assert.equal((await f.post("/lease", { clientId: {} })).status, 400);
  assert.equal((await f.post("/lease/heartbeat", {})).status, 400);
  assert.equal((await f.health()).free, 1);
});

test("token protects every mutation while health stays public", async t => {
  const f = await fixture(t, { token: "fixture-token" });
  for (const path of ["/lease", "/lease/heartbeat", "/lease/release"]) assert.equal((await f.post(path, {})).status, 401);
  assert.equal((await f.post("/lease", {}, { authorization: "Bearer fixture-token" })).status, 200);
  assert.equal((await f.health()).ok, true);
});
