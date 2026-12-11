import * as T from "three";
import { Paper, type Point3 } from "./folds";
import { smooth } from "./demo";

export type Species = "fennec" | "jerboa" | "bird" | "lizard";
export type MoveMode = "walk" | "hop" | "glide" | "scurry";

export type Segment = {
  move: number;
  pause: number;
  mode: MoveMode;
};

export type Habitat = {
  id: string;
  species: Species;
  waypoints: [number, number][];
  segments: Segment[];
  scale: number;
  phase: number;
  groundY: number;
};

export type AnimalPose = {
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  roll: number;
  wing: number;
  tail: number;
  hop: number;
};

function shortAngle(from: number, to: number) {
  return Math.atan2(Math.sin(to - from), Math.cos(to - from));
}

function heading(a: [number, number], b: [number, number]) {
  return Math.atan2(-(b[1] - a[1]), b[0] - a[0]);
}

// Shared helper to mirror symmetric left/right paper fans cleanly.
function mirror(points: Point3[], s: number): Point3[] {
  return points.map(([x, y, z]) => [x, y, z * s]);
}

export function fennecGeometry() {
  const body = new Paper();
  const fur = "#d8954e";
  const furDark = "#b87439";
  const cream = "#fff3d6";
  const nose = "#3b241d";

  for (const s of [-1, 1]) {
    // Sleek faceted torso with cream underside fold.
    body.fan(
      [-0.02, 0.21, 0.105 * s],
      mirror(
        [
          [-0.22, 0.22, 0],
          [-0.11, 0.28, 0],
          [0.08, 0.27, 0],
          [0.19, 0.23, 0],
          [0.14, 0.13, 0.04],
          [-0.16, 0.13, 0.04],
        ],
        s,
      ),
      fur,
    );
    // Cream chest & belly fold.
    body.face(
      [0.19, 0.23, 0],
      [0.14, 0.13, 0.04 * s],
      [0.02, 0.115, 0],
      cream,
    );
    body.face(
      [0.14, 0.13, 0.04 * s],
      [-0.16, 0.13, 0.04 * s],
      [0.02, 0.115, 0],
      cream,
      0.94,
    );
    // Four slender origami legs.
    for (const lx of [-0.15, 0.11]) {
      body.fan(
        [lx, 0.09, 0.085 * s],
        mirror(
          [
            [lx - 0.045, 0.16, 0.04],
            [lx + 0.045, 0.155, 0.04],
            [lx + 0.022, 0, 0.065],
            [lx - 0.028, 0, 0.065],
          ],
          s,
        ),
        furDark,
      );
    }
    // Faceted fox head and pointed muzzle.
    body.fan(
      [0.23, 0.31, 0.075 * s],
      mirror(
        [
          [0.14, 0.27, 0],
          [0.21, 0.38, 0],
          [0.37, 0.295, 0],
          [0.31, 0.24, 0],
          [0.18, 0.21, 0.03],
        ],
        s,
      ),
      fur,
    );
    // Cream cheek fold.
    body.face(
      [0.23, 0.31, 0.075 * s],
      [0.31, 0.24, 0],
      [0.18, 0.21, 0.03 * s],
      cream,
    );
    // Tiny dark nose facet.
    body.face(
      [0.37, 0.295, 0],
      [0.39, 0.285, 0],
      [0.34, 0.275, 0.02 * s],
      nose,
    );
    // Iconic oversized triangular fennec ears with cream inner reverse fold.
    const earTip: Point3 = [0.16, 0.62, 0.21 * s];
    const earBaseA: Point3 = [0.16, 0.35, 0.03 * s];
    const earBaseB: Point3 = [0.24, 0.34, 0.055 * s];
    const earMid: Point3 = [0.14, 0.45, 0.13 * s];
    body.face(earBaseA, earMid, earTip, fur, 0.92);
    body.face(earMid, earBaseB, earTip, fur, 1.06);
    body.face(
      [0.19, 0.365, 0.048 * s],
      [0.235, 0.35, 0.062 * s],
      [0.175, 0.565, 0.185 * s],
      cream,
    );
  }

  // Separate fluffy origami brush tail pivoted at the rump.
  const tail = new Paper();
  const tailTip = "#7b4628";
  for (const s of [-1, 1]) {
    tail.fan(
      [-0.14, 0.06, 0.065 * s],
      mirror(
        [
          [0, 0.01, 0],
          [-0.11, 0.11, 0],
          [-0.25, 0.13, 0],
          [-0.22, 0.02, 0],
          [-0.08, -0.02, 0],
        ],
        s,
      ),
      fur,
    );
    tail.face(
      [-0.25, 0.13, 0],
      [-0.35, 0.11, 0],
      [-0.22, 0.02, 0.035 * s],
      tailTip,
    );
    tail.face(
      [-0.25, 0.13, 0],
      [-0.22, 0.02, 0.035 * s],
      [-0.14, 0.06, 0.065 * s],
      cream,
      0.92,
    );
  }

  return { body: body.geometry(), tail: tail.geometry() };
}

