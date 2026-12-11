import test from "node:test";
import assert from "node:assert/strict";
import { focusBand } from "../src/optics";
test("overview covers the track and close-up keeps all tiers in focus", () => {
  assert.ok(focusBand(0) > 3.4);
  assert.ok(focusBand(1) >= 1.2 && focusBand(1) < 1.9);
  assert.ok(focusBand(0.5) > focusBand(1));
});
