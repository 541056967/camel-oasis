import test from "node:test";
import assert from "node:assert/strict";
import { Vector3 } from "three";
import { focusBand, stackFraming } from "../src/optics";
test("overview covers the track and close-up keeps all tiers in focus", () => {
  assert.ok(focusBand(0) > 3.4);
  assert.ok(focusBand(1) >= 1.2 && focusBand(1) < 1.9);
  assert.ok(focusBand(0.5) > focusBand(1));
});

test("high stacks fit below the score slip without pushing the finish under the actions", () => {
  const half = 6.4, pitch = 47 * Math.PI / 180;
  const aim = new Vector3(0, 0.28, 0);
  for (let i = 0; i < 16; i++) {
    const a = i * Math.PI / 8;
    const top = new Vector3(6.35 * Math.sin(a) - 1.08, 4.7, 3.72 * Math.cos(a) - 0.216);
    const frame = stackFraming([top], aim, pitch, half);
    const height = (top.y + 1.5 - aim.y) * Math.cos(pitch) - top.z * Math.sin(pitch);
    assert.ok((height - frame.pan) / frame.half <= (top.x < -2.56 ? 0.541 : 0.871));
    assert.ok((3.75 + frame.pan) / frame.half <= 0.601);
    const depth = (top.y + 1.5 - aim.y) * Math.sin(pitch) + top.z * Math.cos(pitch);
    assert.ok(focusBand(0, frame.depth) >= depth);
  }
  const ordinary = stackFraming([new Vector3(0, 0.05, 3.72)], aim, pitch, half);
  assert.equal(ordinary.half, half);
  assert.equal(ordinary.pan, 0);
});
