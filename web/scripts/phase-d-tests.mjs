/**
 * Kiểm thử Giai đoạn D — độ khó, đồng hồ tuần tra, nội dung câu đố.
 * Bundle module TS thật bằng esbuild rồi chạy trong Node.
 * Chạy: node scripts/phase-d-tests.mjs
 */
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { build } from "esbuild";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, "..");
const src = join(root, "src");

const entry = `
export * from "@/engine/clock";
export * from "@/engine/difficulty";
export * from "@/engine/journal";
export { computeStars } from "@/engine/scoring";
export { hintsRemaining, useNextHint } from "@/engine/hint";
export { newSave } from "@/engine/save";
export { CONTENT, shuffleNotIdentity } from "@/puzzles/content";
export { checkTerminal, normalizePin } from "@/puzzles/terminal";
export { cablesSolved, rulesVisible } from "@/puzzles/cables";
export { hiddenFrameIds, cctvJournalText } from "@/puzzles/cctv";
`;

const outDir = mkdtempSync(join(tmpdir(), "orion-d-"));
const outfile = join(outDir, "bundle.mjs");
await build({
  stdin: { contents: entry, resolveDir: root, loader: "ts" },
  bundle: true,
  format: "esm",
  platform: "node",
  outfile,
  alias: { "@": src },
  logLevel: "silent",
});
const M = await import(pathToFileURL(outfile).href);

let passed = 0;
function ok(name) {
  passed += 1;
  console.log(`  ✓ ${name}`);
}

function saveWith(difficulty, extra = {}) {
  const s = M.newSave({ stage: "office", pageId: "page_office" });
  s.settings.difficulty = difficulty;
  s.flags.difficulty = difficulty;
  Object.assign(s.flags, extra);
  return s;
}

console.log("Phase D tests\n");

// 1. Bảng độ khó
{
  const diff = JSON.parse(readFileSync(join(src, "data/difficulty.json"), "utf8"));
  assert.deepEqual(Object.keys(diff.levels).sort(), ["de", "kho", "thuong"]);
  assert.equal(diff.default, "thuong");
  const de = diff.levels.de;
  const th = diff.levels.thuong;
  const kh = diff.levels.kho;
  assert.equal(de.timeLimitMs, 0);
  assert.ok(kh.timeLimitMs > 0 && kh.timeLimitMs < th.timeLimitMs, "Khó ít giờ hơn Thường");
  assert.ok(kh.wrongPenaltyMs > th.wrongPenaltyMs);
  assert.ok(kh.hintTiers < th.hintTiers);
  assert.equal(kh.allowSkip, false);
  assert.ok(kh.cctvHiddenTimes > th.cctvHiddenTimes);
  ok("difficulty.json: Dễ < Thường < Khó");
}

// 2. Đồng hồ: start / tick / cảnh báo / hết giờ
{
  const s = saveWith("thuong");
  M.startClock(s);
  assert.equal(s.flags.timeLeftMs, 25 * 60_000);
  assert.ok(M.clockRunning(s));
  let r = M.tickClock(s, 20 * 60_000 - 1);
  assert.equal(r.crossedWarnMs, null);
  r = M.tickClock(s, 2);
  assert.equal(r.crossedWarnMs, 5 * 60_000, "vượt mốc 5 phút");
  r = M.tickClock(s, 1000);
  assert.equal(r.crossedWarnMs, null, "cảnh báo chỉ một lần");
  r = M.tickClock(s, 10 * 60_000);
  assert.equal(r.expired, true);
  assert.equal(M.timeLeftMs(s), 0);
  assert.equal(M.clockRunning(s), false);

  const easy = saveWith("de");
  M.startClock(easy);
  assert.equal(M.isTimed(easy), false);
  assert.equal(M.clockRunning(easy), false);
  assert.equal(M.penalize(easy, "wrong"), 0);

  const intro = saveWith("kho");
  M.startClock(intro);
  intro.stage = "intro";
  assert.equal(M.clockRunning(intro), false, "intro không tính giờ");
  assert.equal(M.formatClock(61_000), "01:01");
  assert.equal(M.formatPenalty(30_000), "30s");
  assert.equal(M.formatPenalty(120_000), "2 phút");
  assert.equal(M.formatPenalty(90_000), "1:30");
  assert.equal(M.patrolClock(saveWith("thuong")), "23:12");
  assert.equal(M.patrolClock(saveWith("kho")), "23:02");
  ok("clock: đếm ngược, cảnh báo 5′/1′, hết giờ, Dễ không giới hạn");
}

