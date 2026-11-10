/**
 * Kiểm thử Giai đoạn C (không cần Asterisk sống).
 */
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const repo = join(root, "..");
let n = 0;
const ok = (m) => {
  n += 1;
  console.log(`  ✓ ${m}`);
};

console.log("Phase C tests\n");

const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
assert.ok(String(pkg.dependencies?.["sip.js"] || "").startsWith("0.21"));
ok("sip.js pin 0.21.x");

const accounts = JSON.parse(readFileSync(join(root, "public/accounts.json"), "utf8"));
assert.equal(accounts.accounts.length, 20);
assert.ok(accounts.accounts[0].webrtcUser.endsWith("w"));
ok("accounts.json pool sv01..sv20");

assert.ok(existsSync(join(root, "src/phone/sip-session.ts")));
assert.ok(existsSync(join(root, "src/phone/controller.ts")));
assert.ok(existsSync(join(root, "src/phone/bridge.ts")));
assert.ok(existsSync(join(repo, "services/account-lease/src/index.js")));
ok("module phone + account-lease có mặt");

const compose = readFileSync(join(repo, "docker-compose.yml"), "utf8");
assert.ok(compose.includes("account-lease"));
assert.ok(compose.includes("event-bridge"));
ok("docker-compose có lease + bridge");

const norm = readFileSync(join(repo, "services/event-bridge/src/normalize.js"), "utf8");
assert.ok(norm.includes("DOOR_WRONG"));
assert.ok(norm.includes("CLIP_START"));
assert.ok(norm.includes("FORBIDDEN_KEYS"));
ok("bridge chỉ DOOR_WRONG/END/CLIP (+ SCENE) và chặn code");

const ext = readFileSync(join(repo, "asterisk/conf/extensions.conf"), "utf8");
assert.ok(ext.includes("UserEvent(EscapeEvent"));
assert.ok(ext.includes("Type: END"));
ok("dialplan UserEvent EscapeEvent");

for (const f of ["key.wav", "ring.wav", "pickup.wav", "hangup.wav", "dial.wav"]) {
  assert.ok(existsSync(join(root, "public/assets/audio/sfx", f)), f);
}
ok("SFX local phone");

console.log(`\n${n} nhóm test đạt.`);
