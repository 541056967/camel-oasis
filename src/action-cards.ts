import type { Hit } from "./table";
import type { Label } from "./race";

const titles = ["掷骰", "赛段预测", "观众牌", "最终预测"];
const inks = ["#a7472b", "#336556", "#a76135", "#59507b"];
const angles = [-0.032, 0.017, -0.022, 0.029];

export function drawActionCards(
  g: CanvasRenderingContext2D,
  right: number,
  bottom: number,
  spacing: number,
  label: Label,
  hit: Hit,
  actions: (() => void)[],
  fibre?: CanvasImageSource,
) {
  function polygon(points: number[][], color: string) {
    g.beginPath();
    points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.closePath();
    g.fillStyle = color;
    g.fill();
  }
  titles.forEach((title, i) => {
    const x = right - (3.5 - i) * spacing,
      y = bottom - 43;
    const w = (spacing - 8) / 2,
      h = 24,
      angle = angles[i];
    const outline = [
      [-w, -h + 2],
      [w - 9, -h],
      [w, -h + 8],
      [w - 1, h - 1],
      [-w + 2, h],
    ];
    g.save();
    g.translate(x, y);
    g.rotate(angle);
    g.translate(1, 2);
    polygon(outline, "#765539");
    g.translate(-1, -2);
    polygon(outline, i === 0 ? "#f1c595" : "#f8e7bd");
    if (fibre) {
      g.save();
      g.clip();
      g.globalAlpha = 0.13;
      g.drawImage(fibre, -w, -h, w * 2, h * 2);
      g.restore();
    }
    polygon(
      [
        [w - 9, -h],
        [w, -h + 8],
        [w - 10, -h + 9],
      ],
      "#caa777",
    );
    const emblem = inks[i];
    g.save();
    g.translate(-w + 17, 0);
    const scale = Math.min(1, spacing / 102);
    g.scale(scale, scale);
    if (i === 0) {
      polygon(
        [
          [-12, 9],
          [1, -11],
          [12, 9],
        ],
        emblem,
      );
      polygon(
        [
          [1, -11],
          [4, 8],
          [12, 9],
        ],
        "#763a26",
      );
      polygon(
        [
          [-12, 9],
          [4, 8],
          [12, 9],
          [-5, 12],
        ],
        "#c48745",
      );
    } else if (i === 1) {
      polygon(
        [
          [-11, -6],
          [6, -11],
          [10, 7],
          [-7, 12],
        ],
        emblem,
      );
      polygon(
        [
          [-7, -8],
          [10, -6],
          [8, 11],
          [-9, 9],
        ],
        "#427e6c",
      );
      polygon(
        [
          [-5, 3],
          [-1, -3],
          [2, 1],
          [5, -2],
          [4, 5],
        ],
        "#f9e7b3",
      );
    } else if (i === 2) {
      polygon(
        [
          [-12, 9],
          [-5, -7],
          [1, 8],
        ],
        "#bd8255",
      );
      polygon(
        [
          [-5, -7],
          [2, -4],
          [1, 8],
        ],
        "#75472e",
      );
      polygon(
        [
          [1, 8],
          [7, -8],
          [13, 9],
        ],
        emblem,
      );
    } else {
      polygon(
        [
          [-11, -7],
          [8, -10],
          [11, 7],
          [-8, 11],
        ],
        emblem,
      );
      polygon(
        [
          [-11, -7],
          [0, 1],
          [8, -10],
        ],
        "#9785ac",
      );
      g.fillStyle = "#e9c16b";
      g.beginPath();
      g.arc(0, 1, 2.5, 0, Math.PI * 2);
      g.fill();
    }
    g.restore();
    label(title, 12, 1, Math.min(16, (spacing - 39) / 4), "#402b20", true);
    g.restore();
    const c = Math.cos(angle),
      s = Math.sin(angle);
    hit(
      outline.map(([a, b]) => [x + a * c - b * s, y + a * s + b * c]),
      actions[i],
    );
  });
}
