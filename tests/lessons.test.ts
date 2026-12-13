import test from "node:test";
import assert from "node:assert/strict";
import { practice } from "../src/lessons";
test("教学中下层带走上层，上层可以单独离开", () => {
  assert.deepEqual(practice(0, 1).track[5], ["red", "blue"]);
  assert.deepEqual(practice(0, 2).track[5], ["blue"]);
  assert.deepEqual(practice(0, 2).track[3], ["red"]);
});
test("灰骰优先让载客的黑骆驼逆行", () => {
  const m = practice(1, 1).lastMove!;
  assert.equal(m.face, "white");
  assert.deepEqual(m.unit, ["black", "red"]);
  assert.equal(m.to, 3);
});
test("观众牌改变落位和叠层，持牌人收钱，重置后不保留结果", () => {
  assert.deepEqual(practice(2, 1).track[6], ["blue", "red"]);
  assert.deepEqual(practice(2, 2).track[4], ["red", "green"]);
  assert.equal(practice(2, 2).players[1].coins, 4);
  assert.equal(practice(2, 0).players[1].coins, 3);
});
