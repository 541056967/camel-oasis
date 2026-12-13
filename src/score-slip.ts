import { drawCamelThumb } from "./cards";
import { avatar } from "./players";
import { rank, type Game } from "./rules/index";
import type { Race } from "./race";
import { camelInks as inks } from "./theme";

type Die = Game["dice"][number];

export function drawScoreSlip(
  g: CanvasRenderingContext2D,
  left: number,
  race: Race,
  fibre?: CanvasImageSource,
) {
  const s = race.state;
  const rolled = s.rolled ?? [];
  const ink = "#493523",
    muted = "#715b41",
    red = "#96452d";
  const width = 284,
    height = 85,
    seam = 47;
  g.save();
  g.translate(left, 12);

  // Small notches bracket the tear line between the numbered stub and the score.
  g.beginPath();
  const edge = [
    [0, 2],
    [seam - 3, 1],
    [seam, 4],
    [seam + 3, 1],
    [width - 4, 0],
    [width, 3],
    [width - 1, height - 2],
    [seam + 3, height],
    [seam, height - 3],
    [seam - 3, height],
    [1, height - 1],
  ];
  edge.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.closePath();
  g.shadowColor = "#62412370";
  g.shadowOffsetY = 1.7;
  g.shadowBlur = 2;
  g.fillStyle = "#f7e7bf";
  g.fill();
  g.shadowColor = "transparent";
  g.clip();
  g.fillStyle = red;
  g.fillRect(0, 0, seam, height);
  if (fibre) {
    g.save();
    g.globalAlpha = 0.14;
    g.drawImage(fibre, 0, 0, width, height);
    g.restore();
  }
  g.fillStyle = "#ab8960";
  for (let y = 6; y < height - 3; y += 6) g.fillRect(seam + 0.5, y, 1, 2.5);

  function text(
    value: string,
    x: number,
    y: number,
    font: string,
    color = ink,
    align: CanvasTextAlign = "left",
    maxWidth = width,
  ) {
    g.font = font;
    g.fillStyle = color;
    g.textAlign = align;
    g.textBaseline = "middle";
    g.fillText(value, x, y, maxWidth);
  }
  const uiFont = "sans-serif";
  text("赛段", 23, 18, "bold 13px " + uiFont, "#ffedc8", "center");
  text(
    String(s.leg).padStart(2, "0"),
    23,
    48,
    "bold 29px " + uiFont,
    "#fff0ce",
    "center",
  );
  g.fillStyle = "#e7bb90";
  g.fillRect(14, 68, 19, 1);

  const player = race.moving ? race.before.turn : s.turn;
  avatar(
    g,
    66,
    17,
    race.profiles[player]?.avatar ?? player,
    9,
    race.profiles[player]?.avatarUrl,
  );
  const turn = race.moving
    ? race.displayName(player) + " 行动中"
    : race.remote?.seat === player
      ? "轮到你"
      : race.displayName(player) + " 行动";
  text(turn, 81, 18, "bold 16px " + uiFont, ink, "left", race.secondsLeft === undefined ? 190 : 140);
  const seconds = race.secondsLeft;
  if (seconds !== undefined)
    text(
      seconds + " 秒",
      width - 11,
      18,
      "bold 13px " + uiFont,
      seconds <= 10 ? red : muted,
      "right",
    );
  g.fillStyle = "#bfa079";
  g.fillRect(57, 32, width - 67, 1);

  function die(x: number, c: Die, steps?: number) {
    const color = c === "grey" ? "#6e6a70" : inks[c];
    g.fillStyle = color;
    g.fillRect(x, 39, 15, 15);
    if (steps === undefined) {
      g.fillStyle = "#ffffff50";
      g.fillRect(x + 2, 41, 10, 1);
      return;
    }
    g.fillStyle = "#fff4d8";
    for (let j = 0; j < steps; j++) {
      const d = (j - (steps - 1) / 2) * (steps === 2 ? 5 : 3.5);
      g.beginPath();
      g.arc(x + 7.5 + d, 46.5 - d, 1.65, 0, Math.PI * 2);
      g.fill();
    }
  }
  text("待掷", 58, 47, "12px sans-serif", muted);
  let x = 94;
  for (const c of s.dice) {
    die(x, c);
    x += 20;
  }
  if (rolled.length) {
    text("已掷", x + 3, 47, "12px sans-serif", muted);
    x += 35;
    for (const d of rolled) {
      die(x, d.die, d.steps);
      x += 20;
    }
  }

  text("排名", 58, 70, "12px sans-serif", muted);
  rank(s).forEach((c, i) => {
    drawCamelThumb(g, c, 101 + i * 38, 71, 0.36);
    if (i < 4) {
      g.fillStyle = "#b99a72";
      g.fillRect(119 + i * 38, 70, 2, 1.5);
    }
  });
  g.restore();
}
