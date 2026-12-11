import test from "node:test";
import assert from "node:assert/strict";
import { foldState, seatPitch } from "../src/saddle";
import { camel } from "../src/folds";
test("carrier opens before contact, rider unfolds after takeoff", () => {
  assert.deepEqual(foldState(0), [0, 0]);
  const [legs, back] = foldState(2.12);
  assert.ok(back > legs);
  assert.deepEqual(foldState(3), [1, 1]);
  assert.deepEqual(foldState(5.1), [0, 0]);
});
test("folds preserve mesh topology and land on the saddle", () => {
  const standing = camel("#abcdef", 1),
    seated = camel("#abcdef", 1, 1, 0);
  assert.equal(
    standing.attributes.position.count,
    seated.attributes.position.count,
  );
  seated.computeBoundingBox();
  assert.ok(Math.abs(seated.boundingBox!.min.y + seatPitch - 0.94) < 0.02);
});
test("blue stays tucked as it clears the green neck", () => {
  assert.equal(foldState(4.14)[0], 1);
  assert.ok(foldState(4.37)[0] < 0.6);
});
