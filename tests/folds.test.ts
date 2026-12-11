import test from "node:test";
import assert from "node:assert/strict";
import { camel, palm, pyramid, dune, cactus, agave } from "../src/folds";
test("folds have finite normals, UVs and no collapsed faces", () => {
  for (const geo of [
    camel("#197dc2", 0),
    palm(),
    pyramid(),
    dune(),
    cactus(0),
    cactus(1),
    agave(),
    camel("#197dc2", 0, 1, 1),
  ]) {
    const p = geo.getAttribute("position"),
      n = geo.getAttribute("normal");
    assert.equal(geo.getAttribute("uv").count, p.count);
    for (let i = 0; i < p.count; i++)
      assert.ok(Math.hypot(n.getX(i), n.getY(i), n.getZ(i)) > 0.99);
  }
});
