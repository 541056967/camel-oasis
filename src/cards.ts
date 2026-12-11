import { colors, Color, legal } from "./rules/index";
import type { Race, Label, Button } from "./race";
import type { Hit } from "./table";
import { smooth } from "./demo";
const inks = {
  red: "#a63d27",
  blue: "#235678",
  green: "#24614e",
  yellow: "#af691b",
  purple: "#734370",
};
const names = {
  red: "红",
  blue: "蓝",
  green: "绿",
  yellow: "黄",
  purple: "紫",
};
const paper = "#f7e2b5",
  ink = "#43261b",
  honey = "#efb54d";
export function placement(i: number, j: number) {
  const a = i * 2.71 + j * 4.12;
  return {
    dx: Math.sin(a + 1) * 5,
    dy: Math.cos(a) * 3 + j * 4,
    angle: Math.sin(a + 0.7) * 0.128,
  };
}
export function cards(
  r: Race,
  g: CanvasRenderingContext2D,
  W: number,
  H: number,
  label: Label,
  pill: Button,
  hit: Hit,
  fibre?: CanvasImageSource,
) {
  const x = W / 2,
    y = H / 2;
  const text = (s: string, a: number, b: number, n = 15, c = paper) =>
    label(s, a, b, n, c, true);
  const rect = (a: number, b: number, w: number, h: number, c: string) => {
    g.fillStyle = c;
    g.fillRect(a, b, w, h);
  };
  const path = (pts: number[][], c: string) => {
    g.beginPath();
    pts.forEach(([a, b]) => g.lineTo(a, b));
    g.closePath();
    g.fillStyle = c;
    g.fill();
  };
  const dot = (a: number, b: number, n: number, c: string) => {
    g.beginPath();
    g.arc(a, b, n, 0, Math.PI * 2);
    g.fillStyle = c;
    g.fill();
  };
  function sheet(
    a: number,
    b: number,
    w: number,
    h: number,
    angle: number,
    col: string,
    draw: () => void,
    click?: () => void,
  ) {
    const u = w / 2,
      v = h / 2;
    const edge = [
      [-u + 4, -v],
      [0, -v + 0.6],
      [u - 3, -v],
      [u, -v + 4],
      [u - 0.6, 0],
      [u, v - 5],
      [u - 4, v],
      [-u + 5, v - 0.6],
      [-u, v - 3],
      [-u + 0.4, -v + 3],
    ];
    g.save();
    g.translate(a, b);
    g.rotate(angle);
    g.shadowColor = "#231408aa";
    g.shadowBlur = 9;
    g.shadowOffsetX = 3;
    g.shadowOffsetY = 6;
    path(edge, "#a2764b");
    g.shadowColor = "transparent";
    g.translate(0, -2);
    path(edge, paper);
    g.clip();
    rect(-u + 4, -v + 4, w - 8, h - 8, col);
    rect(-u + 6, -v + 6, w - 12, h - 12, paper);
    rect(-u + 7, -v + 7, w - 14, h - 14, col);
    for (const s of [-1, 1])
      for (const t of [-1, 1]) {
        const p = s * (u - 10),
          q = t * (v - 10);
        path(
          [
            [p - 3, q],
            [p, q - 3],
            [p + 3, q],
            [p, q + 3],
          ],
          paper,
        );
      }
    draw();
    if (fibre) {
      g.globalAlpha = 0.19;
      g.globalCompositeOperation = "multiply";
      g.drawImage(fibre, -u, -v, w, h);
      g.globalCompositeOperation = "source-over";
      g.globalAlpha = 1;
    }
    path(
      [
        [u - 13, v],
        [u, v - 13],
        [u, v],
      ],
      "#d6b582",
    );
    path(
      [
        [u - 13, v],
        [u - 3, v - 12],
        [u - 2, v - 3],
      ],
      "#fff1cd",
    );
    g.restore();
    if (click)
      hit(
        edge.map(([p, q]) => [
          a + p * Math.cos(angle) - (q - 2) * Math.sin(angle),
          b + p * Math.sin(angle) + (q - 2) * Math.cos(angle),
        ]),
        click,
      );
  }
  function camel(col: string, cy: number, k = 1) {
    g.save();
    g.translate(0, cy);
    g.scale(k, k);
    dot(2, -4, 21, "#dfa64f");
    path(
      [
        [-43, 15],
        [-20, 5],
        [9, 14],
        [27, 6],
        [43, 15],
      ],
      "#c18546",
    );
    path(
      [
        [-32, 8],
        [-24, -6],
        [-16, -7],
        [-8, -19],
        [5, -7],
        [10, -5],
        [17, -23],
        [15, -30],
        [23, -24],
        [33, -22],
        [31, -16],
        [23, -15],
        [18, 4],
        [22, 16],
        [15, 16],
        [8, 5],
        [-12, 5],
        [-19, 16],
        [-25, 16],
        [-23, 0],
      ],
      col,
    );
    path(
      [
        [-24, -6],
        [-8, -19],
        [3, -6],
        [-7, 2],
      ],
      "#ffffff3d",
    );
    path(
      [
        [-16, -5],
        [5, -5],
        [-6, 4],
      ],
      paper,
    );
    dot(23, -21, 1.25, paper);
    g.restore();
  }
  function ticket(
    c: Color,
    j: number,
    a: number,
    b: number,
    angle: number,
    click?: () => void,
  ) {
    sheet(
      a,
      b,
      104,
      153,
      angle,
      inks[c],
      () => {
        text(names[c] + "骆驼", 0, -55, 16);
        rect(-44, -40, 88, 80, paper);
        camel(inks[c], -11, 0.86);
        text("+" + [5, 3, 2, 2][j], 0, 23, 29, inks[c]);
        text("第二 +1", 0, 51, 12);
        text("其余 −1", 0, 64, 11);
      },
      click,
    );
  }
  rect(0, 0, W, H, "#26150ee0");
  if (r.menu === "ticket" || r.pickup) {
    text("赛 段 预 测", x, y - 168, 25);
    text("拿取一张顶牌  ·  猜中领先者获得票面金币", x, y - 132, 15, honey);
    colors.forEach((c, i) => {
      const a = x + (i - 2) * 135,
        used = r.state.players
          .flatMap((p) => p.tickets)
          .filter((t) => t.color === c).length;
      if (used === 4) text("已取完", a, y);
      for (let j = 3; j >= used; j--) {
        const p = placement(i, j);
        ticket(c, j, a + p.dx, y + p.dy, p.angle);
      }
      if (used < 4 && !r.pickup)
        hit(
          [
            [a - 65, y - 89],
            [a + 65, y - 89],
            [a + 65, y + 97],
            [a - 65, y + 97],
          ],
          () => r.act({ type: "ticket", color: c }),
        );
      text("余 " + (4 - used) + " 张", a, y + 115, 14, honey);
    });
    if (r.pickup) {
      const c = r.pickup,
        i = colors.indexOf(c),
        j = r.before.players
          .flatMap((p) => p.tickets)
          .filter((t) => t.color === c).length,
        p = placement(i, j),
        t = smooth(r.time / 0.66);
      g.save();
      g.translate(
        x + ((i - 2) * 135 + p.dx) * (1 - t),
        y + p.dy * (1 - t) + 160 * t - 68 * Math.sin(t * Math.PI),
      );
      g.scale(1 - 0.72 * t, 1 - 0.72 * t);
      ticket(c, j, 0, 0, p.angle * (1 - t) - 0.2 * Math.sin(t * Math.PI));
      g.restore();
      text("玩家 " + (r.before.turn + 1) + " 收票", x + 105, y + 163);
    } else pill("返回", x - 54, y + 147, 108, () => (r.menu = "main"));
    return;
  }
  if (r.menu === "side") {
    text("第 " + r.space + " 格   ·   选择观众牌", x, y - 166, 23);
    for (const step of [1, -1] as const) {
      const col = step === 1 ? inks.green : inks.red;
      sheet(
        x - 114 * step,
        y - 13,
        175,
        214,
        -step * 0.077,
        col,
        () => {
          text(step === 1 ? "折纸弹板" : "折纸沙坑", 0, -80, 20);
          rect(-75, -60, 150, 108, paper);
          for (const s of [-1, 1]) {
            g.save();
            g.translate(s * 51, -10);
            g.rotate(s * 0.25);
            rect(-1, -35, 3, 73, ink);
            path(
              [
                [0, -35],
                [-s * 26, -24],
                [0, -13],
              ],
              col,
            );
            g.restore();
          }
          dot(0, -8, 32, honey);
          dot(0, -8, 28, "#ffeec9");
          text(step === 1 ? "+1" : "−1", 0, -8, 34, col);
          text(step === 1 ? "沿行进方向多走一格" : "退回一格", 0, 66, 15);
          text(step === 1 ? "叠在最上方" : "放在最下方", 0, 86, 14, "#ffdc93");
        },
        () => r.act({ type: "tile", step, space: r.space }),
      );
    }
    text("触发时，牌主获得 1 金币", x, y + 121, 15, honey);
    pill("重新选格", x - 70, y + 148, 140, () => (r.menu = "tile"));
    return;
  }
  if (r.sealing) {
    const t = smooth(r.time / 0.64);
    text("预测已密封", x, y + 120, 22);
    sheet(x, y + 55 - 95 * t, 172, 108, 0.12 - 0.22 * t, "#79432b", () => {
      path(
        [
          [-78, -45],
          [0, 14],
          [78, -45],
        ],
        "#aa6641",
      );
      dot(0, 4, 23, "#73281e");
      dot(0, 1, 20, "#ad3f26");
      text("◆", 0, 1, 20, honey);
    });
    return;
  }
  text("最终预测  ·  玩家 " + (r.state.turn + 1), x, y - 190, 22);
  for (const [i, side] of (["winner", "loser"] as const).entries()) {
    const count = r.state.bets.filter((b) => b.type === side).length;
    const a = x + (i - 0.5) * 253,
      active = r.menu === side;
    const col = i ? "#604256" : "#915028";
    for (const k of [2, 1]) {
      sheet(
        a + (i ? 1 : -1) * k * 4,
        y - 103 + k * 3,
        195,
        94,
        (i ? 1 : -1) * (k === 2 ? 0.13 : -0.09),
        k === 2 ? "#a47645" : "#bd8b56",
        () => {},
      );
    }
    for (let j = Math.min(count, 5); j >= 0; j--) {
      const p = placement(i + 2, j);
      sheet(
        a + p.dx,
        y - 107 + p.dy * 0.55,
        191,
        94,
        p.angle * 0.76,
        col,
        () => {
          if (j) return;
          dot(-59, 0, 21, "#522319");
          dot(-59, -2, 19, active ? "#bf4525" : "#734133");
          text(active ? "✓" : "◆", -59, -2, 19, "#ffdf9e");
          text(
            (i ? "垫底" : "冠军") + "牌堆",
            19,
            -14,
            18,
            active ? "#ffe28a" : paper,
          );
          text("已密封 " + count + " 张", 19, 13, 14);
        },
        j ? undefined : () => (r.menu = side),
      );
    }
  }
  text(
    "点选手牌，密封放入" + (r.menu === "winner" ? "冠军" : "垫底") + "牌堆",
    x,
    y - 26,
    15,
    honey,
  );
  const available = legal(r.state);
  colors.forEach((c, i) => {
    const a = x + (i - 2) * 118,
      b = y + 60 + 5 * (i - 2) ** 2;
    const choice = available.find(
      (v) => v.type === r.menu && "color" in v && v.color === c,
    );
    sheet(
      a,
      b,
      103,
      136,
      (i - 2) * 0.087,
      choice ? inks[c] : "#706556",
      () => {
        text(names[c] + "骆驼", 0, -46, 15);
        rect(-42, -31, 84, 63, paper);
        camel(choice ? inks[c] : "#827969", 5, 0.91);
        text(choice ? "密 封" : "已使用", 0, 49, 14);
      },
      choice ? () => r.act(choice) : undefined,
    );
  });
  pill("返回", x - 50, y + 164, 100, () => (r.menu = "main"));
}
