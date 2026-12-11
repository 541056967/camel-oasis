import { cards } from "./cards";
import { smooth } from "./demo";
import { colors, legal, Color } from "./rules/index";
import type { Race, Label, Button } from "./race";
export const inks = {
  red: "#aa402c",
  blue: "#266383",
  green: "#256150",
  yellow: "#b47117",
  purple: "#764b80",
  grey: "#65606a",
};
const titles = {
  red: "红",
  blue: "蓝",
  green: "绿",
  yellow: "黄",
  purple: "紫",
  grey: "灰",
};
type Point = number[];
export type Hit = (points: Point[], fn: () => void) => void;
export function inside(poly: Point[], x: number, y: number) {
  let yes = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [a, b] = poly[i],
      [c, d] = poly[j];
    if (b > y !== d > y && x < a + ((c - a) * (y - b)) / (d - b)) yes = !yes;
  }
  return yes;
}
export function table(
  r: Race,
  g: CanvasRenderingContext2D,
  W: number,
  H: number,
  label: Label,
  pill: Button,
  hit: Hit,
  project: (i: number, side?: number) => Point,
  fibre?: CanvasImageSource,
) {
  const x = W / 2,
    y = H / 2,
    cream = "#ffedc6",
    dark = "#40271c",
    gold = "#ffcb68";
  const text = (s: string, a: number, b: number, size = 16, col = cream) =>
    label(s, a, b, size, col, true);
  const box = (a: number, b: number, w: number, h: number) => [
    [a, b],
    [a + w, b],
    [a + w, b + h],
    [a, b + h],
  ];
  function shape(ps: Point[], fill: string, line = "", width = 1.6) {
    g.beginPath();
    ps.forEach(([a, b]) => g.lineTo(a, b));
    g.closePath();
    g.fillStyle = fill;
    g.fill();
    if (line) {
      g.strokeStyle = line;
      g.lineWidth = width;
      g.stroke();
    }
  }
  function circle(a: number, b: number, rad: number, col: string) {
    g.beginPath();
    g.arc(a, b, rad, 0, Math.PI * 2);
    g.fillStyle = col;
    g.fill();
  }
  const backdrop = () => shape(box(0, 0, W, H), "#28190fd1");
  function card(a: number, b: number, w: number, h: number, col: string) {
    const k = 7;
    shape(
      [
        [a + k, b],
        [a + w - k, b],
        [a + w, b + k],
        [a + w, b + h - k],
        [a + w - k, b + h],
        [a + k, b + h],
        [a, b + h - k],
        [a, b + k],
      ],
      col,
      cream,
      3,
    );
    g.strokeStyle = "#ffe8b796";
    g.lineWidth = 1;
    g.strokeRect(a + 6, b + 6, w - 12, h - 12);
  }
  if (r.time < 0 && r.state.lastMove) {
    const m = r.state.lastMove,
      t = r.time + 1.6;
    backdrop();
    text("金字塔  ·  " + r.before.dice.length + " 颗骰子", x, y - 161, 22);
    const shake = Math.sin(t * 39) * Math.sin(Math.PI * Math.min(1, t / 0.65));
    g.save();
    g.translate(x - 45 + shake * 8, y + 56);
    g.rotate(shake * 0.13);
    shape(
      [
        [-132, 0],
        [0, -182],
        [41, 20],
      ],
      "#edb352",
      cream,
    );
    shape(
      [
        [0, -182],
        [41, 20],
        [126, -8],
      ],
      "#ba622a",
      cream,
    );
    shape(
      [
        [-132, 0],
        [41, 20],
        [126, -8],
        [126, 4],
        [41, 34],
        [-132, 13],
      ],
      "#873b21",
      gold,
    );
    shape(
      [
        [-26, -146],
        [0, -182],
        [24, -149],
        [8, -137],
      ],
      cream,
    );
    for (let j = 0; j < 5; j++)
      shape(
        [
          [-104 + j * 25, -23 + j * 3],
          [-94 + j * 25, -36 + j * 3],
          [-84 + j * 25, -21 + j * 3],
        ],
        "#994125",
      );
    const open = smooth((t - 0.48) / 0.19) * (1 - smooth((t - 1.03) / 0.22));
    shape(box(49, -57, 47, 48), dark, gold);
    shape(box(49, -57 - open * 47, 47, 48), "#88391f", gold);
    text("◆", 72, -33 - open * 47, 23, gold);
    g.restore();
    if (t > 0.58) {
      const a = smooth((t - 0.58) / 0.57);
      const lift = Math.sin(a * Math.PI);
      const cx = x + 26 + a * 145,
        cy = y + 26 - 82 * lift - a * 15,
        scale = 0.45 + 0.55 * a;

      // 随抛物线高度变化的地面投影
      g.save();
      g.translate(cx, y + 52 - a * 6);
      g.scale(1 - 0.25 * lift, 0.36 * (1 - 0.25 * lift));
      circle(0, 0, 32 * scale, `rgba(26, 13, 6, ${(0.42 - 0.22 * lift).toFixed(2)})`);
      g.restore();

      // 3D 折纸立方体骰子（真实三轴翻滚 -> 落地定格为清晰三面立体视角，顶面朝上展示真实点数）
      const rx = -0.66 + (1 - a) * (Math.PI * 2.4),
        ry = 0.52 + (1 - a) * (Math.PI * 3.1),
        rz = (1 - a) * 1.4;
      const cX = Math.cos(rx),
        sX = Math.sin(rx),
        cY = Math.cos(ry),
        sY = Math.sin(ry),
        cZ = Math.cos(rz),
        sZ = Math.sin(rz);
      const rot = (vx: number, vy: number, vz: number): [number, number, number] => {
        const x1 = vx * cY + vz * sY,
          z1 = -vx * sY + vz * cY;
        const y2 = vy * cX - z1 * sX,
          z2 = vy * sX + z1 * cX;
        return [x1 * cZ - y2 * sZ, x1 * sZ + y2 * cZ, z2];
      };
      const project = (vx: number, vy: number, vz: number): [number, number] => {
        const [px, py, pz] = rot(vx, vy, vz);
        const persp = 320 / (320 - pz);
        return [px * persp, py * persp];
      };

      const S = 26;
      // 6 个面定义：[法线, u轴, v轴, 点数]；顶面(y=-1)在落地时朝上展示本次真实点数
      const otherA = ((m.steps % 3) + 1) as 1 | 2 | 3,
        otherB = (((m.steps + 1) % 3) + 1) as 1 | 2 | 3;
      const faces: {
        n: [number, number, number];
        u: [number, number, number];
        v: [number, number, number];
        pips: number;
      }[] = [
        { n: [0, -1, 0], u: [1, 0, 0], v: [0, 0, 1], pips: m.steps },
        { n: [0, 1, 0], u: [1, 0, 0], v: [0, 0, -1], pips: m.steps },
        { n: [0, 0, 1], u: [1, 0, 0], v: [0, 1, 0], pips: otherA },
        { n: [0, 0, -1], u: [-1, 0, 0], v: [0, 1, 0], pips: otherA },
        { n: [1, 0, 0], u: [0, 0, -1], v: [0, 1, 0], pips: otherB },
        { n: [-1, 0, 0], u: [0, 0, 1], v: [0, 1, 0], pips: otherB },
      ];

      // 按旋转后法线 z 过滤背面，并按深度排序
      const visible = faces
        .map((f) => {
          const rn = rot(f.n[0], f.n[1], f.n[2]);
          const center = rot(f.n[0] * S, f.n[1] * S, f.n[2] * S);
          return { ...f, rn, depth: center[2] };
        })
        .filter((f) => f.rn[2] > 0.02)
        .sort((p, q) => p.depth - q.depth);

      const baseHex = inks[m.die];
      const shade = (hex: string, k: number) => {
        const n = parseInt(hex.slice(1), 16);
        const r0 = Math.min(255, Math.max(0, Math.round(((n >> 16) & 255) * k)));
        const g0 = Math.min(255, Math.max(0, Math.round(((n >> 8) & 255) * k)));
        const b0 = Math.min(255, Math.max(0, Math.round((n & 255) * k)));
        return `rgb(${r0},${g0},${b0})`;
      };
      const pipCol = m.face === "black" ? "#17100e" : "#fff6db";

      g.save();
      g.translate(cx, cy);
      g.scale(scale, scale);

      for (const f of visible) {
        const corner = (su: number, sv: number) =>
          project(
            (f.n[0] + su * f.u[0] + sv * f.v[0]) * S,
            (f.n[1] + su * f.u[1] + sv * f.v[1]) * S,
            (f.n[2] + su * f.u[2] + sv * f.v[2]) * S,
          );
        const pts = [corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)];
        // 光源在左上方，产生明显折纸三面明暗层次
        const light = Math.max(
          0,
          f.rn[0] * -0.45 + f.rn[1] * -0.65 + f.rn[2] * 0.62,
        );
        const faceColor = shade(baseHex, 0.62 + 0.56 * light);

        // 外层卡纸折边 + 纸面底色
        shape(pts, faceColor, cream);

        // 折纸对角压痕（半透明高光三角，强化纸面折感）
        g.save();
        g.beginPath();
        g.moveTo(pts[0][0], pts[0][1]);
        g.lineTo(pts[1][0], pts[1][1]);
        g.lineTo(pts[3][0], pts[3][1]);
        g.closePath();
        g.fillStyle = "rgba(255, 244, 214, 0.08)";
        g.fill();

        // 内侧压痕虚线框
        const inset = [
          corner(-0.82, -0.82),
          corner(0.82, -0.82),
          corner(0.82, 0.82),
          corner(-0.82, 0.82),
        ];
        g.beginPath();
        inset.forEach(([px, py], idx) =>
          idx ? g.lineTo(px, py) : g.moveTo(px, py),
        );
        g.closePath();
        g.strokeStyle = "rgba(255, 240, 206, 0.36)";
        g.lineWidth = 1;
        g.setLineDash([3, 3]);
        g.stroke();
        g.restore();

        // 透视投影点数（随面倾斜自然变形为椭圆）
        const pipOffsets: [number, number][] =
          f.pips === 1
            ? [[0, 0]]
            : f.pips === 2
              ? [
                  [-0.42, 0.42],
                  [0.42, -0.42],
                ]
              : [
                  [-0.46, 0.46],
                  [0, 0],
                  [0.46, -0.46],
                ];
        for (const [ou, ov] of pipOffsets) {
          const [pcx, pcy] = corner(ou, ov);
          const [pux, puy] = corner(ou + 0.19, ov);
          const [pvx, pvy] = corner(ou, ov + 0.19);
          // 用 2D 仿射变换将单位圆映射到当前 3D 面，形成真实透视圆点
          g.save();
          g.transform(
            pux - pcx,
            puy - pcy,
            pvx - pcx,
            pvy - pcy,
            pcx,
            pcy,
          );
          g.beginPath();
          g.arc(0, 0, 1, 0, Math.PI * 2);
          g.fillStyle = pipCol;
          g.fill();
          g.restore();
        }
      }
      g.restore();
    }
    text(
      t < 1.08
        ? "摇动中…"
        : titles[m.die] +
            "骰  ·  " +
            m.steps +
            " 点" +
            (m.die === "grey"
              ? m.face === "black"
                ? "  黑面"
                : "  白面"
              : ""),
      x,
      y + 127,
      23,
      gold,
    );
    r.before.dice.forEach((d, i) => {
      const a = x + (i - (r.before.dice.length - 1) / 2) * 38;
      circle(a, y + 166, 14, t > 0.65 && d === m.die ? "#ffffff26" : inks[d]);
      text(t > 0.65 && d === m.die ? "·" : titles[d], a, y + 166, 13);
    });
    return true;
  }
  if (
    ["ticket", "winner", "loser", "side"].includes(r.menu) ||
    r.pickup ||
    r.sealing
  ) {
    cards(r, g, W, H, label, pill, hit, fibre);
    return true;
  }
  if (r.menu === "tile") {
    const options = legal(r.state);
    for (let i = 0; i < 16; i++) {
      const pts: Point[] = [];
      for (const side of [1, -1])
        for (let j = -8; j <= 8; j++)
          pts.push(project(i + j * 0.059 * side, side));
      const ok = options.some((a) => a.type === "tile" && a.space === i + 1);
      shape(
        pts,
        ok ? "#fff4a56b" : "#383638bc",
        ok ? "#fff4a7" : "#aaa6a1",
        ok ? 3 : 1,
      );
      const [a, b] = project(i);
      circle(a, b, 15, ok ? "#236454" : "#565353");
      text(String(i + 1), a, b, 16, ok ? "#fff5bd" : "#d2ceca");
      if (ok)
        hit(pts, () => {
          r.space = i + 1;
          r.menu = "side";
        });
    }
    shape(box(x - 162, 15, 324, 48), dark);
    text("观众牌  ·  点选亮起的赛道格", x, 39, 18);
    pill("取消", x - 50, H - 60, 100, () => (r.menu = "main"));
    return true;
  }
  return false;
}
