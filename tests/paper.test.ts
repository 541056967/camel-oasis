import test from "node:test";
import assert from "node:assert/strict";
import { paperMaps } from "../src/paper";
test("paper texture is repeatable, opaque and has visible tonal variation", () => {
  const a = paperMaps(64).map.image.data;
  assert.deepEqual(a, paperMaps(64).map.image.data);
  assert.equal(a.length, 64 * 64 * 4);
  const tones = new Set();
  for (let i = 0; i < a.length; i += 4) {
    tones.add(a[i]);
    assert.equal(a[i + 3], 255);
  }
  assert.ok(tones.size > 15);
});
