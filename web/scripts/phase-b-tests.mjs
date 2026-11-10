/**
 * Kiểm thử Giai đoạn B (Node, không browser).
 * Chạy: node scripts/phase-b-tests.mjs
 */
import assert from "node:assert/strict";
import { createHash, webcrypto } from "node:crypto";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, "..");

const DOOR_HASH =
  "40962624bfc236888ff8a68a74b0c30166b7245423520bb28196b67f57d5e332";

function normalizeName(raw) {
  return raw
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/đ/gi, (c) => (c === "Đ" ? "D" : "d"))
    .toLowerCase()
    .trim();
}

async function sha256Hex(text) {
  if (webcrypto?.subtle) {
    const data = new TextEncoder().encode(text);
    const buf = await webcrypto.subtle.digest("SHA-256", data);
    return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
  }
  return createHash("sha256").update(text).digest("hex");
}

async function mockDoorCheck(digits, triesLeftBefore) {
  const hash = await sha256Hex(digits);
  if (hash === DOOR_HASH) return { ok: true, ending: "win" };
  const triesLeft = Math.max(0, triesLeftBefore - 1);
  if (triesLeft <= 0) return { ok: false, triesLeft: 0, ending: "alarm" };
  return { ok: false, triesLeft };
}

function canEnter(flags, stage) {
  const req = {
    office: [],
    guard: ["directory_complete"],
    archive: ["cctv_complete"],
    hacker: ["terminal_complete"],
    door: ["cables_complete"],
  };
  const need = req[stage];
  if (!need) return true;
  return need.every((f) => Boolean(flags[f]));
}

let passed = 0;
function ok(name) {
  passed += 1;
  console.log(`  ✓ ${name}`);
}

console.log("Phase B tests\n");

// --- terminal normalize ---
assert.equal(normalizeName("Khải"), "khai");
assert.equal(normalizeName("KHAI"), "khai");
assert.equal(normalizeName("khai"), "khai");
assert.equal(normalizeName("  Khải "), "khai");
assert.notEqual(normalizeName("Minh"), "khai");
ok("terminal normalizeName chấp nhận KHAI/khai/Khải");

// --- door hash ---
assert.equal(await sha256Hex("739"), DOOR_HASH);
assert.notEqual(await sha256Hex("738"), DOOR_HASH);
const win = await mockDoorCheck("739", 3);
assert.equal(win.ok, true);
assert.equal(win.ending, "win");
const wrong = await mockDoorCheck("111", 3);
assert.equal(wrong.ok, false);
assert.equal(wrong.triesLeft, 2);
const alarm = await mockDoorCheck("000", 1);
assert.equal(alarm.ending, "alarm");
ok("door mock SHA-256 + win/wrong/alarm");

// --- stage lock ---
assert.equal(canEnter({}, "guard"), false);
assert.equal(canEnter({ directory_complete: true }, "guard"), true);
assert.equal(canEnter({ directory_complete: true }, "archive"), false);
assert.equal(canEnter({ cctv_complete: true }, "archive"), true);
assert.equal(canEnter({ terminal_complete: true }, "hacker"), true);
assert.equal(canEnter({}, "door"), false);
assert.equal(canEnter({ cables_complete: true }, "door"), true);
ok("đi sai thứ tự — màn chưa mở bị chặn");

// --- data files ---
const scenes = JSON.parse(readFileSync(join(root, "src/data/scenes.json"), "utf8"));
const dialogue = JSON.parse(readFileSync(join(root, "src/data/dialogue.json"), "utf8"));
const hints = JSON.parse(readFileSync(join(root, "src/data/hints.json"), "utf8"));
const ui = JSON.parse(readFileSync(join(root, "src/data/ui-strings.json"), "utf8"));

const pageIds = scenes.pages.map((p) => p.id);
for (const id of [
  "page_title",
  "page_intro",
  "page_office",
  "page_guard",
  "page_archive",
  "page_hacker",
  "page_door",
  "page_ending_win",
  "page_ending_alarm",
  "page_ending_police",
]) {
  assert.ok(pageIds.includes(id), `missing ${id}`);
}
ok("scenes.json đủ trang màn + 3 kết");

for (const id of ["directory_torn", "cctv_timeline", "terminal_password", "cable_patch"]) {
  assert.ok(hints.puzzles[id], `hints ${id}`);
  assert.equal(hints.puzzles[id].tiers.length, 3);
}
ok("hints.json 4 câu đố × 3 cấp");

for (const id of ["ending_win", "ending_alarm", "ending_police", "intro_sequence", "cctv_done"]) {
  assert.ok(dialogue.dialogues[id]?.length, `dialogue ${id}`);
}
ok("dialogue.json có thoại kết + màn");

assert.ok(ui.phone.listen);
assert.ok(ui.phone.emergency);
assert.ok(ui.ending.replay);
ok("ui-strings.json phone/ending");

// --- playthrough flags simulation (Tiêu đề → KẾT 1) ---
const flags = {};
const steps = [];
flags.got_scrap_a = flags.got_scrap_b = flags.got_scrap_c = true;
flags.scraps_ready = true;
steps.push("pick scraps");
flags.directory_complete = true;
flags.phone_101 = true;
assert.ok(canEnter(flags, "guard"));
steps.push("directory → guard");
flags.cctv_complete = true;
flags.got_cassette = true;
assert.ok(canEnter(flags, "archive"));
steps.push("cctv → archive");
flags.terminal_complete = true;
flags.phone_102 = true;
assert.ok(canEnter(flags, "hacker"));
steps.push("terminal → hacker");
flags.cables_complete = true;
flags.phone_103 = true;
assert.ok(canEnter(flags, "door"));
steps.push("cables → door");
const end = await mockDoorCheck("739", 3);
assert.equal(end.ending, "win");
steps.push("door → KẾT 1");
ok(`playthrough mô phỏng: ${steps.join(" → ")}`);

// --- skip / fail counters shape ---
const saveStats = { hintsUsed: 0, fails: 0, skips: 0 };
saveStats.fails += 1;
saveStats.hintsUsed += 3;
saveStats.skips += 1;
assert.ok(saveStats.skips === 1 && saveStats.hintsUsed === 3);
ok("thống kê fail/hint/skip");

console.log(`\n${passed} nhóm test đạt.`);
