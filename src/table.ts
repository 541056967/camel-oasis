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
      g.save();
      g.translate(
        x + 26 + a * 145,
        y + 26 - 82 * Math.sin(a * Math.PI) - a * 15,
      );
      g.rotate((a - 1) * 6.7);
      const scale = 0.43 + 0.57 * a;
      g.scale(scale, scale);
      shape(
        [
          [-39, 31],
          [39, 31],
          [39, 42],
          [-39, 42],
        ],
        "#5f3425",
      );
      card(-39, -39, 78, 78, inks[m.die]);
      const pip = m.face === "black" ? "#17100e" : "#fff6db";
      for (let j = 0; j < m.steps; j++) {
        const d = (j - (m.steps - 1) / 2) * (m.steps === 2 ? 26 : 17);
        circle(d, -d, 7, pip);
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
