import test from "node:test";
import assert from "node:assert/strict";
import { Demo } from "../src/demo";
test("stack and split keep red above blue", () => {
  const d = new Demo();
  for (let i = 0; i < 20; i++) {
    d.start();
    d.tick(1);
    d.start();
    d.paused = true;
    d.tick(10);
    assert.equal(d.t, 1);
    d.paused = false;
    d.tick(2);
    assert.deepEqual(d.pose(), [2, 1, 0]);
    d.tick(4);
    assert.deepEqual(d.pose(), [3, 0, 0]);
    assert.equal(d.running, false);
    d.reset();
    assert.deepEqual(d.pose(), [0, 0, 0]);
  }
});
