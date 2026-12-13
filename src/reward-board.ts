import { drawPaperButton } from "./prompts";
import type { Label } from "./race";
import type { Hit } from "./table";

const payouts = [8, 5, 3, 2, 1];
const ranks = ["第一个", "第二个", "第三个", "第四个", "第五起"];

export function rewardBoard(
  g: CanvasRenderingContext2D,
  cx: number,
  top: number,
  choice: number,
  choose: (value: number) => void,
  label: Label,
  hit: Hit,
  fibre?: CanvasImageSource,
) {
  g.save();
  g.translate(cx, top);
  function paper(color: string, ...pts: number[][]) {
    g.beginPath();
    pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.closePath();
    g.fillStyle = color;
    g.fill();
  }
  const teal = "#25594e",
    rust = "#9e4026";
  paper("#79532e66", [-161, 5], [164, 2], [162, 211], [-159, 213]);
  paper("#f5deb1", [-163, 0], [163, 0], [161, 208], [-162, 210]);
  g.save();
  g.beginPath();
  g.rect(-160, 3, 320, 202);
  g.clip();
  paper(
    "#eec687",
    [-163, 85],
    [-103, 45],
    [-20, 88],
    [85, 42],
    [163, 71],
    [163, 145],
    [-163, 145],
  );
  paper(
    "#dba35c",
    [-163, 62],
    [-85, 90],
    [25, 64],
    [163, 98],
    [163, 142],
    [-163, 142],
  );
  paper(
    "#ba743e",
    [-163, 105],
    [-55, 86],
    [56, 102],
    [163, 79],
    [163, 144],
    [-163, 144],
  );
  if (fibre) {
    g.globalAlpha = 0.16;
    g.drawImage(fibre, -163, 0, 326, 210);
  }
  g.restore();
  g.strokeStyle = "#b9844c";
  g.lineWidth = 1;
  g.strokeRect(-159, 4, 318, 200);
  for (const dir of [-1, 1]) {
    g.save();
    g.scale(dir, 1);
    paper("#86361e", [54, 14], [99, 14], [91, 24], [99, 34], [54, 34]);
    paper("#5d2719", [68, 29], [68, 34], [53, 29]);
    for (const x of [113, 127, 141]) {
      const d = x === 127 ? 5 : 2.5;
      paper("#b46b33", [x - d, 22], [x, 22 - d], [x + d, 22], [x, 22 + d]);
    }
    g.restore();
  }
  paper(rust, [-68, 6], [68, 6], [68, 30], [-68, 30]);
  label("猜对顺序", 0, 18, 15, "#fff1cd", true);
  payouts.forEach((amount, i) => {
    const x = (i - 2) * 61,
      selected = choice === i + 1;
    g.save();
    g.translate(x, 0);
    if (selected)
      paper(teal, [-28, 37], [28, 37], [28, 138], [0, 145], [-28, 138]);
    g.fillStyle = "#60391c55";
    g.beginPath();
    g.ellipse(2, 106, 24, 6, 0, 0, Math.PI * 2);
    g.fill();
    const lift = selected ? 5 : 0;
    for (let k = 0; k < amount; k++) {
      const y = 99 - k * 4 - lift;
      const dx = Math.sin(i * 4 + k * 2) * 1.5;
      g.beginPath();
      g.ellipse(dx, y + 3, 21, 7, 0, 0, Math.PI * 2);
      g.fillStyle = "#99541e";
      g.fill();
      g.fillStyle = "#f2af37";
      g.fillRect(dx - 20, y, 40, 3);
      for (let j = -16; j <= 16; j += 5) {
        g.fillStyle = "#bd7229";
        g.fillRect(dx + j, y + 4, 1, 4);
      }
      g.beginPath();
      g.ellipse(dx, y, 21, 7, 0, 0, Math.PI * 2);
      g.fillStyle = "#ffe085";
      g.fill();
      g.strokeStyle = "#a76621";
      g.stroke();
    }
    const cy = 83 - (amount - 1) * 3 - lift;
    function disk(y: number, r: number, color: string) {
      g.beginPath();
      g.arc(0, y, r, 0, Math.PI * 2);
      g.fillStyle = color;
      g.fill();
    }
    disk(cy + 3, 20, "#8b4b1c");
    disk(cy, 20, "#b87124");
    disk(cy, 19, "#ffdf7a");
    disk(cy, 16, "#cf842c");
    disk(cy + 1, 15, "#f8bd46");
    g.beginPath();
    g.arc(0, cy, 18, 3.55, 5.68);
    g.strokeStyle = "#fff4b5";
    g.lineWidth = 2;
    g.stroke();
    g.lineWidth = 1;
    label("+" + amount, 0, cy + 2, 17, "#ffdf83", true);
    label("+" + amount, 0, cy + 1, 17, "#663313", true);
    paper(
      selected ? "#fff1ca" : "#f9e6bb",
      [-27, 114],
      [27, 113],
      [26, 135],
      [-26, 136],
    );
    label(ranks[i], 0, 125, 13, selected ? teal : "#663c23", true);
    g.restore();
    hit(
      [
        [cx + x - 29, top + 35],
        [cx + x + 29, top + 35],
        [cx + x + 29, top + 143],
        [cx + x - 29, top + 143],
      ],
      () => choose(i + 1),
    );
  });
  const message =
    choice === 6
      ? "猜错扣 1 币，最低扣到 0 币"
      : choice === 0
        ? "点选金币堆，试试不同顺序"
        : (choice === 5 ? "第五个及以后" : ranks[choice - 1]) +
          "猜对，赚 " +
          payouts[choice - 1] +
          " 币";
  label(message, 0, 156, 15, choice === 6 ? rust : teal, true);
  g.restore();
  hit(
    drawPaperButton(
      g,
      "猜错",
      cx - 124,
      top + 169,
      110,
      choice === 6,
      fibre,
      32,
    ),
    () => choose(6),
  );
  hit(
    drawPaperButton(g, "重置", cx + 14, top + 169, 110, false, fibre, 32),
    () => choose(0),
  );
}
