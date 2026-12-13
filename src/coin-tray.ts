import { avatar } from "./players";
import type { Race } from "./race";
import type { Hit } from "./table";

const serif = "Georgia, 'Songti SC', 'Noto Serif CJK SC', serif";
const maxVisibleFives = 8;

export function coinStacks(coins: number) {
  const safe = Math.max(0, Math.floor(coins));
  const fives = Math.floor(safe / 5);
  const ones = safe % 5;
  return { fives, ones, visibleFives: Math.min(fives, maxVisibleFives) };
}

export function coinDisplaySeat(race: Race) {
  const mine = !!race.remote;
  const seat = race.remote
    ? race.remote.seat
    : race.moving
      ? race.before.turn
      : race.state.turn;
  const coins = race.state.players[seat]?.coins ?? 0;
  return { seat, coins, mine };
}

function ovalPath(
  g: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
) {
  g.save();
  g.translate(cx, cy);
  g.scale(rx, ry);
  g.beginPath();
  g.arc(0, 0, 1, 0, Math.PI * 2);
  g.restore();
}

function drawSlot(
  g: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
) {
  g.save();
  ovalPath(g, cx, cy, rx, ry);
  g.fillStyle = "#e8d2a2";
  g.fill();
  g.setLineDash([3, 2.5]);
  g.strokeStyle = "#b99568";
  g.lineWidth = 1;
  g.stroke();
  g.restore();
}

function drawStack(
  g: CanvasRenderingContext2D,
  cx: number,
  baseY: number,
  count: number,
  rx: number,
  ry: number,
  step: number,
  faceColor: string,
  sideColor: string,
  ringColor: string,
  inkColor: string,
  mark: "5" | "1",
) {
  if (count <= 0) {
    drawSlot(g, cx, baseY + 1, rx * 0.92, ry * 0.92);
    return;
  }
  const rim = mark === "5" ? 3.2 : 2.6;
  ovalPath(g, cx + 1.5, baseY + rim + 1.6, rx * 1.02, ry * 0.95);
  g.fillStyle = "#76553940";
  g.fill();

  for (let k = 0; k < count; k++) {
    const cy = baseY - k * step;
    ovalPath(g, cx, cy + rim, rx, ry);
    g.fillStyle = sideColor;
    g.fill();
    g.fillStyle = sideColor;
    g.fillRect(cx - rx, cy, rx * 2, rim);
    g.strokeStyle = "#6c3f18";
    g.lineWidth = 0.7;
    g.beginPath();
    g.moveTo(cx - rx, cy);
    g.lineTo(cx - rx, cy + rim);
    g.moveTo(cx + rx, cy);
    g.lineTo(cx + rx, cy + rim);
    g.stroke();

    ovalPath(g, cx, cy, rx, ry);
    g.fillStyle = faceColor;
    g.fill();
    g.strokeStyle = "#78481c";
    g.lineWidth = 0.85;
    g.stroke();

    if (k === count - 1) {
      g.save();
      ovalPath(g, cx, cy, rx * 0.78, ry * 0.74);
      g.strokeStyle = ringColor;
      g.lineWidth = 1;
      g.stroke();

      g.beginPath();
      g.moveTo(cx - rx * 0.72, cy - ry * 0.2);
      g.lineTo(cx + rx * 0.12, cy - ry * 0.76);
      g.lineTo(cx + rx * 0.52, cy - ry * 0.15);
      g.closePath();
      g.fillStyle = "#ffffff28";
      g.fill();

      g.translate(cx, cy + 0.4);
      g.scale(1, 0.74);
      g.font = `bold ${mark === "5" ? 13 : 11}px ${serif}`;
      g.fillStyle = inkColor;
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText(mark, 0, 0);
      g.restore();
    }
  }
}

export function drawCoinTray(
  g: CanvasRenderingContext2D,
  left: number,
  bottom: number,
  race: Race,
  hit?: Hit,
  openPlayers?: () => void,
  fibre?: CanvasImageSource,
) {
  const { seat, coins, mine } = coinDisplaySeat(race);
  const { visibleFives, ones } = coinStacks(coins);

  const w = 80,
    h = 24,
    cx = left + w,
    cy = bottom - 43,
    angle = -0.022;
  const outline = [
    [-w, -h + 2],
    [w - 9, -h],
    [w, -h + 8],
    [w - 1, h - 1],
    [-w + 2, h],
  ];

  function polygon(points: number[][], color: string) {
    g.beginPath();
    points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.closePath();
    g.fillStyle = color;
    g.fill();
  }

  g.save();
  g.translate(cx, cy);
  g.rotate(angle);
  g.translate(1, 2);
  polygon(outline, "#765539");
  g.translate(-1, -2);
  polygon(outline, "#f8e7bd");
  if (fibre) {
    g.save();
    g.clip();
    g.globalAlpha = 0.13;
    g.drawImage(fibre, -w, -h, w * 2, h * 2);
    g.restore();
  }

  // Inner embossed tray border
  g.strokeStyle = "#caa77788";
  g.lineWidth = 1;
  g.strokeRect(-w + 4, -h + 4, w * 2 - 11, h * 2 - 8);

  // Folded top-right paper corner
  polygon(
    [
      [w - 9, -h],
      [w, -h + 8],
      [w - 10, -h + 9],
    ],
    "#caa777",
  );

  // Coin stacks: 5-denomination (gold, left) and 1-denomination (bronze, right)
  drawStack(
    g,
    -47,
    10,
    visibleFives,
    16,
    8.2,
    2.8,
    "#e5a632",
    "#b5711d",
    "#fff0bd",
    "#5c3310",
    "5",
  );
  drawStack(
    g,
    -11,
    10,
    ones,
    12.5,
    6.6,
    2.6,
    "#d49b6a",
    "#915a34",
    "#fae5be",
    "#4c2a14",
    "1",
  );

  // Subtle seam between coin piles and numeric readout
  g.fillStyle = "#bfa07999";
  for (let y = -16; y <= 14; y += 5) g.fillRect(10, y, 1, 2.5);

  // Total coin readout
  g.font = `bold ${coins >= 100 ? 20 : 23}px ${serif}`;
  g.fillStyle = "#493523";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(String(coins), 43, -4);

  // Ownership subtitle
  const ownerText = mine ? "我的金币" : race.displayName(seat);
  g.font = "bold 11px sans-serif";
  g.fillStyle = "#715b41";
  g.textBaseline = "middle";
  if (mine) {
    g.textAlign = "center";
    g.fillText(ownerText, 43, 13);
  } else {
    const labelWidth = Math.min(46, g.measureText(ownerText).width);
    const startX = 43 - (labelWidth + 13) / 2;
    avatar(
      g,
      startX + 5,
      13,
      race.profiles[seat]?.avatar ?? seat,
      5.2,
      race.profiles[seat]?.avatarUrl,
    );
    g.textAlign = "left";
    g.fillText(ownerText, startX + 13, 13, 46);
  }

  g.restore();

  if (hit && openPlayers) {
    const c = Math.cos(angle),
      s = Math.sin(angle);
    hit(
      outline.map(([a, b]) => [cx + a * c - b * s, cy + a * s + b * c]),
      openPlayers,
    );
  }
}