export function jerboaGeometry() {
  const body = new Paper();
  const fur = "#c6894b";
  const furShade = "#a56b35";
  const cream = "#fff0cc";
  const nose = "#4b2c1d";

  for (const s of [-1, 1]) {
    // Plump kangaroo-mouse torso pitched slightly upright.
    body.fan(
      [0, 0.21, 0.105 * s],
      mirror(
        [
          [-0.15, 0.14, 0],
          [-0.09, 0.28, 0],
          [0.06, 0.31, 0],
          [0.14, 0.22, 0],
          [0.09, 0.11, 0.03],
          [-0.08, 0.1, 0.03],
        ],
        s,
      ),
      fur,
    );
    // Cream rounded belly.
    body.face(
      [0.14, 0.22, 0],
      [0.09, 0.11, 0.03 * s],
      [-0.06, 0.095, 0],
      cream,
    );
    // Compact head & nose.
    body.fan(
      [0.14, 0.29, 0.072 * s],
      mirror(
        [
          [0.05, 0.3, 0],
          [0.12, 0.365, 0],
          [0.24, 0.295, 0],
          [0.19, 0.23, 0],
          [0.1, 0.23, 0.03],
        ],
        s,
      ),
      fur,
    );
    body.face(
      [0.24, 0.295, 0],
      [0.26, 0.285, 0],
      [0.215, 0.275, 0.018 * s],
      nose,
    );
    // Large folded upright ears.
    body.face(
      [0.07, 0.34, 0.035 * s],
      [0.03, 0.48, 0.105 * s],
      [0.12, 0.35, 0.055 * s],
      fur,
      0.95,
    );
    body.face(
      [0.08, 0.348, 0.042 * s],
      [0.045, 0.455, 0.095 * s],
      [0.115, 0.352, 0.058 * s],
      cream,
    );
    // Long springy bent hind leg + oversized foot.
    body.face(
      [-0.08, 0.16, 0.08 * s],
      [-0.13, 0.07, 0.095 * s],
      [-0.03, 0.09, 0.085 * s],
      furShade,
    );
    body.face(
      [-0.13, 0.07, 0.095 * s],
      [0.06, 0, 0.085 * s],
      [-0.04, 0, 0.085 * s],
      furShade,
      0.9,
    );
    // Tiny tucked forepaw.
    body.face(
      [0.1, 0.19, 0.06 * s],
      [0.17, 0.165, 0.045 * s],
      [0.12, 0.145, 0.055 * s],
      cream,
    );
  }

  // Long slender tail with dark-and-cream origami tuft.
  const tail = new Paper();
  const tuft = "#633d27";
  for (const s of [-1, 1]) {
    tail.face(
      [0, 0.015, 0.014 * s],
      [-0.24, 0.08, 0.012 * s],
      [-0.24, 0.055, 0],
      furShade,
    );
    tail.face(
      [-0.24, 0.08, 0.012 * s],
      [-0.36, 0.13, 0],
      [-0.24, 0.055, 0],
      cream,
    );
    tail.face(
      [-0.36, 0.13, 0],
      [-0.45, 0.115, 0],
      [-0.33, 0.085, 0.032 * s],
      tuft,
    );
    tail.face(
      [-0.36, 0.13, 0],
      [-0.33, 0.085, 0.032 * s],
      [-0.29, 0.11, 0.024 * s],
      cream,
    );
  }

  return { body: body.geometry(), tail: tail.geometry() };
}

