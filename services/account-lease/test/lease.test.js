import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { setTimeout as sleep } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

test("lease acquire + release", async () => {
  const port = 18790;
  const child = spawn("node", ["src/index.js"], {
    cwd: root,
    env: { ...process.env, LEASE_PORT: String(port), LEASE_TOKEN: "" },
    stdio: ["ignore", "pipe", "pipe"],
  });
  await sleep(400);
  try {
    const a = await fetch(`http://127.0.0.1:${port}/lease`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ clientId: "t1" }),
    }).then((r) => r.json());
    assert.ok(a.leaseId);
    assert.ok(a.account.webrtcUser);
    const h = await fetch(`http://127.0.0.1:${port}/healthz`).then((r) => r.json());
    assert.equal(h.free, 19);
    await fetch(`http://127.0.0.1:${port}/lease/release`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ leaseId: a.leaseId }),
    });
    const h2 = await fetch(`http://127.0.0.1:${port}/healthz`).then((r) => r.json());
    assert.equal(h2.free, 20);
  } finally {
    child.kill("SIGTERM");
  }
});
