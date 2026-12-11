import * as T from "three";
export type Point3 = [number, number, number];
type P = Point3;
// Keep each facet independent so normals break sharply along the creases.
export class Paper {
  positions: number[] = [];
  colors: number[] = [];
  uv: number[] = [];
  face(a: P, b: P, c: P, tint: string, k = 1) {
    const ink = new T.Color(tint).multiplyScalar(k);
    // Project onto an orthonormal basis in the fold plane to keep fibres isotropic.
    const origin = new T.Vector3(...a);
    const u = new T.Vector3(...b).sub(origin).normalize();
    const v = new T.Vector3(...c).sub(origin);
    v.addScaledVector(u, -u.dot(v)).normalize();
    for (const [x, y, z] of [a, b, c]) {
      this.positions.push(x, y, z);
      this.colors.push(ink.r, ink.g, ink.b);
      const q = new T.Vector3(x, y, z);
      this.uv.push(q.dot(u) * 0.69, q.dot(v) * 0.69);
    }
  }
  fan(apex: P, ring: P[], color: string) {
    ring.forEach((p, i) =>
      this.face(
        apex,
        p,
        ring[(i + 1) % ring.length],
        color,
        [1, 0.76, 1.12, 0.88][i % 4],
      ),
    );
  }
  geometry() {
    const g = new T.BufferGeometry();
    for (const [name, data, size] of [
      ["position", this.positions, 3],
      ["color", this.colors, 3],
      ["uv", this.uv, 2],
    ] as const)
      g.setAttribute(name, new T.Float32BufferAttribute(data, size));
    g.computeVertexNormals();
    return g;
  }
}
export function camel(
  ink: string,
  id: number,
  seated = 0,
  loaded = 0,
  gait = [0, 0, 0, 0],
) {
  const p = new Paper(),
    cream = "#ffedc7",
    dark = "#342224";
  // The near and far legs splay in opposite directions under the folded belly.
  for (const s of [-1, 1]) {
    for (const x of [-0.39, 0.26]) {
      const side = s > 0 ? 0 : 2;
      const swing = gait[side],
        lift = gait[side + 1];
      const foot =
        0.225 * swing +
        x +
        (x < 0 ? -0.08 : 0.07) * s * (1 - seated) +
        (x < 0 ? 0.23 : -0.17) * seated;
      const ankle = 0.23 * seated + 0.155 * lift;
      p.fan(
        [x + 0.064 * swing + 0.046 * lift, 0.32 + 0.035 * lift, 0.2 * s],
        [
          [x - 0.14, 0.55, 0.09 * s],
          [x + 0.13, 0.52, 0.1 * s],
          [foot + 0.055, ankle, 0.16 * s],
          [foot - 0.095, ankle, 0.16 * s],
          [
            x - 0.08 + 0.105 * swing + (x < 0 ? -0.075 : 0.09) * lift,
            0.22 + 0.055 * seated + 0.058 * lift,
            0.15 * s,
          ],
        ],
        ink,
      );
    }
    p.fan(
      [-0.13, 0.58, 0.28 * s],
      [
        [-0.57, 0.57, 0],
        [-0.32, 0.78, 0],
        [-0.12, 1.07 - 0.16 * loaded, 0],
        [0.16, 0.72, 0],
        [0.36, 0.61, 0],
        [0.25, 0.31, 0.12 * s],
        [-0.35, 0.3, 0.12 * s],
      ],
      ink,
    );
    p.fan(
      [0.39, 0.74, 0.135 * s],
      [
        [0.1, 0.48, 0],
        [0.28, 0.77, 0],
        [0.39, 1.19, 0],
        [0.54, 1.08, 0],
        [0.49, 0.61, 0],
        [0.25, 0.31, 0.12 * s],
      ],
      ink,
    );
    p.fan(
      [0.53, 1.12, 0.12 * s],
      [
        [0.36, 1.16, 0],
        [0.49, 1.26, 0],
        [0.8, 1.14, 0],
        [0.74, 1, 0],
        [0.51, 1.01, 0],
      ],
      ink,
    );
    p.face(
      [0.39, 1.14, 0.05 * s],
      [0.32, 1.37, 0.065 * s],
      [0.51, 1.21, 0.06 * s],
      ink,
      0.77,
    );
  }
  p.face([-0.46, 0.64, 0], [-0.73, 0.43, 0], [-0.68, 0.24, 0], ink, 0.8);
  p.face([-0.46, 0.64, 0], [-0.68, 0.24, 0], [-0.59, 0.52, 0.07], ink);
  // A pair of reverse folds flattens the hump into a shallow paper cradle.
  for (const s of [-1, 1]) {
    const lip = 0.13 + 0.16 * loaded;
    const a: P = [-0.47, 0.68 + 0.26 * loaded, s * lip],
      b: P = [0.14, 0.69 + 0.25 * loaded, s * lip];
    const ridge: P = [-0.13, 1.075 - 0.155 * loaded, 0];
    const base: P = [-0.13, 0.73 + 0.18 * loaded, s * (lip + 0.04)];
    p.face(a, ridge, base, cream);
    p.face(base, ridge, b, "#f3c676");
    p.face(
      a,
      base,
      [-0.14, 0.53 + 0.27 * loaded, s * (lip + 0.066)],
      ink,
      0.88,
    );
    p.face(base, b, [-0.14, 0.53 + 0.27 * loaded, s * (lip + 0.066)], ink);
    p.face(a, [-0.47, 0.68 + 0.26 * loaded, 0], ridge, cream);
    p.face(b, ridge, [0.14, 0.69 + 0.25 * loaded, 0], cream);
  }
  for (const face of [1, -1]) {
    // Folded saddle flap, reverse paper and a printed identifying mark.
    p.face(
      [-0.36, 0.74, face * 0.225],
      [0.09, 0.72, face * 0.225],
      [-0.13, 0.365, face * 0.307],
      cream,
    );
    p.face(
      [-0.32, 0.732, face * 0.23],
      [0.05, 0.715, face * 0.23],
      [-0.13, 0.425, face * 0.31],
      id > 4 ? "#ca3a23" : "#f49c32",
    );
    const n = id + 3;
    for (let i = 0; i < n; i++) {
      const point = (j: number): P => [
        -0.13 + 0.064 * Math.sin((j * 2 * Math.PI) / n),
        0.61 + 0.07 * Math.cos((j * 2 * Math.PI) / n),
        face * 0.296,
      ];
      p.face([-0.13, 0.61, face * 0.296], point(i), point(i + 1), dark);
    }
  }
  return p.geometry();
}
export function palm() {
  const p = new Paper();
  const ridge: P[] = [
    [0, 0, 0],
    [0, 0.19, 0.31],
    [0, 0.17, 0.6],
    [0, -0.02, 0.87],
    [0, -0.33, 1.05],
  ];
  for (const s of [-1, 1])
    for (let i = 0; i < 4; i++) {
      const a = ridge[i],
        b = ridge[i + 1],
        edge: P = [s * [0.16, 0.24, 0.19, 0.09][i], b[1] - 0.105, b[2] - 0.06];
      p.face(a, b, edge, "#ffffff", s > 0 ? 0.82 : 1);
      if (i < 3)
        p.face(edge, b, [s * 0.12, b[1] - 0.085, b[2] + 0.14], "#ffffff", 0.9);
    }
  return p.geometry();
}
export function pyramid() {
  const p = new Paper();
  for (let i = 0; i < 4; i++) {
    const corner = (j: number): P => [
      Math.sin((j * Math.PI) / 2) * 0.84,
      0,
      Math.cos((j * Math.PI) / 2) * 0.84,
    ];
    const a = corner(i),
      b = corner(i + 1),
      mid: P = [(a[0] + b[0]) * 0.518, 0, (a[2] + b[2]) * 0.518];
    p.face([0, 1, 0], a, mid, "#f5bd69");
    p.face([0, 1, 0], mid, b, "#e7a654");
    const cap = (q: P): P => [q[0] * 0.24, 0.767, q[2] * 0.24];
    p.face([0, 1.01, 0], cap(a), cap(mid), "#fff2ba");
    p.face([0, 1.01, 0], cap(mid), cap(b), "#ffdb83");
  }
  return p.geometry();
}

// A curved cut edge, with a cream reveal and a darker sheet underneath.
export function dune() {
  const p = new Paper();
  function row(i: number) {
    const x = i / 12 - 1,
      f = 1 - x * x;
    return [
      [x, 0.1, 0.84 * f],
      [x, 0.18 * f + 0.1, 0.81 * f],
      [x, 0.22 * f + 0.1, 0.77 * f],
      [x, (0.98 + 0.2 * x) * f + 0.1, -0.42 * f * (1 + 0.75 * x)],
      [x, 0.1, -1.65 * f * (1 + 0.65 * x)],
    ] as P[];
  }
  for (let i = 0; i < 24; i++) {
    const a = row(i),
      b = row(i + 1);
    for (const [j, ink] of [
      "#b96837",
      "#fff2c9",
      "#f7c478",
      "#e29d57",
    ].entries()) {
      if (i > 0) p.face(a[j], a[j + 1], b[j], ink);
      if (i < 23) p.face(b[j], a[j + 1], b[j + 1], ink);
    }
  }
  return p.geometry();
}