export function birdGeometry() {
  const body = new Paper();
  const ivory = "#f5e8cc";
  const slate = "#7f9fa7";
  const beak = "#cf6f35";
  const leg = "#b36f3b";

  for (const s of [-1, 1]) {
    // Graceful crane/plover faceted torso.
    body.fan(
      [0, 0.23, 0.075 * s],
      mirror(
        [
          [-0.2, 0.25, 0],
          [-0.06, 0.3, 0],
          [0.11, 0.27, 0],
          [0.14, 0.19, 0],
          [0.01, 0.15, 0],
          [-0.14, 0.18, 0],
        ],
        s,
      ),
      ivory,
    );
    // Perked tail fan in slate-blue paper.
    body.face(
      [-0.16, 0.24, 0.03 * s],
      [-0.3, 0.33, 0.035 * s],
      [-0.23, 0.21, 0],
      slate,
      0.95,
    );
    // Slender folded neck & head.
    body.fan(
      [0.15, 0.33, 0.038 * s],
      mirror(
        [
          [0.07, 0.26, 0],
          [0.14, 0.43, 0],
          [0.21, 0.42, 0],
          [0.22, 0.36, 0],
          [0.14, 0.21, 0],
        ],
        s,
      ),
      ivory,
    );
    // Warm terracotta-orange origami beak.
    body.face(
      [0.21, 0.415, 0],
      [0.34, 0.38, 0],
      [0.215, 0.368, 0.022 * s],
      beak,
    );
    // Thin wading legs.
    body.face(
      [-0.01, 0.16, 0.036 * s],
      [0.025, 0.16, 0.036 * s],
      [0.01, 0, 0.042 * s],
      leg,
    );
    body.face(
      [0.01, 0, 0.042 * s],
      [0.065, 0.005, 0.045 * s],
      [-0.025, 0.005, 0.045 * s],
      leg,
      0.85,
    );
  }

  // Independent left and right sweeping origami wings pivoted at shoulder.
  function wing(side: 1 | -1) {
    const w = new Paper();
    w.face(
      [0.06, 0, 0],
      [-0.14, 0.03, 0.02 * side],
      [-0.08, 0.09, 0.27 * side],
      slate,
      1.04,
    );
    w.face(
      [0.06, 0, 0],
      [-0.08, 0.09, 0.27 * side],
      [0.03, 0.04, 0.16 * side],
      ivory,
    );
    w.face(
      [-0.08, 0.09, 0.27 * side],
      [-0.14, 0.03, 0.02 * side],
      [-0.24, 0.05, 0.14 * side],
      slate,
      0.84,
    );
    return w.geometry();
  }

  return {
    body: body.geometry(),
    leftWing: wing(1),
    rightWing: wing(-1),
  };
}

