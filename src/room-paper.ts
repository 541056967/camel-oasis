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
  bannerTitle?: string,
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
  const titleText = code ? "房间 " + code : bannerTitle || "好友房";
  const half = code ? 120 : bannerTitle ? 104 : 92;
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
  label(titleText, 0, -171, 24, cream, true);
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
    const primary = title === "加入房间" || title === "开局" || title === "确认加入";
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
  function modeCard(
    cx: number,
    cy: number,
    w: number,
    h: number,
    title: string,
    subtitle: string,
    accent: string,
    kind: "create" | "join",
    fn: () => void,
  ) {
    const hw = w / 2,
      hh = h / 2;
    slip(cx - hw, cy - hh, w, h, cream, 14);
    g.save();
    g.translate(cx, cy);
    g.strokeStyle = "#d7b37a";
    g.lineWidth = 1;
    g.strokeRect(-hw + 7, -hh + 7, w - 14, h - 14);
    // 顶部色带
    g.fillStyle = accent;
    g.fillRect(-hw + 7, -hh + 7, w - 24, 6);
    // 折纸插画徽标
    g.save();
    g.translate(0, -32);
    if (kind === "create") {
      // 折纸帐篷 / 营地旗帜
      polygon([[-36, 20], [0, -24], [36, 20]], accent);
      polygon([[0, -24], [10, 20], [36, 20]], "#184639");
      polygon([[-12, 20], [0, -1], [12, 20]], "#f6e0b3");
      polygon([[0, -24], [0, -36], [18, -30], [0, -24]], "#e9a544");
      g.fillStyle = ink;
      g.fillRect(-1, -36, 2, 14);
    } else {
      // 折纸邀请信封 + 钥匙扣
      polygon([[-34, -14], [0, -32], [34, -14], [34, 18], [-34, 18]], "#dfb06a");
      g.fillStyle = "#fff6de";
      g.fillRect(-26, -22, 52, 30);
      drawCamelThumb(g, "red", 0, -9, 0.52);
      polygon([[-34, -14], [0, 4], [34, -14], [34, 20], [-34, 20]], accent);
      polygon([[-34, 20], [0, -1], [34, 20]], "#c45839");
      g.beginPath();
      g.arc(0, 4, 8, 0, Math.PI * 2);
      g.fillStyle = "#f2c16b";
      g.fill();
    }
    g.restore();
    label(title, 0, 22, 22, ink, true);
    label(subtitle, 0, 48, 14, "#7a5335", true);
    // 底部操作条
    const bw = 112,
      bh = 30;
    polygon(
      [
        [-bw / 2, 68],
        [bw / 2 - 7, 68],
        [bw / 2, 75],
        [bw / 2, 68 + bh],
        [-bw / 2, 68 + bh],
      ],
      accent,
    );
    label(kind === "create" ? "立即创建" : "输入房号", 0, 68 + bh / 2, 14.5, cream, true);
    g.restore();
    hit(
      [
        [cx - hw, cy - hh],
        [cx + hw, cy - hh],
        [cx + hw, cy + hh],
        [cx - hw, cy + hh],
      ],
      fn,
    );
  }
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
  return { button, slots, modeCard };
}
