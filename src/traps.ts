import * as T from "three";
import type { Game } from "./rules/index";
import { smooth } from "./demo";

type Tile = Game["tiles"][number];
type Point = [number, number, number];

// Progress through the single extra cell awarded by a triggered spectator tile.
export function trapPhase(progress: number, steps: number) {
  return Math.max(0, Math.min(1, progress * (steps + 1) - steps));
}
export function springLift(phase: number) {
  return 0.36 * Math.sin(Math.PI * smooth((phase - 0.14) / 0.76));
}

function foldedSheet(spring: boolean) {
  const positions: number[] = [],
    folded: number[] = [],
    colors: number[] = [];
  function face(a: Point, b: Point, c: Point, tint: string, targetY: number[]) {
    const shade = new T.Color(tint);
    [a, b, c].forEach(([x, y, z], i) => {
      positions.push(x, y, z);
      folded.push(x, targetY[i], z);
      colors.push(shade.r, shade.g, shade.b);
    });
  }
  if (spring) {
    for (let i = 0; i < 6; i++) {
      const x = -0.6 + i * 0.2,
        y = i % 2 ? 0.23 : 0.04,
        v = i % 2 ? 0.04 : 0.23;
      const left: Point = [x, y, -0.4],
        right: Point = [x + 0.2, v, -0.4];
      const near: Point = [x, y, 0.4],
        far: Point = [x + 0.2, v, 0.4];
      const tint = i % 2 ? "#24745e" : "#6db796";
      face(left, near, right, tint, [0.025, 0.025, 0.025]);
      face(right, near, far, tint, [0.025, 0.025, 0.025]);
    }
  } else {
    const corners: Point[] = [
      [-0.59, 0.07, -0.48],
      [0.59, 0.07, -0.48],
      [0.59, 0.07, 0.48],
      [-0.59, 0.07, 0.48],
    ];
    for (let i = 0; i < 4; i++) {
      const a = corners[i],
        b = corners[(i + 1) % 4];
      const tip: Point = [(a[0] + b[0]) * 0.1, 0.24, (a[2] + b[2]) * 0.1];
      const ridge: Point = [(a[0] + b[0]) * 0.3, 0.31, (a[2] + b[2]) * 0.3];
      face(a, ridge, tip, "#ca7650", [0.07, 0.065, 0.018]);
      face(a, b, ridge, "#e6a06a", [0.07, 0.07, 0.065]);
      face(b, tip, ridge, "#9d5038", [0.07, 0.018, 0.065]);
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geo.morphAttributes.position = [new T.Float32BufferAttribute(folded, 3)];
  geo.computeVertexNormals();
  return geo;
}

export function trapModels(
  scene: T.Scene,
  paper: T.Material,
) {
  const sheets = [foldedSheet(false), foldedSheet(true)];
  const baseGeometry = new T.BoxGeometry(1.32, 0.04, 1.01);
  const baseMaterial = new T.MeshLambertMaterial({ color: "#ead3a3" });
  const pitMaterial = new T.MeshLambertMaterial({ color: "#623a2c" });
  const pitFloor = new T.BoxGeometry(1.15, 0.012, 0.92);
  const fleckGeometry = new T.BufferGeometry();
  fleckGeometry.setAttribute(
    "position",
    new T.Float32BufferAttribute(
      [-0.12, 0, 0, 0.13, 0.04, 0, 0.01, 0.14, 0.05],
      3,
    ),
  );
  fleckGeometry.computeVertexNormals();
  const fleckMaterial = new T.MeshLambertMaterial({
    color: "#edb783",
    side: T.DoubleSide,
  });
  // 弹板回弹一刻的一次性纸边亮线环（不增加模型高度）
  const ringGeo = new T.BufferGeometry();
  const ringPts: number[] = [];
  const rx = 0.72, rz = 0.56, rw = 0.085;
  const ringCorners: [number, number][] = [
    [-rx, -rz], [rx, -rz], [rx, rz], [-rx, rz],
  ];
  for (let i = 0; i < 4; i++) {
    const [ax, az] = ringCorners[i];
    const [bx, bz] = ringCorners[(i + 1) % 4];
    const iax = ax * (1 - rw / rx), iaz = az * (1 - rw / rz);
    const ibx = bx * (1 - rw / rx), ibz = bz * (1 - rw / rz);
    ringPts.push(
      ax, 0.06, az, bx, 0.06, bz, ibx, 0.06, ibz,
      ax, 0.06, az, ibx, 0.06, ibz, iax, 0.06, iaz,
    );
  }
  ringGeo.setAttribute("position", new T.Float32BufferAttribute(ringPts, 3));
  function model() {
    const root = new T.Group();
    scene.add(root);
    const base = new T.Mesh(baseGeometry, baseMaterial);
    root.add(base);
    const floor = new T.Mesh(pitFloor, pitMaterial);
    floor.position.y = 0.027;
    root.add(floor);
    const flashMat = new T.MeshBasicMaterial({
      color: "#fff4be",
      transparent: true,
      opacity: 0,
      depthWrite: false,
      side: T.DoubleSide,
    });
    const flash = new T.Mesh(ringGeo, flashMat);
    flash.visible = false;
    flash.renderOrder = 2;
    root.add(flash);
    const sheetsOnBoard = sheets.map((geo) => {
      const mesh = new T.Mesh(geo, paper);
      mesh.castShadow = mesh.receiveShadow = true;
      root.add(mesh);
      return mesh;
    });
    const scraps = Array.from({ length: 3 }, () => {
      const chip = new T.Mesh(fleckGeometry, fleckMaterial);
      root.add(chip);
      return chip;
    });
    return { root, floor, flash, flashMat, sheetsOnBoard, scraps };
  }
  const models: ReturnType<typeof model>[] = [];
  return (
    tiles: readonly Tile[],
    active: Tile | undefined,
    phase: number,
    placing?: Tile,
    unfold = 1,
    allowFlash = true,
  ) => {
    for (const item of models) if (item) item.root.visible = false;
    for (const tile of tiles) {
      const item = (models[tile.owner] ??= model());
      const spring = tile.step === 1,
        index = Number(spring);
      const t = active?.space === tile.space ? phase : 0;
      const a = ((tile.space - 1) * Math.PI) / 8;
      item.root.visible = true;
      item.root.position.set(6.35 * Math.sin(a), 0.05, 3.72 * Math.cos(a));
      item.root.rotation.y = Math.atan2(3.72 * Math.sin(a), 6.35 * Math.cos(a));
      item.floor.visible = !spring;
      const open = placing?.owner === tile.owner ? smooth(unfold) : 1;
      item.root.scale.set(0.92 + 0.08 * open, 1, 0.92 + 0.08 * open);
      // 弹板在回弹瞬间（phase ∈ [0.14, 0.46]）触发一次纸边亮线
      const flashWave =
        allowFlash && spring && t > 0.14 && t < 0.46
          ? Math.sin(Math.PI * ((t - 0.14) / 0.32))
          : 0;
      item.flash.visible = flashWave > 0.01;
      if (item.flash.visible) {
        const s = 1 + 0.16 * (1 - flashWave);
        item.flash.scale.set(s, 1, s);
        item.flashMat.opacity = 0.85 * flashWave;
      }
      item.sheetsOnBoard.forEach((mesh, i) => {
        mesh.visible = i === index;
        if (!mesh.visible) return;
        const press =
          smooth(t / 0.14) * (1 - smooth((t - 0.14) / (spring ? 0.22 : 0.7)));
        mesh.morphTargetInfluences![0] = 1 - open * (1 - press);
        mesh.scale.y = 1 + (spring ? 2.4 * springLift(t) : 0);
      });
      item.scraps.forEach((chip, i) => {
        chip.visible = allowFlash && !spring && t > 0 && t < 0.9;
        if (!chip.visible) return;
        const u = t / 0.9,
          angle = i * 2.1 + 0.3;
        chip.position.set(
          Math.cos(angle) * (0.38 + 0.48 * u),
          0.2 + 0.58 * Math.sin(Math.PI * u),
          Math.sin(angle) * (0.35 + 0.43 * u),
        );
        chip.rotation.set(u * 4, angle + u * 3, i);
        chip.scale.setScalar(Math.sin(Math.PI * u));
      });
    }
  };
}