export function lizardGeometry() {
  const body = new Paper();
  const olive = "#6e7c44";
  const ridge = "#e4cb80";
  const legColor = "#5a6636";

  for (const s of [-1, 1]) {
    // Low-slung angular gecko torso with sunlit golden dorsal fold.
    body.fan(
      [0, 0.095, 0.065 * s],
      mirror(
        [
          [-0.18, 0.06, 0],
          [-0.05, 0.115, 0],
          [0.1, 0.11, 0],
          [0.18, 0.075, 0],
          [0.11, 0.025, 0.05],
          [-0.12, 0.025, 0.05],
        ],
        s,
      ),
      olive,
    );
    // Pale-gold ridge facets along spine so it stands out cleanly on sand.
    body.face(
      [-0.16, 0.07, 0],
      [-0.05, 0.12, 0],
      [-0.04, 0.098, 0.048 * s],
      ridge,
    );
    body.face(
      [-0.05, 0.12, 0],
      [0.1, 0.115, 0],
      [0.07, 0.095, 0.048 * s],
      ridge,
      0.95,
    );
    // Pointed triangular head.
    body.fan(
      [0.21, 0.085, 0.048 * s],
      mirror(
        [
          [0.15, 0.095, 0],
          [0.23, 0.115, 0],
          [0.33, 0.068, 0],
          [0.23, 0.038, 0],
          [0.15, 0.045, 0.03],
        ],
        s,
      ),
      olive,
    );
    // Four splayed origami legs.
    for (const [lx, dx] of [
      [-0.1, -0.05],
      [0.09, 0.05],
    ]) {
      body.face(
        [lx, 0.065, 0.06 * s],
        [lx + dx * 0.4, 0.06, 0.135 * s],
        [lx + dx, 0.01, 0.165 * s],
        legColor,
      );
      body.face(
        [lx, 0.045, 0.06 * s],
        [lx + dx, 0.01, 0.165 * s],
        [lx - dx * 0.4, 0.01, 0.135 * s],
        legColor,
        0.86,
      );
    }
  }

  // Tapered origami tail pivoted at the hip.
  const tail = new Paper();
  for (const s of [-1, 1]) {
    tail.face(
      [0, 0.04, 0],
      [-0.18, 0.025, 0.018 * s],
      [0, 0.005, 0.042 * s],
      olive,
    );
    tail.face(
      [0, 0.04, 0],
      [-0.18, 0.038, 0],
      [-0.18, 0.025, 0.018 * s],
      ridge,
    );
    tail.face(
      [-0.18, 0.038, 0],
      [-0.36, 0.012, 0],
      [-0.18, 0.015, 0.018 * s],
      olive,
      0.9,
    );
  }

  return { body: body.geometry(), tail: tail.geometry() };
}

// 7 origami desert animals placed strictly in open areas clear of track, fence, pyramids & palms.
export const habitats: Habitat[] = [
  {
    id: "fennec-west",
    species: "fennec",
    waypoints: [
      [-9.05, -0.95],
      [-8.15, -0.1],
      [-8.65, 1.05],
      [-9.35, 0.15],
    ],
    segments: [
      { move: 2.8, pause: 3.4, mode: "walk" },
      { move: 2.6, pause: 4.1, mode: "walk" },
      { move: 2.5, pause: 3.2, mode: "walk" },
      { move: 2.7, pause: 3.8, mode: "walk" },
    ],
    scale: 1.2,
    phase: 0.9,
    groundY: 0.02,
  },
  {
    id: "fennec-east",
    species: "fennec",
    waypoints: [
      [8.25, -0.8],
      [9.2, 0.15],
      [8.65, 1.15],
      [8.15, 0.25],
    ],
    segments: [
      { move: 2.9, pause: 3.7, mode: "walk" },
      { move: 2.6, pause: 3.3, mode: "walk" },
      { move: 2.4, pause: 4.0, mode: "walk" },
      { move: 2.6, pause: 3.1, mode: "walk" },
    ],
    scale: 1.18,
    phase: 5.4,
    groundY: 0.02,
  },
  {
    id: "jerboa-ne",
    species: "jerboa",
    waypoints: [
      [8.25, -2.65],
      [9.05, -1.95],
      [8.05, -1.65],
    ],
    segments: [
      { move: 1.9, pause: 2.8, mode: "hop" },
      { move: 1.7, pause: 3.4, mode: "hop" },
      { move: 1.8, pause: 3.0, mode: "hop" },
    ],
    scale: 1.18,
    phase: 2.1,
    groundY: 0.02,
  },
  {
    id: "jerboa-sw",
    species: "jerboa",
    waypoints: [
      [-9.15, 1.8],
      [-8.35, 2.25],
      [-9.05, 2.85],
    ],
    segments: [
      { move: 1.7, pause: 3.2, mode: "hop" },
      { move: 1.6, pause: 2.9, mode: "hop" },
      { move: 1.9, pause: 3.5, mode: "hop" },
    ],
    scale: 1.16,
    phase: 6.7,
    groundY: 0.02,
  },
  {
    id: "bird-west-oasis",
    species: "bird",
    waypoints: [
      [1.35, 0.56],
      [1.98, 0.45],
      [1.72, -0.52],
      [1.22, -0.22],
    ],
    segments: [
      { move: 2.4, pause: 3.6, mode: "walk" },
      { move: 2.2, pause: 4.0, mode: "glide" },
      { move: 2.1, pause: 3.2, mode: "walk" },
      { move: 2.3, pause: 3.8, mode: "glide" },
    ],
    scale: 1.12,
    phase: 1.5,
    groundY: 0.032,
  },
  {
    id: "bird-east-oasis",
    species: "bird",
    waypoints: [
      [2.72, 0.36],
      [2.32, 0.68],
      [1.95, 0.08],
      [2.58, -0.04],
    ],
    segments: [
      { move: 2.1, pause: 3.8, mode: "walk" },
      { move: 2.0, pause: 3.0, mode: "glide" },
      { move: 2.2, pause: 4.2, mode: "glide" },
      { move: 1.9, pause: 3.4, mode: "walk" },
    ],
    scale: 1.06,
    phase: 8.3,
    groundY: 0.032,
  },
  {
    id: "lizard-north-inner",
    species: "lizard",
    waypoints: [
      [0.45, -1.96],
      [1.15, -2.02],
      [1.62, -1.72],
      [0.92, -1.68],
    ],
    segments: [
      { move: 1.25, pause: 4.8, mode: "scurry" },
      { move: 1.15, pause: 5.2, mode: "scurry" },
      { move: 1.3, pause: 4.4, mode: "scurry" },
      { move: 1.1, pause: 5.5, mode: "scurry" },
    ],
    scale: 1.24,
    phase: 3.6,
    groundY: 0.02,
  },
];

