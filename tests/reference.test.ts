import test from "node:test";
import assert from "node:assert/strict";
import { createMaterials } from "../vendor/pt/materials.js";
import { ShaderChunk } from "three";
test("reference PCSS reads packed WebGL shadow depth", () => {
  const m = createMaterials({ quality: "med" });
  assert.equal(m.pcss, true);
  assert.match(
    ShaderChunk.shadowmap_pars_fragment,
    /unpackRGBAToDepth\( textureLod/,
  );
  m.dispose();
});
