import * as T from "three";
import type { Surface } from "./world";
// With a fixed viewing direction the back row hides its outer edge.
// Use the visible seam for both the ink and the floating owner tags.
export const numberSide = (i: number) => i >= 6 && i <= 10 ? -0.98 : 0.98;

// Each palm has a centre and optional scale. The two by the water
// stay below the back numbers in the overview.
export const palms = [
  [0.78, 0.66], [2.7, -0.64, 0.71], [3.4, 0.02, 0.77],
  [-7.92, 3.6], [7, -3.7], [-5.2, -4.7], [8.05, 3.4],
] as const;

export const clusters = [
  [-4.02, 0.48, 1.22, 0],
  [-3.67, -1.21, 1.04, 2],
  [-2.52, 1.54, 1.08, 1],
  [-1.34, 1.68, 0.94, 2],
  [-0.15, 1.22, 1.18, 0],
  [1.33, 1.62, 1.14, 1],
  [2.72, 1.18, 0.88, 2],
  [3.82, 0.54, 1.31, 0],
  [3.41, -1.1, 0.93, 1],
  [-7.51, 2.53, 1.44, 1],
  [-6.54, 3.93, 1.9, 0],
  [-5.28, 4.29, 1.1, 2],
  [-7.52, -2.57, 1.35, 2],
  [-5.93, -4.08, 1.62, 0],
  [-4.42, -4.32, 1.34, 1],
  [5.49, -4.23, 1.4, 2],
  [6.6, -3.37, 1.5, 1],
  [7.6, -2.39, 1.2, 0],
  [7.36, 3.54, 1.7, 0],
  [6.31, 3.52, 1.1, 2],
  [5.02, 4.48, 1.46, 1],
  [3.38, 4.86, 0.92, 2],
];
function illustration(surface: Surface, kind: number) {
  const c = surface();
  c.width = 384;
  c.height = 216;
  const g = c.getContext("2d")!;
  g.scale(2, 2);
  g.lineJoin = "round";
  g.lineCap = "round";
  function stroke(color: string, width: number) {
    g.strokeStyle = color;
    g.lineWidth = width;
    g.stroke();
  }
  function fill(color: string) {
    stroke("#ffedbe", 5);
    g.fillStyle = color;
    g.fill();
    stroke("#593521", 1.8);
  }
  function dot(x: number, y: number, r: number, color: string) {
    g.fillStyle = color;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  }
  if (kind === 2) {
    for (const [x, y, k] of [
      [100, 102, 1],
      [45, 104, 0.53],
      [147, 104, 0.41],
    ]) {
      g.save();
      g.translate(x, y);
      g.scale(k, k);
      g.beginPath();
      g.moveTo(-54, 0);
      g.lineTo(-37, -44);
      g.lineTo(-13, -64);
      g.lineTo(18, -58);
      g.lineTo(50, -22);
      g.lineTo(55, 0);
      g.closePath();
      fill("#b97645");
      g.beginPath();
      g.moveTo(-50, -3);
      g.lineTo(-19, -34);
      g.lineTo(4, -42);
      g.lineTo(40, -24);
      g.lineTo(16, -55);
      g.lineTo(-12, -61);
      g.lineTo(-34, -42);
      g.closePath();
      g.fillStyle = "#eabb79";
      g.fill();
      stroke("#794426", 1.8);
      for (let i = 0; i < 8; i++) {
        g.beginPath();
        g.moveTo(6 + i * 5, -4);
        g.lineTo(-2 + i * 5, -12 - (i % 3) * 3);
        stroke("#82432b", 1.5);
      }
      g.restore();
    }
  } else {
    for (let i = 0; i < 11; i++) {
      const j = i % 2 === 0 ? i / 2 : 10 - (i - 1) / 2;
      g.save();
      g.translate(94 + (j - 5) * 9, 104);
      g.rotate((j - 5) * 0.235);
      const h = 49 + ((j * 37 + kind * 19) % 44);
      g.beginPath();
      g.moveTo(-7, 0);
      g.quadraticCurveTo(-21, -h * 0.55, 3, -h);
      g.quadraticCurveTo(19, -h * 0.65, 7, 0);
      g.closePath();
      fill(["#28645c", "#8e9a4b", "#326d59", "#b9ac50"][j % 4]);
      g.beginPath();
      g.moveTo(0, -3);
      g.lineTo(2, -h * 0.82);
      stroke("#f6d584", 2);
      for (let m = 1; m <= 3; m++) {
        g.beginPath();
        g.moveTo(1, -m * h * 0.17);
        g.lineTo(-7, -m * h * 0.17 - 8);
        stroke("#eeca74", 1.3);
      }
      g.restore();
    }
    for (const [x, y, r] of [
      [46, 78, 11],
      [75, 59, 15],
      [106, 81, 12],
      [139, 62, 13],
      [127, 92, 8],
    ]) {
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x - 4, 104);
      stroke("#624226", 2);
      for (let i = 0; i < 6; i++) {
        const u = x + Math.cos(i * 1.047) * r * 0.68,
          v = y + Math.sin(i * 1.047) * r * 0.68;
        dot(u, v, r * 0.61, "#703724");
        dot(u, v, r * 0.5, kind ? "#efa52d" : "#cc4825");
      }
      dot(x, y, r * 0.45, "#77351d");
      dot(x - 1, y - 2, r * 0.28, "#ffdf6a");
    }
  }
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  return new T.MeshLambertMaterial({
    map: t,
    alphaTest: 0.42,
    side: T.DoubleSide,
  });
}
export function addPrints(scene: T.Scene, surface: Surface) {
  const geo = new T.PlaneGeometry(1, 0.5625);
  for (let k = 0; k < 3; k++) {
    const rows = clusters.filter((row) => row[3] === k);
    const cards = new T.InstancedMesh(
      geo,
      illustration(surface, k),
      rows.length,
    );
    const obj = new T.Object3D();
    rows.forEach(([x, z, w], i) => {
      obj.position.set(x, w * 0.265, z);
      obj.scale.set(w, w, 1);
      obj.rotation.set(-0.38, Math.sin(x * 4) * 0.34, 0);
      obj.updateMatrix();
      cards.setMatrixAt(i, obj.matrix);
    });
    cards.castShadow = true;
    scene.add(cards);
  }
}
