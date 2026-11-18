import test from "node:test";
import assert from "node:assert/strict";
import { normalizeEscapeEvent, FORBIDDEN_KEYS } from "../src/normalize.js";

function base(extra = {}) {
  return {
    Event: "UserEvent",
    UserEvent: "EscapeEvent",
    Player: "sv07",
    ...extra,
  };
}

test("SCENE_ENTER + variant", () => {
  const e = normalizeEscapeEvent(base({ Type: "SCENE_ENTER", Ext: "103", Variant: "locked" }));
  assert.equal(e.t, "SCENE_ENTER");
  assert.equal(e.ext, "103");
  assert.equal(e.variant, "locked");
  assert.equal(e.player, "sv07");
  assert.equal(e.v, 1);
});

test("CLIP_START", () => {
  const e = normalizeEscapeEvent(base({ Type: "CLIP_START", Clip: "guard_clue1" }));
  assert.equal(e.clip, "guard_clue1");
});

test("DOOR_WRONG triesLeft", () => {
  const e = normalizeEscapeEvent(base({ Type: "DOOR_WRONG", TriesLeft: "2" }));
  assert.equal(e.triesLeft, 2);
  assert.equal(e.code, undefined);
});

test("END WIN", () => {
  const e = normalizeEscapeEvent(base({ Type: "END", Result: "WIN" }));
  assert.equal(e.result, "WIN");
});

test("loại bỏ sự kiện không EscapeEvent", () => {
  assert.equal(normalizeEscapeEvent({ Event: "FullyBooted" }), null);
  assert.equal(
    normalizeEscapeEvent({ Event: "UserEvent", UserEvent: "Other", Type: "SCENE_ENTER", Player: "sv01", Ext: "0" }),
    null,
  );
});

test("từ chối player ngoài pool", () => {
  assert.equal(
    normalizeEscapeEvent(base({ Player: "admin", Type: "SCENE_ENTER", Ext: "0" })),
    null,
  );
});

test("KHÔNG cho header chứa mã người chơi nhập", () => {
  for (const bad of FORBIDDEN_KEYS) {
    const ami = base({ Type: "DOOR_WRONG", TriesLeft: "1" });
    ami[bad] = "739";
    assert.equal(normalizeEscapeEvent(ami), null, `should reject ${bad}`);
  }
});

test("loại bỏ trường thừa khỏi output", () => {
  const e = normalizeEscapeEvent(
    base({
      Type: "SCENE_ENTER",
      Ext: "101",
      Privilege: "user,all",
      Channel: "Local/sv01-101@test-0000001;2",
      Uniqueid: "1.2",
    }),
  );
  assert.equal(e.ext, "101");
  assert.equal(e.Privilege, undefined);
  assert.equal(e.Channel, undefined);
  assert.equal(e.Uniqueid, undefined);
});