export function habitatPeriod(spec: Habitat) {
  return spec.segments.reduce((sum, s) => sum + s.move + s.pause, 0);
}

export function sampleAnimal(spec: Habitat, elapsed: number): AnimalPose {
  const period = habitatPeriod(spec);
  let t = (((elapsed + spec.phase) % period) + period) % period;
  let idx = 0;
  for (let i = 0; i < spec.segments.length; i++) {
    const span = spec.segments[i].move + spec.segments[i].pause;
    if (t < span || i === spec.segments.length - 1) {
      idx = i;
      break;
    }
    t -= span;
  }

  const n = spec.waypoints.length;
  const from = spec.waypoints[idx];
  const to = spec.waypoints[(idx + 1) % n];
  const next = spec.waypoints[(idx + 2) % n];
  const seg = spec.segments[idx];
  const travelYaw = heading(from, to);
  const nextYaw = heading(to, next);

  let x = to[0];
  let z = to[1];
  let y = spec.groundY;
  let yaw = travelYaw;
  let pitch = 0;
  let roll = 0;
  let wing = 0;
  let tail = 0;
  let hop = 0;

  if (t < seg.move) {
    const p = t / seg.move;
    const dist = Math.hypot(to[0] - from[0], to[1] - from[1]);

    if (seg.mode === "hop") {
      const hops = Math.max(2, Math.round(dist / 0.5));
      const cycle = p * hops;
      const k = Math.min(hops - 1, Math.floor(cycle));
      const h = cycle - k;
      // Short crouch (0..0.16), airy parabolic leap (0.16..0.88), soft landing.
      const air = Math.max(0, Math.min(1, (h - 0.16) / 0.72));
      const stepFrac = (k + smooth(air)) / hops;
      x = from[0] + (to[0] - from[0]) * stepFrac;
      z = from[1] + (to[1] - from[1]) * stepFrac;
      hop = 0.25 * Math.sin(Math.PI * air);
      y = spec.groundY + hop;
      pitch = air > 0 && air < 1 ? 0.28 * Math.cos(Math.PI * air) : -0.1;
      tail = -0.22 * Math.sin(Math.PI * air);
    } else if (seg.mode === "glide") {
      const e = smooth(p);
      x = from[0] + (to[0] - from[0]) * e;
      z = from[1] + (to[1] - from[1]) * e;
      hop = 0.56 * Math.sin(Math.PI * p);
      y = spec.groundY + hop;
      wing = 0.55 + 0.45 * Math.sin(p * Math.PI * 7);
      pitch = 0.2 * Math.cos(Math.PI * p);
      roll = 0.18 * Math.sin(Math.PI * p);
    } else if (seg.mode === "scurry") {
      const e = smooth(p);
      x = from[0] + (to[0] - from[0]) * e;
      z = from[1] + (to[1] - from[1]) * e;
      const wiggle = Math.sin(p * Math.PI * 8) * Math.sin(Math.PI * p);
      yaw = travelYaw + 0.17 * wiggle;
      tail = -0.45 * wiggle;
      roll = 0.08 * wiggle;
    } else {
      const e = smooth(p);
      x = from[0] + (to[0] - from[0]) * e;
      z = from[1] + (to[1] - from[1]) * e;
      const steps = Math.max(3, Math.round(dist * 3.5));
      hop = 0.025 * Math.abs(Math.sin(p * steps * Math.PI)) * Math.sin(Math.PI * p);
      y = spec.groundY + hop;
      roll = 0.06 * Math.sin(p * steps * Math.PI) * Math.sin(Math.PI * p);
      tail = 0.16 * Math.sin(p * steps * Math.PI);
    }
  } else {
    const q = (t - seg.move) / seg.pause;
    // Smoothly turn toward the upcoming waypoint near the end of the pause.
    const turnBlend = smooth((q - 0.72) / 0.28);
    yaw = travelYaw + shortAngle(travelYaw, nextYaw) * turnBlend;

    if (spec.species === "fennec") {
      const glance = Math.sin(q * Math.PI * 2) * (1 - turnBlend);
      yaw += 0.38 * glance;
      pitch = 0.08 * Math.sin(Math.PI * Math.min(1, q * 1.4));
      tail = 0.28 * Math.sin(q * Math.PI * 6);
    } else if (spec.species === "jerboa") {
      pitch = 0.14;
      const twitch = q > 0.35 && q < 0.55 ? Math.sin(((q - 0.35) / 0.2) * Math.PI) : 0;
      hop = 0.07 * twitch;
      y = spec.groundY + hop;
      tail = 0.15 * Math.sin(q * Math.PI * 4);
    } else if (spec.species === "bird") {
      const peck = Math.sin(q * Math.PI * 2);
      pitch = peck > 0 ? -0.46 * peck * peck * (1 - turnBlend) : 0.04;
      wing = 0;
    } else {
      tail = 0.14 * Math.sin(q * Math.PI * 3);
    }
  }

  return { x, y, z, yaw, pitch, roll, wing, tail, hop };
}