// 3. Phạt giờ: sai / gợi ý, không tự kết thúc ván
{
  const s = saveWith("kho");
  M.startClock(s);
  assert.equal(M.penalize(s, "wrong"), 60_000);
  assert.equal(M.penalize(s, "hint"), 120_000);
  assert.equal(M.timeLeftMs(s), 15 * 60_000 - 180_000);
  s.flags.timeLeftMs = 30_000;
  M.penalize(s, "hint");
  assert.equal(M.timeLeftMs(s), 1000, "phạt chừa 1s");
  ok("penalize: Khó −60s sai, −120s gợi ý, không về 0");
}

// 4. Gợi ý theo độ khó + trừ giờ
{
  const s = saveWith("kho");
  M.startClock(s);
  assert.equal(M.hintsRemaining(s, "cctv_timeline"), 2);
  assert.ok(M.useNextHint(s, "cctv_timeline"));
  assert.ok(M.useNextHint(s, "cctv_timeline"));
  assert.equal(M.useNextHint(s, "cctv_timeline"), null, "Khó chỉ 2 cấp");
  assert.equal(M.timeLeftMs(s), 15 * 60_000 - 240_000);
  const e = saveWith("de");
  assert.equal(M.hintsRemaining(e, "cctv_timeline"), 3);
  ok("hints: Khó 2 cấp, Dễ 3 cấp, mỗi gợi ý trừ giờ");
}

// 5. Danh bạ: mép xé nối thành chữ đúng, có mảnh nhiễu
{
  const d = M.CONTENT.directory;
  assert.deepEqual(d.pieces.map((p) => p.id), ["scrap_a", "scrap_b", "scrap_c"]);
  const joined = d.pieces.map((p) => p.lines.join("\n")).join("");
  assert.match(joined, /100 — Cửa chính/);
  assert.match(joined, /101 — Bảo vệ/);
  assert.match(joined, /103 — M\./);
  assert.ok(!d.pieces.some((p) => p.id === d.decoy.id));
  const items = readFileSync(join(src, "data/items.ts"), "utf8");
  assert.ok(!/Mảnh danh bạ [ABC]/.test(items), "tên vật phẩm không lộ thứ tự");
  ok("directory: ghép đúng ra 100 Cửa chính / 101 Bảo vệ, mảnh nhiễu riêng");
}

// 6. CCTV: thứ tự giờ tăng, khung neo không bị ẩn, nhật ký có mã ca
{
  const c = M.CONTENT.cctv;
  const times = c.frames.map((f) => f.time);
  assert.deepEqual([...times].sort(), times, "frames theo giờ tăng dần");
  assert.equal(new Set(times).size, times.length);
  const frameIds = new Set(c.frames.map((f) => f.id));
  assert.ok(c.hideOrder.every((id) => frameIds.has(id)));
  assert.ok(!c.hideOrder.includes(c.logFrame), "khung chứa mã ca không bao giờ bị ẩn");
  assert.ok(!c.hideOrder.includes(c.frames[0].id), "khung đầu luôn có giờ");
  const diff = JSON.parse(readFileSync(join(src, "data/difficulty.json"), "utf8"));
  for (const lvl of Object.values(diff.levels)) {
    assert.ok(lvl.cctvHiddenTimes <= c.hideOrder.length);
  }
  assert.equal(M.hiddenFrameIds(4).size, 4);
  assert.equal(M.hiddenFrameIds(0).size, 0);
  const log = c.frames.find((f) => f.id === c.logFrame);
  assert.equal(log.time.replace(":", ""), M.CONTENT.terminal.pin, "PIN = giờ khung log");
  assert.ok(M.cctvJournalText().includes(log.time));
  ok("cctv: 6 khung, ẩn giờ theo độ khó, PIN terminal = giờ rời phòng bảo vệ");
}

// 7. Terminal: tên + mã ca
{
  assert.equal(M.checkTerminal("Khải", "22:44", true), "ok");
  assert.equal(M.checkTerminal("KHAI", "2244", true), "ok");
  assert.equal(M.checkTerminal("khai", "2241", true), "bad_pin");
  assert.equal(M.checkTerminal("Minh", "2244", true), "bad_name");
  assert.equal(M.checkTerminal("khai", "", false), "ok", "Dễ không cần PIN");
  assert.equal(M.normalizePin("22 : 44"), "2244");
  ok("terminal: Khải + 22:44, phân biệt sai tên / sai mã");
}

