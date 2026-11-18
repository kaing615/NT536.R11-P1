#!/usr/bin/env node
/**
 * Bắn chuỗi sự kiện mẫu vào bridge (không cần Asterisk).
 * Usage:
 *   ALLOW_SIM=1 npm run sim -- --player sv01 --script win
 *   npm run sim -- --player sv02 --script locked --url http://127.0.0.1:8788
 */
import { isPoolPlayer } from "../src/normalize.js";

const args = parseArgs(process.argv.slice(2));
const player = args.player || "sv01";
const script = args.script || "win";
const url = (args.url || process.env.BRIDGE_URL || "http://127.0.0.1:8788").replace(/\/$/, "");

if (!isPoolPlayer(player)) {
  console.error("player phải thuộc sv01..sv20");
  process.exit(1);
}

const sequences = {
  win: [
    { Type: "SCENE_ENTER", Player: player, Ext: "0" },
    { Type: "CLIP_START", Player: player, Clip: "intro" },
    { Type: "SCENE_ENTER", Player: player, Ext: "101" },
    { Type: "CLIP_START", Player: player, Clip: "guard_clue1" },
    { Type: "SCENE_ENTER", Player: player, Ext: "102" },
    { Type: "CLIP_START", Player: player, Clip: "archive_clue2" },
    { Type: "SCENE_ENTER", Player: player, Ext: "103", Variant: "open" },
    { Type: "CLIP_START", Player: player, Clip: "friend_clue3" },
    { Type: "SCENE_ENTER", Player: player, Ext: "100" },
    { Type: "CLIP_START", Player: player, Clip: "ending1_escape" },
    { Type: "END", Player: player, Result: "WIN" },
  ],
  alarm: [
    { Type: "SCENE_ENTER", Player: player, Ext: "100" },
    { Type: "DOOR_WRONG", Player: player, TriesLeft: "2" },
    { Type: "DOOR_WRONG", Player: player, TriesLeft: "1" },
    { Type: "DOOR_WRONG", Player: player, TriesLeft: "0" },
    { Type: "CLIP_START", Player: player, Clip: "ending2_alarm" },
    { Type: "END", Player: player, Result: "ALARM" },
  ],
  police: [
    { Type: "SCENE_ENTER", Player: player, Ext: "113" },
    { Type: "CLIP_START", Player: player, Clip: "ending3_police" },
    { Type: "END", Player: player, Result: "POLICE" },
  ],
  locked: [
    { Type: "SCENE_ENTER", Player: player, Ext: "103", Variant: "locked" },
    { Type: "CLIP_START", Player: player, Clip: "friend_refuse" },
  ],
};

const seq = sequences[script];
if (!seq) {
  console.error("script không hợp lệ:", Object.keys(sequences).join("|"));
  process.exit(1);
}

const events = seq.map((e) => ({
  Event: "UserEvent",
  UserEvent: "EscapeEvent",
  ...e,
}));

const res = await fetch(`${url}/sim/inject`, {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({ events }),
});
const body = await res.text();
if (!res.ok) {
  console.error("inject failed", res.status, body);
  console.error("Nhớ chạy bridge với ALLOW_SIM=1");
  process.exit(1);
}
console.log("injected", script, "→", player, body);

function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === "--player") out.player = argv[++i];
    else if (a === "--script") out.script = argv[++i];
    else if (a === "--url") out.url = argv[++i];
  }
  return out;
}
