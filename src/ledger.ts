import { drawCamelThumb, drawTicketThumb } from "./cards";
import { avatar } from "./players";
import type { Race, Label } from "./race";
import type { Hit } from "./table";
import { colors } from "./rules/index";
import { camelInks, camelNames } from "./theme";

const ink = "#462d21",
  muted = "#805e43",
  rust = "#9c4128",
  teal = "#286451",
  cream = "#fff0cd";

export function drawLedger(
  g: CanvasRenderingContext2D,
  r: Race,
  W: number,
  H: number,
  label: Label,
  hit: Hit,
  fibre?: CanvasImageSource,
) {
  const history = r.menu === "history",
    s = r.state;
  const pages = Math.max(1, Math.ceil(r.history.length / 6));
  const entries = r.history
    .slice()
    .reverse()
    .slice(r.page * 6, r.page * 6 + 6);
  const count = history ? Math.max(1, entries.length) : s.players.length;
  const row = Math.min(history ? 62 : 51, 248 / count);
  const height = 154 + row * count,
    left = W / 2 - 323,
    top = (H - height) / 2;
  const accent = history ? teal : rust;
  function rect(x: number, y: number, w: number, h: number, color: string) {
    g.fillStyle = color;
    g.fillRect(x, y, w, h);
  }
  function circle(x: number, y: number, radius: number, color: string) {
    g.fillStyle = color;
    g.beginPath();
    g.arc(x, y, radius, 0, Math.PI * 2);
    g.fill();
  }
  function poly(points: number[][], color: string) {
    g.beginPath();
    points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.closePath();
    g.fillStyle = color;
    g.fill();
  }
  function tab(x: number, title: string, action: () => void, fill: string) {
    const y = height - 37;
    const points = [
      [x - 57, y - 19],
      [x + 50, y - 19],
      [x + 57, y - 12],
      [x + 57, y + 19],
      [x - 57, y + 19],
    ];
    poly(points, fill);
    poly(
      [
        [x + 49, y - 19],
        [x + 49, y - 11],
        [x + 57, y - 11],
      ],
      "#ffefc27a",
    );
    label(title, x, y, 16, fill === cream ? ink : cream, true);
    hit(
      points.map(([a, b]) => [left + a, top + b]),
      action,
    );
  }
  function die(x: number, y: number, color: string, n: number) {
    rect(x - 9, y - 7, 18, 18, "#5c3928");
    rect(x - 9, y - 9, 18, 18, color);
    for (let i = 0; i < n; i++) {
      const offset = (i - (n - 1) / 2) * 4.6;
      circle(x + offset, y - offset, 1.8, cream);
    }
  }
  g.save();
  rect(0, 0, W, H, "#29170eb0");
  g.translate(left, top);
  g.save();
  g.shadowBlur = 15;
  g.shadowOffsetY = 6;
  g.shadowColor = "#26120899";
  rect(0, 0, 646, height, "#f8e8c4");
  g.restore();
  if (fibre) {
    g.save();
    g.globalAlpha = 0.16;
    g.drawImage(fibre, 0, 0, 646, height);
    g.restore();
  }
  rect(0, 0, 646, 5, accent);
  poly(
    [
      [24, 3],
      [65, 3],
      [65, 59],
      [44, 50],
      [24, 59],
    ],
    accent,
  );
  if (history) {
    for (let i = 0; i < 3; i++)
      rect(34, 17 + i * 8, i === 2 ? 14 : 21, 2, cream);
  } else {
    for (let i = 0; i < 3; i++) {
      circle(41 + i * 3, 31 - i * 4, 10, "#a96020");
      circle(41 + i * 3, 29 - i * 4, 9, "#efb54d");
    }
    label("1", 47, 21, 13, ink, true);
  }
  label(history ? "操作记录" : "玩家资产", 81, 30, 23, ink);
  label(
    history ? "共 " + r.history.length + " 次行动" : "第 " + s.leg + " 赛段",
    214,
    32,
    15,
    muted,
  );
  if (history) label(r.page + 1 + " / " + pages, 583, 31, 16, teal, true);
  else {
    drawCamelThumb(g, "red", 528, 33, 0.48);
    drawCamelThumb(g, "yellow", 566, 33, 0.48);
    drawCamelThumb(g, "green", 604, 33, 0.48);
  }
  rect(21, 65, 604, 25, "#b8874930");
  const headers: [number, string][] = history
    ? [
        [63, "赛段"],
        [172, "玩家"],
        [410, "行动"],
      ]
    : [
        [108, "玩家"],
        [244, "金币"],
        [338, "掷骰次数"],
        [505, "赛段预测卡"],
      ];
  for (const [x, title] of headers) label(title, x, 78, 13, muted, true);
  for (let i = 0; i < count; i++) {
    const y = 90 + row * (i + 0.5);
    const entry = entries[i];
    if (history && !entry) {
      drawCamelThumb(g, "yellow", 236, y + 2, 0.52);
      label("等待首个行动", 269, y, 16, muted);
      break;
    }
    const seat = history ? entry.seat : i;
    const active = !history && seat === s.turn;
    if (active) {
      rect(21, y - row / 2, 604, row, "#e6ac4938");
      rect(21, y - row / 2, 4, row, rust);
    }
    rect(21, y + row / 2 - 1, 604, 1, "#ad815643");
    avatar(
      g,
      history ? 115 : 45,
      y,
      r.profiles[seat]?.avatar ?? seat,
      Math.min(15, row * 0.35),
      r.profiles[seat]?.avatarUrl,
    );
    label(r.displayName(seat), history ? 139 : 69, y, 15, ink);
    if (history) {
      label(String(entry.leg).padStart(2, "0"), 63, y, 17, teal, true);
      const text = entry.text;
      const color = colors.find(
        (c) =>
          text.includes(camelNames[c] + "骆驼") ||
          text.includes(camelNames[c] + "色"),
      );
      const steps = text.match(/(\d) 步/);
      if (steps)
        die(258, y, color ? camelInks[color] : "#716961", Number(steps[1]));
      else if (color) drawCamelThumb(g, color, 258, y + 2, 0.39);
      else if (text.includes("密封")) {
        rect(245, y - 8, 26, 17, "#655276");
        poly(
          [
            [245, y - 8],
            [271, y - 8],
            [258, y + 2],
          ],
          "#ab91ad",
        );
        circle(258, y + 2, 3.5, rust);
      } else {
        const plus = text.includes("弹板");
        label(plus ? "+1" : "−1", 258, y, 18, plus ? teal : rust, true);
      }
      g.font = "bold 14px sans-serif";
      g.fillStyle = ink;
      g.textAlign = "left";
      g.textBaseline = "middle";
      g.fillText(text, 282, y, 334);
    } else {
      const player = s.players[seat];
      if (active) label("行动", 185, y, 12, rust, true);
      circle(229, y + 1, 10, "#ad6a29");
      circle(229, y - 1, 9, "#efb444");
      circle(229, y - 1, 6, "#ffe19a");
      label(String(player.coins), 246, y, 17, ink);
      die(321, y, teal, 3);
      label(String(player.rolls), 340, y, 16, ink);
      const cards = player.tickets;
      if (!cards.length) label("—", 505, y, 16, "#ae9069", true);
      const h = Math.min(44, row - 4),
        spacing = Math.min(h * 0.74 + 4, 198 / Math.max(1, cards.length - 1));
      cards.forEach(({ color, value }, j) =>
        drawTicketThumb(
          g,
          color,
          value,
          505 + (j - (cards.length - 1) / 2) * spacing,
          y,
          h,
          ((j % 3) - 1) * 0.046,
          label,
        ),
      );
    }
  }
  tab(
    323,
    "返回",
    () => {
      r.menu = history ? r.historyReturn : "main";
    },
    accent,
  );
  if (history) {
    if (r.page > 0) tab(84, "较新", () => r.page--, cream);
    if (r.page + 1 < pages) tab(562, "更早", () => r.page++, cream);
  } else {
    tab(
      84,
      "操作记录",
      () => {
        r.page = 0;
        r.historyReturn = "players";
        r.menu = "history";
      },
      teal,
    );
    tab(
      562,
      "退出本局",
      () => {
        r.menu = "quit";
      },
      cream,
    );
  }
  g.restore();
}
