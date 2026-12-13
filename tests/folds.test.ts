import test from "node:test";
import assert from "node:assert/strict";
import { camel, palm, pyramid, dune, cactus, agave } from "../src/folds";
import { colors } from "../src/rules/index";
import { camelMeshColors, camelOrder, saddleMarks } from "../src/theme";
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

test("saddle marks stay distinct and all seven camels retain their morph topology", () => {
  assert.equal(new Set(colors.map(c => JSON.stringify(saddleMarks[c]))).size, colors.length);
  for (const [id, color] of camelOrder.entries()) {
    const ink = camelMeshColors[color];
    const base = camel(ink, id);
    const poses = [
      camel(ink, id, 1),
      camel(ink, id, 0, 1),
      camel(ink, id, 1, 1),
      ...[0, 1, 2, 3].map(i =>
        camel(ink, id, 0, 0, [0, 1, 2, 3].map(j => Number(i === j))),
      ),
      camel(ink, id, 0, 0, [0, 0, 0, 0], 1, 0),
      camel(ink, id, 0, 0, [0, 0, 0, 0], 0, 1),
      camel(ink, id, 0, 0, [0, 0, 0, 0], 1, 1),
    ];
    for (const pose of poses) {
      const { position, normal } = pose.attributes;
      assert.equal(position.count, base.attributes.position.count, color);
      assert.deepEqual(pose.attributes.color.array, base.attributes.color.array, color);
      assert.ok(position.array.every(Number.isFinite), color);
      for (let i = 0; i < normal.count; i++) {
        assert.ok(Math.hypot(normal.getX(i), normal.getY(i), normal.getZ(i)) > 0.99, color);
      }
    }
  }
});
