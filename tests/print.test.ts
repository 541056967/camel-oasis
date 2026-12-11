import test from "node:test";
import assert from "node:assert/strict";
import { clusters } from "../src/print";
test("printed foliage leaves track clear", () => {
  for (const [x, z, w] of clusters)
    assert.ok(Math.abs(Math.hypot(x / 6.35, z / 3.72) - 1) > 0.21 + w / 14);
});