// 8. Nối dây: song ánh + luật suy ra đúng đáp án
{
  const cab = M.CONTENT.cables;
  const targets = Object.values(cab.answer);
  assert.equal(new Set(targets).size, cab.left.length, "mỗi cổng một dây");
  assert.ok(targets.every((p) => cab.ports.includes(p)));
  const sides = { "▲": 3, "■": 4, "●": 0 };
  const derived = {};
  for (const c of cab.left) {
    if (c.symbol === "●") derived[c.id] = cab.ports[0];
    else if (c.symbol === "▲") derived[c.id] = cab.ports[sides["▲"] - 1];
    else if (c.symbol === "■") derived[c.id] = cab.ports.filter((_, i) => (i + 1) % 2 === 0).at(-1);
  }
  const used = new Set(Object.values(derived));
  const diamond = cab.left.find((c) => c.symbol === "◆");
  derived[diamond.id] = cab.ports.find((p) => !used.has(p));
  assert.deepEqual(derived, cab.answer, "luật trên tờ ghi chú cho ra đáp án");
  assert.ok(M.cablesSolved(new Map(Object.entries(cab.answer))));
  const sameColor = new Map(cab.left.map((c, i) => [c.id, cab.ports[i]]));
  assert.equal(M.cablesSolved(sameColor), false, "nối theo thứ tự không thắng");
  assert.equal(M.rulesVisible(saveWith("thuong")), false);
  assert.equal(M.rulesVisible(saveWith("thuong", { got_rack_note: true })), true);
  assert.equal(M.rulesVisible(saveWith("de")), true);
  ok("cables: luật ghi chú ⇒ đáp án duy nhất, cần tìm tờ ghi chú ở Thường/Khó");
}

// 9. Xáo trộn không bao giờ trả về đúng thứ tự
{
  const arr = ["a", "b", "c"];
  for (let i = 0; i < 200; i++) {
    const out = M.shuffleNotIdentity(arr);
    assert.notDeepEqual(out, arr);
    assert.deepEqual([...out].sort(), arr);
  }
  assert.notDeepEqual(M.shuffleNotIdentity(arr, () => 0.999), arr);
  ok("shuffleNotIdentity: luôn khác thứ tự gốc");
}

// 10. Sao: Dễ tối đa 2, Khó có thưởng, thời gian chốt lúc kết thúc
{
  const t0 = 1_000_000;
  const mk = (d) => {
    const s = saveWith(d);
    s.stats.startedAt = t0;
    s.flags.finishedMs = 5 * 60_000;
    return s;
  };
  assert.equal(M.computeStars(mk("de"), t0 + 99 * 60_000), 2);
  assert.equal(M.computeStars(mk("thuong"), t0 + 99 * 60_000), 3, "dùng finishedMs, không đếm thêm");
  const slow = mk("thuong");
  slow.stats.fails = 3;
  const slowKho = mk("kho");
  slowKho.stats.fails = 3;
  assert.ok(M.computeStars(slowKho) >= M.computeStars(slow));
  ok("scoring: Dễ ≤ 2 sao, Khó +0.5, thời gian chốt khi kết thúc");
}

// 11. Dữ liệu cảnh/thoại cho tính năng mới
{
  const scenes = JSON.parse(readFileSync(join(src, "data/scenes.json"), "utf8"));
  const dialogue = JSON.parse(readFileSync(join(src, "data/dialogue.json"), "utf8")).dialogues;
  const hacker = scenes.pages.find((p) => p.id === "page_hacker");
  const hs = hacker.panels.flatMap((p) => p.hotspots);
  const note = hs.find((h) => h.id === "hs_rack_note");
  assert.equal(note.action.type, "inspect");
  assert.ok(dialogue[note.action.dialogueId]);
  for (const id of [
    "timer_start_thuong",
    "timer_start_kho",
    "patrol_warning_5",
    "patrol_warning_1",
    "ending_timeout",
    "rack_note",
  ]) {
    assert.ok(dialogue[id]?.length, `thiếu thoại ${id}`);
  }
  const hints = JSON.parse(readFileSync(join(src, "data/hints.json"), "utf8")).puzzles;
  assert.ok(hints.cable_patch.tiers[0].highlightHotspots.includes("hs_rack_note"));
  ok("scenes/dialogue/hints: hs_rack_note, thoại tuần tra + hết giờ");
}

writeFileSync(join(outDir, "done"), String(passed));
console.log(`\n${passed} nhóm test đạt.`);
