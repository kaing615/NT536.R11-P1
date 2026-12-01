/**
 * Kiểm thử Giai đoạn D — độ khó, đồng hồ tuần tra, nội dung câu đố, hồ sơ ẩn, huy hiệu.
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
export { investigationStep } from "@/engine/investigation";
export { computeStars, endingStars } from "@/engine/scoring";
export * from "@/engine/secrets";
export { BADGES, awardBadges, rankTitle } from "@/engine/badges";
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
  // Enumerate the 24 possible assignments; relational clues must admit exactly one.
  const solutions = [];
  for (const red of [1, 2, 3, 4]) for (const blue of [1, 2, 3, 4])
    for (const yellow of [1, 2, 3, 4]) for (const green of [1, 2, 3, 4]) {
      if (new Set([red, blue, yellow, green]).size !== 4) continue;
      if (yellow !== 1 || blue % 2 !== 0 || Math.abs(blue - yellow) === 1) continue;
      if (Math.abs(red - green) !== 1 || Math.abs(red - blue) !== 1) continue;
      solutions.push({ red: `p${red}`, blue: `p${blue}`, yellow: `p${yellow}`, green: `p${green}` });
    }
  assert.equal(solutions.length, 1, "câu đố quan hệ phải có đúng một nghiệm");
  const derived = solutions[0];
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

// 12. Hồ sơ ẩn: +30s khi có giờ, không cộng hai lần, ghi nhật ký
{
  const s = saveWith("thuong", { timeLeftMs: 100_000 });
  s.stage = "office";
  assert.equal(M.findSecret(s, "plant"), M.SECRET_BONUS_MS);
  assert.equal(M.timeLeftMs(s), 130_000);
  assert.equal(M.findSecret(s, "plant"), 0, "không cộng lại");
  assert.equal(M.findSecret(s, "nope"), 0);
  assert.equal(M.secretsFound(s), 1);
  assert.ok(M.listJournal(s).some((t) => t.includes("MINH")));
  const de = saveWith("de");
  assert.equal(M.findSecret(de, "box"), 0, "Dễ không có giờ ⇒ không thưởng");
  assert.equal(M.secretsFound(de), 1);
  M.findSecret(s, "drawer");
  M.findSecret(s, "box");
  assert.ok(M.allSecretsFound(s));
  ok("secrets: +30s một lần, ghi nhật ký, đếm 3/3");
}

// 13. Sao chỉ cho kết thắng
{
  const s = saveWith("thuong");
  s.stats.startedAt = 0;
  s.flags.finishedMs = 60_000;
  assert.equal(M.endingStars(s, "police"), 0, "gọi 113 không được 3 sao");
  assert.equal(M.endingStars(s, "alarm"), 0);
  assert.equal(M.endingStars(s, "win"), 3);
  ok("scoring: chỉ kết thoát mới có sao");
}

// 14. Huy hiệu giữ qua ván, chỉ báo «mới» một lần
{
  const s = saveWith("kho", { timeLeftMs: 600_000 });
  s.endingsOpened = ["win"];
  const fresh = M.awardBadges(s, "win").map((b) => b.id);
  for (const id of ["thoat", "tu_luc", "tay_vung", "bong_ma", "thong_tha"]) {
    assert.ok(fresh.includes(id), `thiếu huy hiệu ${id}`);
  }
  assert.ok(!fresh.includes("to_mo") && !fresh.includes("goi_113"));
  assert.deepEqual(M.awardBadges(s, "win"), [], "không trao lại");
  s.endingsOpened = ["win", "police"];
  assert.deepEqual(M.awardBadges(s, "police").map((b) => b.id), ["goi_113"]);
  s.endingsOpened.push("alarm");
  s.flags.timeout = true;
  assert.deepEqual(M.awardBadges(s, "alarm").map((b) => b.id).sort(), ["ba_ket", "bi_tom"]);
  const lazy = saveWith("thuong", { timeLeftMs: 1_000 });
  lazy.stats.hintsUsed = 1;
  assert.deepEqual(
    M.awardBadges(lazy, "win").map((b) => b.id),
    ["thoat", "tay_vung"],
    "dùng gợi ý + sát giờ",
  );
  assert.equal(M.rankTitle(saveWith("kho"), 3), "Bóng ma tầng 7");
  assert.equal(M.rankTitle(saveWith("thuong"), 1), "Thoát trong gang tấc");
  ok("badges: điều kiện, không trùng, danh hiệu theo sao");
}

// 15. Hotspot: trong khung, không chồng nhau, hồ sơ ẩn có thoại
{
  const scenes = JSON.parse(readFileSync(join(src, "data/scenes.json"), "utf8"));
  const dialogue = JSON.parse(readFileSync(join(src, "data/dialogue.json"), "utf8")).dialogues;
  const secretIds = [];
  for (const page of scenes.pages) {
    const rects = [];
    for (const panel of page.panels) {
      for (const hs of panel.hotspots ?? []) {
        if (hs.shape.kind !== "rect") continue;
        const r = hs.shape.rect;
        assert.ok(r.x >= 0 && r.y >= 0 && r.x + r.w <= 100 && r.y + r.h <= 100, `${hs.id} ra ngoài khung`);
        rects.push({ id: hs.id, r, when: hs.when ?? {} });
        if (hs.action.type === "secret") {
          secretIds.push(hs.action.secretId);
          assert.ok(dialogue[hs.action.dialogueId]?.length, `thiếu thoại ${hs.action.dialogueId}`);
          assert.equal(hs.chrome, "secret");
        }
      }
    }
    for (let i = 0; i < rects.length; i++) {
      for (let j = i + 1; j < rects.length; j++) {
        const a = rects[i];
        const b = rects[j];
        const overlap =
          a.r.x < b.r.x + b.r.w && b.r.x < a.r.x + a.r.w && a.r.y < b.r.y + b.r.h && b.r.y < a.r.y + a.r.h;
        // Hai hotspot loại trừ nhau theo cờ (vd. điện thoại khóa/mở) được phép trùng chỗ
        const excl = (x, y) => (x.flagsAll ?? []).some((f) => (y.flagsNone ?? []).includes(f));
        const exclusive = excl(a.when, b.when) || excl(b.when, a.when);
        if (overlap && !exclusive) assert.fail(`${page.id}: ${a.id} chồng ${b.id}`);
      }
    }
  }
  assert.deepEqual(secretIds.sort(), M.SECRETS.map((x) => x.id).sort());
  assert.ok(dialogue.ending_win_secret?.length);
  ok("scenes: hotspot trong khung, không chồng nhau, 3 hồ sơ ẩn đủ thoại");
}

// Objectives must name an available action, follow progress and never reveal the door code.
{
  const s = saveWith("thuong");
  const objective = () => M.investigationStep(s).objective;
  assert.match(objective(), /0\/3.*Quan sát/);
  for (const k of ["got_scrap_a", "got_scrap_b", "got_scrap_c"]) s.flags[k] = true;
  assert.match(objective(), /Ghép danh bạ.*trên bàn/);
  s.flags.directory_complete = true;
  assert.match(objective(), /cửa bên trái/);
  s.pageId = "page_guard";
  assert.match(objective(), /màn hình camera/);
  s.flags.cctv_complete = true;
  assert.match(objective(), /gọi 101/);
  s.flags.heard101 = true;
  assert.match(objective(), /kho lưu trữ/);
  s.pageId = "page_archive";
  assert.match(objective(), /máy tính/);
  s.flags.terminal_complete = true;
  assert.match(objective(), /gọi 102/);
  s.flags.heard102 = true;
  assert.match(objective(), /phòng kỹ thuật/);
  s.pageId = "page_hacker";
  assert.match(objective(), /tờ ghi chú/);
  s.flags.got_rack_note = true;
  assert.match(objective(), /Nối 4 dây/);
  s.flags.cables_complete = true;
  assert.match(objective(), /gọi 103/);
  s.flags.heard103 = true;
  assert.match(objective(), /Sang cửa thoát hiểm/);
  s.pageId = "page_office";
  assert.match(objective(), /bên phải/);
  s.pageId = "page_door";
  assert.match(objective(), /bàn phím.*101, 102, 103/);
  assert.ok(!objective().includes("739"));
  ok("objectives: current room, next object, three calls, notes and final door without answer spoilers");
}

writeFileSync(join(outDir, "done"), String(passed));
console.log(`\n${passed} nhóm test đạt.`);
