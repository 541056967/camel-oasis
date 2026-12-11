import test from "node:test";
import assert from "node:assert/strict";
import {
  fennecGeometry,
  jerboaGeometry,
  birdGeometry,
  lizardGeometry,
  habitats,
  habitatPeriod,
  sampleAnimal,
} from "../src/wildlife";
import { pen } from "../src/entrance";

const palms: [number, number][] = [
  [0.78, 0.66],
  [2.7, -0.64],
  [3.4, 0.02],
  [-7, 3.6],
  [7, -3.7],
  [-5.2, -4.7],
  [7.7, 3.2],
];

const pyramids: [number, number, number][] = [
  [-2.05, 0.1, 1.9],
  [-0.24, -0.72, 1.25],
];

test("wildlife origami geometries have finite normals, UVs, vertex colors and no collapsed faces", () => {
  const fennec = fennecGeometry();
  const jerboa = jerboaGeometry();
  const bird = birdGeometry();
  const lizard = lizardGeometry();
  const geometries = [
    fennec.body,
    fennec.tail,
    jerboa.body,
    jerboa.tail,
    bird.body,
    bird.leftWing,
    bird.rightWing,
    lizard.body,
    lizard.tail,
  ];
  for (const geo of geometries) {
    const p = geo.getAttribute("position");
    const n = geo.getAttribute("normal");
    const uv = geo.getAttribute("uv");
    const c = geo.getAttribute("color");
    assert.ok(p.count >= 3 && p.count % 3 === 0);
    assert.equal(uv.count, p.count);
    assert.equal(c.count, p.count);
    for (let i = 0; i < p.count; i++) {
      assert.ok(Number.isFinite(p.getX(i)) && Number.isFinite(p.getY(i)) && Number.isFinite(p.getZ(i)));
      assert.ok(Number.isFinite(uv.getX(i)) && Number.isFinite(uv.getY(i)));
      assert.ok(Math.hypot(n.getX(i), n.getY(i), n.getZ(i)) > 0.99);
    }
  }
});

test("wildlife stays strictly outside the track, corral, pyramids and palm trunks throughout its cycle", () => {
  assert.equal(habitats.length, 7);
  for (const spec of habitats) {
    const period = habitatPeriod(spec);
    for (let i = 0; i < 240; i++) {
      const pose = sampleAnimal(spec, (period * i) / 240);
      const trackR = Math.hypot(pose.x / 6.35, pose.z / 3.72);
      assert.ok(
        trackR < 0.72 || trackR > 1.24,
        `${spec.id} entered track zone (r=${trackR.toFixed(3)}) at (${pose.x.toFixed(2)}, ${pose.z.toFixed(2)})`,
      );
      const inPen =
        Math.abs(pose.x) < pen.halfWidth + 0.6 &&
        pose.z > pen.front - 0.5 &&
        pose.z < pen.back + 0.6;
      assert.ok(!inPen, `${spec.id} entered opening pen`);
      for (const [px, pz, rad] of pyramids) {
        const d = Math.hypot(pose.x - px, pose.z - pz);
        assert.ok(d > rad, `${spec.id} clipped pyramid at (${px}, ${pz}), dist=${d.toFixed(2)}`);
      }
      for (const [tx, tz] of palms) {
        const d = Math.hypot(pose.x - tx, pose.z - tz);
        assert.ok(d > 0.35, `${spec.id} clipped palm trunk at (${tx}, ${tz}), dist=${d.toFixed(2)}`);
      }
    }
  }
});

test("each wildlife species moves, pauses and exhibits characteristic motion", () => {
  for (const spec of habitats) {
    const period = habitatPeriod(spec);
    const samples = Array.from({ length: 180 }, (_, i) =>
      sampleAnimal(spec, (period * i) / 180),
    );
    const xs = samples.map((s) => s.x);
    const zs = samples.map((s) => s.z);
    const span = Math.hypot(
      Math.max(...xs) - Math.min(...xs),
      Math.max(...zs) - Math.min(...zs),
    );
    assert.ok(span > 0.6, `${spec.id} should roam over a visible area`);

    if (spec.species === "jerboa") {
      assert.ok(Math.max(...samples.map((s) => s.hop)) > 0.18, "jerboa should hop visibly");
    }
    if (spec.species === "bird") {
      assert.ok(Math.max(...samples.map((s) => s.hop)) > 0.4, "bird should glide over oasis");
      assert.ok(Math.max(...samples.map((s) => s.wing)) > 0.7, "bird should flap wings in flight");
      assert.ok(Math.min(...samples.map((s) => s.pitch)) < -0.25, "bird should dip beak to peck");
    }
    if (spec.species === "fennec" || spec.species === "lizard") {
      assert.ok(
        Math.max(...samples.map((s) => Math.abs(s.tail))) > 0.15,
        `${spec.id} should animate its tail`,
      );
    }
  }
});
