import test from "node:test";
import assert from "node:assert/strict";
import { stride } from "../src/walk";
import { camel } from "../src/folds";
test("feet alternate support, reverse with travel and tuck when seated", () => {
  for (let i = 0; i <= 100; i++) {
    const [a, b, c, d] = stride(i / 100, 1, 1);
    assert.ok(b * d === 0 && b >= 0 && d >= 0);
    assert.ok(Math.abs(a + c) < 1e-6);
    assert.deepEqual(stride(i / 100, 1, 0), [0, 0, 0, 0]);
  }
  assert.ok(stride(0.25, 1, 1)[1] > 0);
  assert.ok(stride(0.75, 1, 1)[3] > 0);
  assert.equal(stride(0.25, -1, 1)[0], -stride(0.25, 1, 1)[0]);
});
test("foot folds move the ankle without changing the saddle", () => {
  const a = camel("#ee4422", 0),
    b = camel("#ee4422", 0, 0, 0, [1, 1, 0, 0]);
  const p = a.attributes.position,
    q = b.attributes.position;
  let lifted = 0;
  for (let i = 0; i < p.count; i++) {
    if (p.getY(i) > 0.5) assert.equal(p.getY(i), q.getY(i));
    if (p.getY(i) === 0 && q.getY(i) > 0.1) lifted++;
  }
  assert.ok(lifted > 0);
});
import { walk, distanceAt } from "../src/walk";
test("reverse step reverses reach, and arc distance is continuous through finish", () => {
  const forward = walk(3, 3.3, 4),
    reverse = walk(3, 3.3, 4, 2);
  assert.equal(forward[0], -reverse[0]);
  assert.ok(distanceAt(16.01) > distanceAt(16));
  assert.ok(distanceAt(-0.01) < 0);
  assert.deepEqual(walk(4, 3, 3), [0, 0, 0, 0]);
});
