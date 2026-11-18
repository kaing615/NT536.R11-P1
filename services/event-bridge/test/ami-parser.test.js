import test from "node:test";
import assert from "node:assert/strict";
import { AmiParser, parseBlock, formatAction } from "../src/ami-parser.js";

test("parseBlock tách Key: Value", () => {
  const o = parseBlock("Event: UserEvent\nUserEvent: EscapeEvent\nPlayer: sv01\nType: SCENE_ENTER\nExt: 101");
  assert.equal(o.Event, "UserEvent");
  assert.equal(o.Player, "sv01");
  assert.equal(o.Ext, "101");
});

test("AmiParser ghép khối cắt giữa chừng", () => {
  const p = new AmiParser();
  const part1 = "Event: UserEvent\r\nUserEvent: EscapeEvent\r\nPlayer: sv0";
  const part2 = "1\r\nType: CLIP_START\r\nClip: guard_clue1\r\n\r\n";
  assert.deepEqual(p.push(part1), []);
  const frames = p.push(part2);
  assert.equal(frames.length, 1);
  assert.equal(frames[0].Player, "sv01");
  assert.equal(frames[0].Clip, "guard_clue1");
});

test("AmiParser nhiều khối liên tiếp", () => {
  const p = new AmiParser();
  const raw =
    "Event: UserEvent\nUserEvent: EscapeEvent\nPlayer: sv01\nType: SCENE_ENTER\nExt: 0\n\n" +
    "Event: UserEvent\nUserEvent: EscapeEvent\nPlayer: sv01\nType: CLIP_START\nClip: intro\n\n";
  const frames = p.push(raw);
  assert.equal(frames.length, 2);
  assert.equal(frames[0].Type, "SCENE_ENTER");
  assert.equal(frames[1].Clip, "intro");
});

test("formatAction kết thúc bằng dòng trống CRLF", () => {
  const s = formatAction({ Action: "Login", Username: "bridge" });
  assert.ok(s.endsWith("\r\n\r\n"));
  assert.match(s, /Action: Login\r\n/);
});