export function createWildlife(scene: T.Scene, paperMaterial: T.Material) {
  const fennecGeo = fennecGeometry();
  const jerboaGeo = jerboaGeometry();
  const birdGeo = birdGeometry();
  const lizardGeo = lizardGeometry();

  const eyeDisk = new T.CircleGeometry(1, 12);
  const darkEyeMat = new T.MeshBasicMaterial({ color: "#291e1a", side: T.DoubleSide });
  const glintMat = new T.MeshBasicMaterial({ color: "#fffbe1", side: T.DoubleSide });
  const shadowGeo = new T.CircleGeometry(1, 18);
  const shadowMat = new T.MeshBasicMaterial({
    color: "#b77846",
    transparent: true,
    opacity: 0.65,
    depthWrite: false,
  });

  function addEyes(parent: T.Object3D, x: number, y: number, z: number, r: number) {
    for (const s of [-1, 1]) {
      const e = new T.Mesh(eyeDisk, darkEyeMat);
      e.position.set(x, y, z * s);
      e.scale.setScalar(r);
      parent.add(e);
      if (s > 0) {
        const g = new T.Mesh(eyeDisk, glintMat);
        g.position.set(x + r * 0.25, y + r * 0.25, z + 0.002);
        g.scale.setScalar(r * 0.34);
        parent.add(g);
      }
    }
  }

  function paperMesh(geo: T.BufferGeometry) {
    const m = new T.Mesh(geo, paperMaterial);
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  }

  const actors = habitats.map((spec) => {
    const root = new T.Group();
    root.scale.setScalar(spec.scale);
    scene.add(root);

    let tailPivot: T.Group | undefined;
    let leftWingPivot: T.Group | undefined;
    let rightWingPivot: T.Group | undefined;
    let shadowSize: [number, number] = [0.24, 0.11];

    if (spec.species === "fennec") {
      root.add(paperMesh(fennecGeo.body));
      tailPivot = new T.Group();
      tailPivot.position.set(-0.2, 0.21, 0);
      tailPivot.add(paperMesh(fennecGeo.tail));
      root.add(tailPivot);
      addEyes(root, 0.285, 0.312, 0.056, 0.017);
      shadowSize = [0.28, 0.12];
    } else if (spec.species === "jerboa") {
      root.add(paperMesh(jerboaGeo.body));
      tailPivot = new T.Group();
      tailPivot.position.set(-0.13, 0.14, 0);
      tailPivot.add(paperMesh(jerboaGeo.tail));
      root.add(tailPivot);
      addEyes(root, 0.175, 0.305, 0.058, 0.016);
      shadowSize = [0.18, 0.11];
    } else if (spec.species === "bird") {
      root.add(paperMesh(birdGeo.body));
      leftWingPivot = new T.Group();
      leftWingPivot.position.set(0.02, 0.25, 0.055);
      leftWingPivot.add(paperMesh(birdGeo.leftWing));
      rightWingPivot = new T.Group();
      rightWingPivot.position.set(0.02, 0.25, -0.055);
      rightWingPivot.add(paperMesh(birdGeo.rightWing));
      root.add(leftWingPivot, rightWingPivot);
      addEyes(root, 0.188, 0.398, 0.029, 0.012);
      shadowSize = [0.2, 0.1];
    } else {
      root.add(paperMesh(lizardGeo.body));
      tailPivot = new T.Group();
      tailPivot.position.set(-0.16, 0.05, 0);
      tailPivot.add(paperMesh(lizardGeo.tail));
      root.add(tailPivot);
      addEyes(root, 0.228, 0.095, 0.036, 0.012);
      shadowSize = [0.3, 0.11];
    }

    const shadow = new T.Mesh(shadowGeo, shadowMat);
    shadow.rotation.x = -Math.PI / 2;
    scene.add(shadow);

    return { spec, root, tailPivot, leftWingPivot, rightWingPivot, shadow, shadowSize };
  });

  let elapsed = 0;

  function apply(t: number) {
    for (const actor of actors) {
      const pose = sampleAnimal(actor.spec, t);
      actor.root.position.set(pose.x, pose.y, pose.z);
      actor.root.rotation.order = "YXZ";
      actor.root.rotation.set(pose.roll, pose.yaw, pose.pitch);

      if (actor.tailPivot) {
        actor.tailPivot.rotation.y = pose.tail;
      }
      if (actor.leftWingPivot && actor.rightWingPivot) {
        if (pose.wing > 0.01) {
          const flap = (pose.wing - 0.5) * 1.15;
          actor.leftWingPivot.rotation.set(flap, 0, 0);
          actor.rightWingPivot.rotation.set(-flap, 0, 0);
          actor.leftWingPivot.scale.setScalar(1);
          actor.rightWingPivot.scale.setScalar(1);
        } else {
          // Fold wings snugly against the torso while wading or pecking.
          actor.leftWingPivot.rotation.set(-0.82, 0.55, 0.1);
          actor.rightWingPivot.rotation.set(0.82, -0.55, 0.1);
          actor.leftWingPivot.scale.set(0.85, 0.85, 0.65);
        }
      }

      const shrink = Math.max(0.45, 1 - pose.hop * 0.75);
      actor.shadow.position.set(
        pose.x + 0.06,
        actor.spec.groundY + 0.008,
        pose.z,
      );
      actor.shadow.rotation.z = -pose.yaw;
      actor.shadow.scale.set(
        actor.shadowSize[0] * actor.spec.scale * shrink,
        actor.shadowSize[1] * actor.spec.scale * shrink,
        1,
      );
    }
  }

  apply(0);

  return {
    update(dt: number) {
      if (dt > 0) elapsed += Math.min(dt, 0.1);
      apply(elapsed);
    },
  };
}
