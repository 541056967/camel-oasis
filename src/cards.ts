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
export function drawCamelThumb(
  g: CanvasRenderingContext2D,
  c: Color,
  a: number,
  b: number,
  scale = 0.38,
) {
  const col = inks[c];
  const path = (pts: number[][], fill: string) => {
    g.beginPath();
    pts.forEach(([px, py]) => g.lineTo(px, py));
    g.closePath();
    g.fillStyle = fill;
    g.fill();
  };
  g.save();
  g.translate(a, b);
  g.scale(-scale, scale);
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
    "#ffffff44",
  );
  path(
    [
      [-16, -5],
      [5, -5],
      [-6, 4],
    ],
    paper,
  );
  g.beginPath();
  g.arc(23, -21, 1.5, 0, Math.PI * 2);
  g.fillStyle = paper;
  g.fill();
  g.restore();
}
export function drawTicketThumb(
  g: CanvasRenderingContext2D,
  c: Color,
  value: number,
  a: number,
  b: number,
  h: number,
  angle: number,
  label: Label,
) {
  const s = h / 153,
    u = 52,
    v = 76.5,
    col = inks[c];
  const rect = (x: number, y: number, w: number, hh: number, fill: string) => {
    g.fillStyle = fill;
    g.fillRect(x, y, w, hh);
  };
  const path = (pts: number[][], fill: string) => {
    g.beginPath();
    pts.forEach(([px, py]) => g.lineTo(px, py));
    g.closePath();
    g.fillStyle = fill;
    g.fill();
  };
  const dot = (x: number, y: number, r: number, fill: string) => {
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fillStyle = fill;
    g.fill();
  };
  g.save();
  g.translate(a, b);
  g.rotate(angle);
  g.scale(s, s);
  // 投影与纸边
  rect(-u + 4, -v + 5, 104, 153, "#a57b5188");
  rect(-u, -v, 104, 153, paper);
  rect(-u + 4, -v + 4, 96, 145, col);
  rect(-u + 6.5, -v + 6.5, 91, 140, paper);
  rect(-u + 8, -v + 8, 88, 137, col);
  // 标题
  label(names[c] + "骆驼", 0, -55, 16, paper, true);
  // 中间画框 + 折纸骆驼
  rect(-44, -40, 88, 80, paper);
  g.save();
  g.translate(0, -11);
  g.scale(0.86, 0.86);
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
      [-16, -5],
      [5, -5],
      [-6, 4],
    ],
    paper,
  );
  g.restore();
  // 票面金额
  label("+" + value, 0, 23, 30, col, true);
  label("第二 +1", 0, 51, 12, paper, true);
  label("其余 −1", 0, 64, 11, paper, true);
  // 右下角折角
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
}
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
      text(r.displayName(r.before.turn) + " 收票", x + 105, y + 163);
    } else pill("返回", x - 54, y + 147, 108, () => (r.menu = "main"));
    return;
  }
  const rrect = (a: number, b: number, w: number, h: number, rad: number) => {
    g.beginPath();
    g.moveTo(a + rad, b);
    g.arcTo(a + w, b, a + w, b + h, rad);
    g.arcTo(a + w, b + h, a, b + h, rad);
    g.arcTo(a, b + h, a, b, rad);
    g.arcTo(a, b, a + w, b, rad);
    g.closePath();
  };
  if (r.menu === "side") {
    // 顶部标题：格号徽章 + 主标题
    g.save();
    g.fillStyle = "rgba(42, 24, 14, 0.72)";
    g.strokeStyle = "#efb54d88";
    g.lineWidth = 1.5;
    rrect(x - 134, y - 183, 76, 30, 15);
    g.fill();
    g.stroke();
    g.restore();
    text("第 " + r.space + " 格", x - 96, y - 168, 15, honey);
    text("选择观众牌", x + 22, y - 168, 22, paper);

    const archWindow = (w: number, h: number, topY: number) => {
      const hw = w / 2,
        botY = topY + h,
        shoulderY = topY + 34;
      g.beginPath();
      g.moveTo(-hw, botY);
      g.lineTo(-hw, shoulderY);
      g.quadraticCurveTo(-hw, topY + 6, 0, topY);
      g.quadraticCurveTo(hw, topY + 6, hw, shoulderY);
      g.lineTo(hw, botY);
      g.closePath();
    };

    for (const step of [1, -1] as const) {
      const isSpring = step === 1;
      const col = isSpring ? inks.green : inks.red;
      const deep = isSpring ? "#184235" : "#782818";
      const accent = isSpring ? "#49a078" : "#d96b43";
      sheet(
        x - 122 * step,
        y - 12,
        196,
        234,
        -step * 0.06,
        col,
        () => {
          // 压痕虚线内框
          g.save();
          g.strokeStyle = "#f7e2b544";
          g.lineWidth = 1;
          g.setLineDash([4, 4]);
          g.strokeRect(-86, -104, 172, 208);
          g.restore();

          // 卡片标题 + 两侧小菱形
          text(isSpring ? "折纸弹板" : "折纸沙坑", 0, -88, 19, "#fff4d9");
          for (const s of [-1, 1]) {
            path(
              [
                [s * 52, -88],
                [s * 56, -92],
                [s * 60, -88],
                [s * 56, -84],
              ],
              honey,
            );
          }

          // 阿拉伯尖拱镂空窗 + 纸艺微缩景
          g.save();
          archWindow(156, 118, -70);
          g.fillStyle = isSpring ? "#f8ebd0" : "#f4dfc2";
          g.fill();
          g.clip();

          // 天空渐变（兼容无 createLinearGradient 的测试 stub）
          const sky = g.createLinearGradient?.(0, -70, 0, 48);
          if (sky) {
            if (isSpring) {
              sky.addColorStop(0, "#d7efe2");
              sky.addColorStop(0.65, "#f7ebd0");
              sky.addColorStop(1, "#edd09c");
            } else {
              sky.addColorStop(0, "#f2c6a8");
              sky.addColorStop(0.6, "#f4dec1");
              sky.addColorStop(1, "#d9a273");
            }
            g.fillStyle = sky;
            g.fillRect(-80, -72, 160, 124);
          } else {
            rect(-80, -72, 160, 124, isSpring ? "#f0ecd6" : "#f2d6b8");
          }

          if (isSpring) {
            // 远景折纸沙丘
            path(
              [
                [-82, 50],
                [-34, 12],
                [18, 34],
                [64, 8],
                [82, 50],
              ],
              "#dfc08a",
            );
            path(
              [
                [-82, 50],
                [-14, 24],
                [42, 36],
                [82, 20],
                [82, 50],
              ],
              "#cda466",
            );
            // 两侧剪纸棕榈叶
            for (const s of [-1, 1]) {
              path(
                [
                  [s * 78, 48],
                  [s * 58, 14],
                  [s * 42, 18],
                  [s * 62, 48],
                ],
                "#2f7d63",
              );
              path(
                [
                  [s * 78, 30],
                  [s * 52, -2],
                  [s * 46, 8],
                  [s * 70, 36],
                ],
                "#419979",
              );
            }
            // 折扇弹力波纹
            g.strokeStyle = "#24614e55";
            g.lineWidth = 2;
            for (const rad of [42, 52]) {
              g.beginPath();
              g.arc(0, 6, rad, Math.PI * 1.18, Math.PI * 1.82);
              g.stroke();
            }
            // 上冲折纸小箭头
            path(
              [
                [0, -56],
                [-11, -43],
                [-4, -43],
                [0, -48],
                [4, -43],
                [11, -43],
              ],
              col,
            );
            // 金色星点
            for (const [sx, sy] of [
              [-40, -34],
              [42, -30],
            ]) {
              path(
                [
                  [sx, sy - 5],
                  [sx + 2, sy - 2],
                  [sx + 5, sy],
                  [sx + 2, sy + 2],
                  [sx, sy + 5],
                  [sx - 2, sy + 2],
                  [sx - 5, sy],
                  [sx - 2, sy - 2],
                ],
                honey,
              );
            }
          } else {
            // 沙坑同心折纸漏斗
            path(
              [
                [-82, 50],
                [-46, 14],
                [0, 34],
                [48, 12],
                [82, 50],
              ],
              "#d99b6c",
            );
            for (const [rx, ry, c] of [
              [60, 22, "#c67d52"],
              [42, 14, "#a65836"],
              [24, 8, "#782818"],
            ] as const) {
              g.beginPath();
              g.ellipse(0, 32, rx, ry, 0, 0, Math.PI * 2);
              g.fillStyle = c;
              g.fill();
            }
            // 两侧警示折纸小旗
            for (const s of [-1, 1]) {
              g.save();
              g.translate(s * 54, 16);
              g.rotate(s * 0.22);
              rect(-1, -30, 2.5, 44, ink);
              path(
                [
                  [0, -30],
                  [-s * 20, -22],
                  [0, -14],
                ],
                col,
              );
              g.restore();
            }
            // 下陷折纸箭头
            path(
              [
                [0, 44],
                [-11, 31],
                [-4, 31],
                [0, 36],
                [4, 31],
                [11, 31],
              ],
              "#ffe8c2",
            );
          }

          // 镂空窗内阴影（立体剪纸纵深感）
          g.strokeStyle = "#3a1e1044";
          g.lineWidth = 6;
          archWindow(156, 118, -70);
          g.stroke();
          g.restore();

          // 拱窗金色细描边
          g.save();
          g.strokeStyle = honey;
          g.lineWidth = 1.6;
          archWindow(156, 118, -70);
          g.stroke();
          g.restore();

          // 中央立体火漆/纸徽章（+1 / -1 复古衬线浮雕数字）
          g.save();
          g.shadowColor = "#2a140866";
          g.shadowBlur = 6;
          g.shadowOffsetY = 3;
          dot(0, -10, 32, deep);
          g.restore();
          dot(0, -11, 30, honey);
          dot(0, -11, 26, "#fff5db");
          g.save();
          g.strokeStyle = accent;
          g.lineWidth = 1.2;
          g.setLineDash([2.5, 2.5]);
          g.beginPath();
          g.arc(0, -11, 22.5, 0, Math.PI * 2);
          g.stroke();
          g.restore();

          // 手工排版符号 + 大号衬线数字（带轻微浮雕投影与高光）
          g.save();
          g.textAlign = "center";
          g.textBaseline = "middle";
          const serif = "Georgia, 'Songti SC', 'Times New Roman', serif";
          // 符号（+ / −）稍小上移
          g.font = "900 22px " + serif;
          g.fillStyle = "#e6cfa3";
          g.fillText(isSpring ? "+" : "−", -11, -10);
          g.fillStyle = accent;
          g.fillText(isSpring ? "+" : "−", -11, -12);
          // 数字 1 大号加粗，带双层浮雕感
          g.font = "900 38px " + serif;
          g.fillStyle = "#e6cfa3";
          g.fillText("1", 7, -7);
          g.fillStyle = deep;
          g.fillText("1", 6, -9);
          g.fillStyle = col;
          g.fillText("1", 6, -10.5);
          g.restore();

          // 底部规则说明区
          text(isSpring ? "沿行进方向多走一格" : "沿反方向退回一格", 0, 68, 14, "#fff4d9");
          // 叠放位置小标签
          g.save();
          g.fillStyle = deep;
          rrect(-58, 81, 116, 22, 11);
          g.fill();
          g.restore();
          text(isSpring ? "▲ 叠在最上方" : "▼ 放在最下方", 0, 92, 13, honey);
        },
        () => r.act({ type: "tile", step, space: r.space }),
      );
    }

    // 底部金币提示丝带
    g.save();
    g.fillStyle = "rgba(42, 24, 14, 0.72)";
    g.strokeStyle = "#efb54d66";
    g.lineWidth = 1.2;
    rrect(x - 118, y + 114, 236, 28, 14);
    g.fill();
    g.stroke();
    g.restore();
    dot(x - 94, y + 128, 8, honey);
    dot(x - 94, y + 128, 5, "#fff2c6");
    text("触发时，牌主获得 1 金币", x + 8, y + 128, 14, honey);

    pill("重新选格", x - 70, y + 154, 140, () => (r.menu = "tile"));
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
  text("最终预测  ·  " + r.displayName(r.state.turn), x, y - 190, 22);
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
