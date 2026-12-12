import type { Button, Label } from "./race";
import type { Hit } from "./table";
import { drawCamelThumb } from "./cards";

export function roomPaper(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  label: Label,
  hit: Hit,
  fibre: CanvasImageSource | undefined,
  code?: string,
) {
  const ink = "#58341f",
    cream = "#fff1cf",
    rust = "#a63f26",
    green = "#276251";
  function polygon(points: number[][], color: string) {
    g.beginPath();
    points.forEach(([a, b], i) => (i ? g.lineTo(a, b) : g.moveTo(a, b)));
    g.closePath();
    g.fillStyle = color;
    g.fill();
  }
  function slip(
    a: number,
    b: number,
    w: number,
    h: number,
    color: string,
    fold = 7,
  ) {
    g.save();
    g.translate(a, b);
    g.shadowColor = "#5d361b55";
    g.shadowBlur = 4;
    g.shadowOffsetY = 3;
    polygon(
      [
        [0, 0],
        [w - fold, 0],
        [w, fold],
        [w, h],
        [0, h],
      ],
      color,
    );
    g.shadowColor = "transparent";
    if (fibre) {
      g.save();
      g.clip();
      g.globalAlpha = 0.13;
      g.drawImage(fibre, 0, 0, w, h);
      g.restore();
    }
    polygon(
      [
        [w - fold, 0],
        [w, fold],
        [w - fold, fold],
      ],
      "#e2ad70",
    );
    g.restore();
  }
  g.save();
  g.translate(x, y);
  g.fillStyle = "#29180f88";
  g.fillRect(-x, -y, g.canvas.width * 2, 2 * y);
  g.save();
  g.rotate(-0.013);
  slip(-288, -165, 576, 363, "#ae7446", 18);
  g.restore();
  slip(-288, -170, 576, 365, "#f7e4bc", 19);
  g.strokeStyle = "#bc8c54";
  g.lineWidth = 1;
  g.strokeRect(-278, -160, 556, 345);
  const half = code ? 120 : 92;
  for (const side of [-1, 1]) {
    g.save();
    g.scale(side, 1);
    polygon(
      [
        [half - 6, -179],
        [half + 37, -179],
        [half + 24, -160],
        [half + 37, -143],
        [half - 8, -143],
      ],
      "#80351f",
    );
    polygon(
      [
        [half - 8, -143],
        [half, -150],
        [half, -166],
      ],
      "#5c2619",
    );
    g.restore();
  }
  slip(-half, -193, half * 2, 44, rust, 0);
  label(code ? "房间 " + code : "好友房", 0, -171, 24, cream, true);
  if (!code) {
    for (const side of [-1, 1]) {
      g.save();
      g.scale(side, 1);
      drawCamelThumb(g, side === 1 ? "green" : "red", 217, -117, 0.68);
      g.restore();
    }
  }
  g.restore();
  const button: Button = (title, a, b, w, fn, main) => {
    const number = /^\d$/.test(title);
    const primary = title === "加入房间" || title === "开局";
    const color = number ? cream : primary ? rust : main ? green : "#ebd3a4";
    slip(a, b, w, 42, color, number ? 5 : 9);
    if (number) {
      g.strokeStyle = "#d7b783";
      g.strokeRect(a + 4, b + 4, w - 8, 34);
    }
    label(title, a + w / 2, b + 21, number ? 22 : 16, main ? cream : ink, true);
    hit(
      [
        [a, b],
        [a + w, b],
        [a + w, b + 42],
        [a, b + 42],
      ],
      fn,
    );
  };
  function slots(digits: string) {
    label("输入六位房间号", x, y - 121, 16, ink, true);
    for (let i = 0; i < 6; i++) {
      const a = x + (i - 2.5) * 46;
      g.fillStyle = "#e6cda0";
      g.fillRect(a - 19, y - 100, 38, 41);
      g.fillStyle = i === digits.length ? rust : "#bd935c";
      g.fillRect(a - 19, y - 62, 38, i === digits.length ? 3 : 1);
      if (digits[i]) label(digits[i], a, y - 80, 24, ink, true);
    }
  }
  return { button, slots };
}
