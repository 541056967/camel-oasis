const uiFont = "sans-serif";
const cream = "#f7e7bf";
const parchment = "#fff3d4";
const ink = "#43261b";
const honey = "#efb54d";
const warmGold = "#ffe39a";

function measure(
  g: CanvasRenderingContext2D,
  text: string,
  size: number,
  font: string,
) {
  g.font = font;
  const w = g.measureText?.(text)?.width;
  if (typeof w === "number" && Number.isFinite(w) && w > 0) return w;
  let est = 0;
  for (const ch of text) est += ch.charCodeAt(0) > 127 ? size * 0.98 : size * 0.56;
  return est;
}

function cutPaper(
  g: CanvasRenderingContext2D, x: number, y: number,
  w: number, h: number, cut: number,
) {
  const c = Math.min(cut, 5);
  g.beginPath();
  g.moveTo(x + c, y);
  g.lineTo(x + w - c, y);
  g.lineTo(x + w, y + c);
  g.lineTo(x + w, y + h - c);
  g.lineTo(x + w - c, y + h);
  g.lineTo(x + c, y + h);
  g.lineTo(x, y + h - c);
  g.lineTo(x, y + c);
  g.closePath();
}

const buttonIcons: Record<string, CornerButtonIcon> = {
  规则: "book", 新手教学: "book", 规则手册: "book", 记录: "book", 操作记录: "book",
  上一页: "back", 返回: "back", 返回排名: "back", 返回大厅: "back", 较新: "back",
  下一页: "next", 下一赛段: "next", 开始比赛: "next", 更早: "next", 跳过入场: "next",
  关闭: "close", 取消: "close", 退出本局: "close", 读完了: "check", 准备: "check",
  掷骰叠放: "die", 疯狂骆驼: "reverse", 观众牌: "tile", 赛段预测: "card", 最终预测: "flag",
  "红骰 2 点": "die", "蓝骰 2 点": "die", "灰骰 · 白 2 点": "die",
  好友房: "players", 换头像: "players", 查看手牌: "card", 预测揭牌: "card",
};

export function drawPaperButton(
  g: CanvasRenderingContext2D, text: string, x: number, y: number,
  width: number, main = false, fibre?: CanvasImageSource, height = 42,
) {
  const icon = buttonIcons[text] ?? "none";
  return drawCornerButton(g, x, y, width, height, text, icon, {
    fibre, active: main, angle: width > 100 ? -0.009 : 0.009,
    size: /^\d$/.test(text) ? 21 : height === 38 ? 15 : 16,
  });
}

function poly(
  g: CanvasRenderingContext2D,
  pts: [number, number][],
  fill: string,
  stroke?: string,
  lineWidth = 1.2,
) {
  g.beginPath();
  pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.closePath();
  g.fillStyle = fill;
  g.fill();
  if (stroke) {
    g.strokeStyle = stroke;
    g.lineWidth = lineWidth;
    g.stroke();
  }
}

function diamond(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  fill: string,
) {
  poly(
    g,
    [
      [x, y - r],
      [x + r, y],
      [x, y + r],
      [x - r, y],
    ],
    fill,
  );
}

export type BannerEmblem = "pyramid" | "tickets" | "tile" | "seal";

function drawEmblem(
  g: CanvasRenderingContext2D,
  kind: BannerEmblem,
  x: number,
  y: number,
  accent: string,
) {
  g.save();
  g.translate(x, y);
  if (kind === "pyramid") {
    poly(g, [[-9, 7], [0, -8], [9, 7]], "#edb352");
    poly(g, [[0, -8], [3, 7], [9, 7]], "#ba622a");
    poly(g, [[-3, -3], [0, -8], [3, -3]], "#fff2ba");
  } else if (kind === "tickets") {
    poly(g, [[-8, -5], [5, -8], [8, 5], [-5, 8]], "#256150");
    poly(g, [[-5, -6], [8, -4], [6, 8], [-7, 6]], "#3b806b", cream, 0.9);
    diamond(g, 1, 1, 3, honey);
  } else if (kind === "tile") {
    poly(g, [[-9, 7], [-3, -6], [2, 6]], "#49a078");
    poly(g, [[1, 6], [6, -7], [10, 7]], "#c95a35");
  } else {
    poly(g, [[-9, -6], [9, -6], [9, 6], [-9, 6]], accent, cream, 0.9);
    poly(g, [[-9, -6], [0, 1], [9, -6]], "#ffffff28");
    g.beginPath();
    g.arc(0, 1, 3.3, 0, Math.PI * 2);
    g.fillStyle = "#c44525";
    g.fill();
    g.beginPath();
    g.arc(0, 1, 1.5, 0, Math.PI * 2);
    g.fillStyle = honey;
    g.fill();
  }
  g.restore();
}

/**
 * 纸艺燕尾横幅：用于四个行动弹窗的顶部主标题，支持左侧微徽标与内置火漆/纸签徽章。
 */
export function drawTitleBanner(
  g: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  title: string,
  opts: {
    badge?: string;
    badgeColor?: string;
    badgeSide?: "left" | "right";
    emblem?: BannerEmblem;
    accent?: string;
    light?: boolean;
    fibre?: CanvasImageSource;
  } = {},
) {
  const {
    badge,
    badgeColor = "#9e3b24",
    badgeSide = "right",
    emblem,
    accent = "#a7472b",
    light = true,
    fibre,
  } = opts;

  const titleFont = "bold 20px " + uiFont;
  const badgeFont = "bold 14px " + uiFont;
  const titleW = measure(g, title, 20, titleFont);
  const badgeW = badge ? Math.max(54, measure(g, badge, 14, badgeFont) + 22) : 0;
  const emblemW = emblem ? 26 : 0;
  const gap = badge ? 14 : 0;
  const contentW = emblemW + titleW + gap + badgeW;
  const w = Math.max(204, contentW + 52);
  const h = 40;
  const halfW = w / 2;
  const halfH = h / 2;

  g.save();
  g.translate(cx, cy);

  // 两侧反折燕尾飘带（提供立体剪纸纵深）
  const tailFill = light ? "#cfa46b" : "#3a2117";
  const foldFill = light ? "#9b6d3c" : "#22120b";
  for (const s of [-1, 1]) {
    poly(
      g,
      [
        [s * (halfW - 6), -halfH + 6],
        [s * (halfW + 22), -halfH + 6],
        [s * (halfW + 13), 4],
        [s * (halfW + 22), halfH + 4],
        [s * (halfW - 6), halfH + 4],
      ],
      tailFill,
      light ? "#7c522a" : "#efb54d66",
      1,
    );
    // 反折三角暗面
    poly(
      g,
      [
        [s * (halfW - 6), halfH],
        [s * (halfW - 14), halfH + 4],
        [s * (halfW - 6), halfH + 4],
      ],
      foldFill,
    );
  }

  // 主横幅纸牌（切角折纸外形 + 投影）
  const k = 7;
  const body: [number, number][] = [
    [-halfW + k, -halfH],
    [halfW - k, -halfH],
    [halfW, -halfH + k],
    [halfW, halfH - k],
    [halfW - k, halfH],
    [-halfW + k, halfH],
    [-halfW, halfH - k],
    [-halfW, -halfH + k],
  ];

  g.save();
  g.shadowColor = "#1a0c0599";
  g.shadowBlur = 10;
  g.shadowOffsetY = 4;
  poly(
    g,
    body,
    light ? cream : "#4a2c1e",
    light ? "#7d4f2a" : "#efb54dcc",
    1.8,
  );
  g.restore();

  if (fibre) {
    g.save();
    g.beginPath();
    body.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.closePath();
    g.clip();
    g.globalAlpha = light ? 0.14 : 0.08;
    g.drawImage(fibre, -halfW, -halfH, w, h);
    g.restore();
  }

  // 内侧折痕虚线框
  g.save();
  g.strokeStyle = light ? "#a3754477" : "#f7e2b544";
  g.lineWidth = 1;
  g.setLineDash([3.5, 3]);
  cutPaper(g, -halfW + 5, -halfH + 4.5, w - 10, h - 9, 4);
  g.stroke();
  g.restore();

  // 左右装饰金色小菱形铆钉
  for (const s of [-1, 1]) diamond(g, s * (halfW - 14), 0, 3.4, light ? accent : honey);

  // 内容居中排布
  let cursor = -contentW / 2;
  const drawBadge = () => {
    if (!badge) return;
    const bx = cursor;
    g.save();
    cutPaper(g, bx, -11.5, badgeW, 23, 11.5);
    g.fillStyle = badgeColor;
    g.fill();
    g.strokeStyle = light ? "#f7e2b5cc" : "#ffe09a99";
    g.lineWidth = 1.1;
    g.stroke();
    g.font = badgeFont;
    g.fillStyle = parchment;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(badge, bx + badgeW / 2, 0.5);
    g.restore();
    cursor += badgeW;
  };

  if (emblem) {
    drawEmblem(g, emblem, cursor + 9, 0, accent);
    cursor += emblemW;
  }
  if (badge && badgeSide === "left") {
    drawBadge();
    cursor += gap;
  }

  // 衬线主标题（轻浮雕阴影）
  g.font = titleFont;
  g.textAlign = "left";
  g.textBaseline = "middle";
  g.fillStyle = light ? "#ffffff88" : "#1c0d06aa";
  g.fillText(title, cursor, 1.5);
  g.fillStyle = light ? ink : parchment;
  g.fillText(title, cursor, 0);
  cursor += titleW;

  if (badge && badgeSide === "right") {
    cursor += gap;
    drawBadge();
  }

  g.restore();
}

/**
 * 纸艺提示丝带：用于操作指引、规则提示或状态反馈，替代悬空纯文本。
 */
export function drawHintRibbon(
  g: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  text: string,
  opts: {
    icon?: "coin" | "crown" | "hourglass" | "die" | "spark" | "seal";
    iconColor?: string;
    accent?: string;
    textColor?: string;
    size?: number;
    minWidth?: number;
  } = {},
) {
  const {
    icon,
    iconColor = honey,
    accent = "#efb54d77",
    textColor = warmGold,
    size = 14,
    minWidth = 0,
  } = opts;

  const font = "bold " + size + "px " + uiFont;
  const textW = measure(g, text, size, font);
  const iconW = icon ? 22 : 0;
  const contentW = iconW + textW;
  const w = Math.max(minWidth, contentW + 38);
  const h = size + 14;
  const halfW = w / 2;
  const halfH = h / 2;

  g.save();
  g.translate(cx, cy);

  // 切角羊皮纸深底丝带
  const cut = 6;
  const pts: [number, number][] = [
    [-halfW + cut, -halfH],
    [halfW - cut, -halfH],
    [halfW, 0],
    [halfW - cut, halfH],
    [-halfW + cut, halfH],
    [-halfW, 0],
  ];
  g.save();
  g.shadowColor = "#160a0477";
  g.shadowBlur = 6;
  g.shadowOffsetY = 2;
  poly(g, pts, "rgba(44, 24, 15, 0.84)", accent, 1.25);
  g.restore();

  // 两侧金色细饰点
  for (const s of [-1, 1]) diamond(g, s * (halfW - 10), 0, 2.3, iconColor);

  const startX = -contentW / 2;
  if (icon) {
    const ix = startX + 8;
    if (icon === "coin") {
      g.beginPath();
      g.arc(ix, 0, 7.5, 0, Math.PI * 2);
      g.fillStyle = honey;
      g.fill();
      g.beginPath();
      g.arc(ix, 0, 4.8, 0, Math.PI * 2);
      g.fillStyle = "#fff1c5";
      g.fill();
      g.font = "bold 9px " + uiFont;
      g.fillStyle = "#7b4315";
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText("1", ix, 0.5);
    } else if (icon === "die") {
      poly(
        g,
        [
          [ix - 6, -5],
          [ix + 6, -5],
          [ix + 6, 5],
          [ix - 6, 5],
        ],
        iconColor,
        parchment,
        1.1,
      );
      g.beginPath();
      g.arc(ix, 0, 1.8, 0, Math.PI * 2);
      g.fillStyle = parchment;
      g.fill();
    } else if (icon === "seal") {
      g.beginPath();
      g.arc(ix, 0, 7.5, 0, Math.PI * 2);
      g.fillStyle = "#b83f26";
      g.fill();
      g.strokeStyle = honey;
      g.lineWidth = 1;
      g.stroke();
      g.beginPath();
      g.arc(ix, 0, 2.6, 0, Math.PI * 2);
      g.fillStyle = honey;
      g.fill();
    } else if (icon === "crown" || icon === "hourglass") {
      if (icon === "crown") {
        poly(g, [[ix - 8, -5], [ix - 4, -1], [ix, -7], [ix + 4, -1],
          [ix + 8, -5], [ix + 6, 5], [ix - 6, 5]], iconColor);
        diamond(g, ix, 1, 2.4, "#85391e");
      } else {
        poly(g, [[ix - 6, -6], [ix + 6, -6], [ix, 0]], iconColor);
        poly(g, [[ix - 6, 6], [ix + 6, 6], [ix, 0]], iconColor);
      }
    } else {
      diamond(g, ix, 0, 4.2, iconColor);
    }
  }

  g.font = font;
  g.textAlign = "left";
  g.textBaseline = "middle";
  g.fillStyle = "#190a0499";
  g.fillText(text, startX + iconW, 1.2);
  g.fillStyle = textColor;
  g.fillText(text, startX + iconW, 0);
  g.restore();
}

/**
 * 小型纸签计数/状态章：用于每叠赛段票下方的余量、取完印章、收票提示等。
 */
export function drawPaperTag(
  g: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  text: string,
  opts: {
    fill?: string;
    stroke?: string;
    color?: string;
    size?: number;
    dots?: number;
    maxDots?: number;
    dotColor?: string;
    angle?: number;
  } = {},
) {
  const {
    fill = "rgba(44, 24, 15, 0.82)",
    stroke = "#efb54d77",
    color = warmGold,
    size = 12.5,
    dots,
    maxDots = 4,
    dotColor = honey,
    angle = 0,
  } = opts;
  const font = "bold " + size + "px " + uiFont;
  const textW = measure(g, text, size, font);
  const dotsW = dots !== undefined ? maxDots * 7 + 6 : 0;
  const w = Math.max(76, textW + dotsW + 22);
  const h = 23;

  g.save();
  g.translate(cx, cy);
  if (angle) g.rotate(angle);
  cutPaper(g, -w / 2, -h / 2, w, h, 11.5);
  g.fillStyle = fill;
  g.fill();
  g.strokeStyle = stroke;
  g.lineWidth = 1.1;
  g.stroke();

  if (dots !== undefined) {
    const startX = -(textW + dotsW) / 2;
    for (let k = 0; k < maxDots; k++) {
      g.beginPath();
      g.arc(startX + 3 + k * 7, 0, 2.3, 0, Math.PI * 2);
      g.fillStyle = k < dots ? dotColor : "rgba(255, 240, 206, 0.2)";
      g.fill();
    }
    g.font = font;
    g.fillStyle = color;
    g.textAlign = "left";
    g.textBaseline = "middle";
    g.fillText(text, startX + dotsW, 0.5);
  } else {
    g.font = font;
    g.fillStyle = color;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(text, 0, 0.5);
  }
  g.restore();
}

export type CornerButtonIcon = "music-on" | "music-off" | "players" | "none" | "book" |
  "back" | "next" | "close" | "check" | "die" | "reverse" | "tile" | "card" | "flag";

/**
 * 右上角纸艺工具卡按钮：与右下角行动卡 / 左下角金币托盘保持同一折纸米纸材质语言。
 */
export function drawCornerButton(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  text: string,
  icon: CornerButtonIcon,
  opts: {
    angle?: number;
    muted?: boolean;
    active?: boolean;
    size?: number;
    fibre?: CanvasImageSource;
  } = {},
) {
  const { angle = 0, muted = false, active = false, size = 14.5, fibre } = opts;
  const cx = x + width / 2;
  const cy = y + height / 2;
  const w = width / 2;
  const h = height / 2;
  const fold = 7.5;
  const outline: [number, number][] = [
    [-w, -h + 1.5],
    [w - fold, -h],
    [w, -h + fold],
    [w - 1, h - 1],
    [-w + 1.5, h],
  ];

  g.save();
  g.translate(cx, cy);
  if (angle) g.rotate(angle);

  // 纸牌投影（与行动卡 / 金币托盘同款硬边纸影）
  g.translate(1.2, 2.2);
  poly(g, outline, "#765539");
  g.translate(-1.2, -2.2);

  // 米色手工卡纸本体（音乐关闭时略沉为暖褐米纸，开启/玩家为明亮羊皮纸）
  poly(g, outline, active ? "#ffe1a5" : muted ? "#e7d3aa" : "#f8e7bd");

  if (fibre) {
    g.save();
    g.beginPath();
    outline.forEach(([px, py], i) => (i ? g.lineTo(px, py) : g.moveTo(px, py)));
    g.closePath();
    g.clip();
    g.globalAlpha = 0.14;
    g.drawImage(fibre, -w, -h, width, height);
    g.restore();
  }

  // 内侧细压痕框
  g.strokeStyle = active ? "#bd7041" : muted ? "#b08e6477" : "#caa77799";
  g.lineWidth = 0.95;
  g.strokeRect(-w + 3.5, -h + 3.5, width - 9, height - 7);

  // 右上角纸折角
  poly(
    g,
    [
      [w - fold, -h],
      [w, -h + fold],
      [w - fold - 1, -h + fold + 1],
    ],
    active ? "#aa4729" : muted ? "#b79367" : "#caa777",
  );

  if (active) {
    poly(g, [[-w+9,h-5], [w-11,h-6], [w-13,h-3], [-w+10,h-3]], "#ab482c");
  }
  // 左侧折纸徽标
  const ix = -w + 17;
  g.save();
  g.translate(ix, 0);
  if (icon === "players") {
    // 两位剪纸小人徽标
    const back = "#a76135";
    const front = "#336556";
    g.beginPath();
    g.arc(3.8, -4.2, 3.2, 0, Math.PI * 2);
    g.fillStyle = back;
    g.fill();
    poly(
      g,
      [
        [0, 6.5],
        [1.5, 0.5],
        [6.5, 0.5],
        [8.5, 6.5],
      ],
      back,
    );
    g.beginPath();
    g.arc(-2.6, -3.5, 3.7, 0, Math.PI * 2);
    g.fillStyle = front;
    g.fill();
    poly(
      g,
      [
        [-8.2, 7.2],
        [-6, 1.2],
        [0.8, 1.2],
        [3, 7.2],
      ],
      front,
    );
    // 轻折纸高光
    poly(
      g,
      [
        [-6, 1.2],
        [-2.6, 1.2],
        [-4.8, 7.2],
        [-8.2, 7.2],
      ],
      "#ffffff28",
    );
  } else if (icon === "music-on" || icon === "music-off") {
    // 音符折纸徽标
    const col = icon === "music-on" ? "#a7472b" : "#806652";
    g.beginPath();
    g.ellipse(-3.5, 4.5, 3.3, 2.5, -0.35, 0, Math.PI * 2);
    g.fillStyle = col;
    g.fill();
    g.beginPath();
    g.ellipse(4.5, 3.2, 3.2, 2.4, -0.35, 0, Math.PI * 2);
    g.fill();
    g.fillRect(-1.2, -5.8, 2, 10.2);
    g.fillRect(6.6, -7.2, 2, 10.2);
    poly(
      g,
      [
        [-1.2, -6.2],
        [8.6, -7.8],
        [8.6, -4.6],
        [-1.2, -3.1],
      ],
      col,
    );
    if (icon === "music-off") {
      // 静音斜线
      g.strokeStyle = "#a73a24";
      g.lineWidth = 2.1;
      g.lineCap = "round";
      g.beginPath();
      g.moveTo(-7.5, -7);
      g.lineTo(8.5, 7);
      g.stroke();
    } else {
      // 音符高光点
      diamond(g, -6.8, -4.2, 2, honey);
    }
  } else if (icon !== "none") {
    const rust = "#a44329", teal = "#286452", light = "#fff2ca";
    if (icon === "book") {
      poly(g,[[-9,-6],[0,-4],[9,-6],[9,6],[0,8],[-9,6]],teal);
      poly(g,[[-7,-8],[0,-5],[0,6],[-7,3]],"#bd6838");
      poly(g,[[0,-5],[7,-8],[7,3],[0,6]],"#e19a53");
      g.fillStyle = light; g.fillRect(-0.6,-5,1.2,11);
    } else if (icon === "die") {
      g.fillStyle = text.startsWith("蓝") ? "#296285" : text.startsWith("灰") ? "#625c65" : rust;
      g.rotate(-0.16); g.fillRect(-7,-7,14,14);
      for (const i of [-3,3]) diamond(g,i,i,2.2,light);
    } else if (icon === "reverse") {
      for (const dx of [-4, 4]) {
        poly(g, [[dx+4,-7],[dx-4,0],[dx+4,7],[dx+1,0]], dx < 0 ? teal : rust);
      }
    } else if (icon === "flag") {
      g.fillStyle=teal;g.fillRect(-6,-8,2,17);
      poly(g,[[-4,-8],[9,-4],[-4,1]],rust);
    } else if (icon === "card" || icon === "tile") {
      g.rotate(-0.16);g.fillStyle=teal;g.fillRect(-7,-7,11,14);
      g.rotate(0.35);g.fillStyle=icon==="tile"?rust:"#bc7834";g.fillRect(-3,-8,11,15);
      diamond(g,2.5,0,3,light);
    } else if (icon === "close" || icon === "check") {
      g.strokeStyle=icon==="close"?rust:teal;g.lineWidth=2.6;g.beginPath();
      if(icon==="close"){g.moveTo(-5,-5);g.lineTo(5,5);g.moveTo(5,-5);g.lineTo(-5,5);}
      else {g.moveTo(-7,0);g.lineTo(-2,5);g.lineTo(7,-6);}
      g.stroke();
    } else {
      if(icon!=="next")g.scale(-1,1);
      poly(g,[[-7,-7],[8,0],[-7,7],[-3,0]],icon==="next"?rust:teal);
      poly(g,[[-3,0],[8,0],[-7,7]],"#64351c66");
    }
  }
  g.restore();

  // 右侧粗体无衬线文字
  g.font = "bold " + size + "px " + uiFont;
  g.fillStyle = active ? "#8c321e" : muted ? "#765a44" : "#402b20";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(text, icon === "none" ? 0 : 10, 0.5, width - (icon === "none" ? 15 : 39));

  g.restore();

  // 返回旋转后的多边形点击热区
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return outline.map(([px, py]) => {
    const v = py + 6 * Math.sign(py);
    return [cx + px * c - v * s, cy + px * s + v * c];
  });
}

/**
 * 联机模式下右下角「等待其他玩家行动」纸艺回合签：
 * 与行动卡、金币托盘同套手工米纸折角材质，左侧折纸沙漏，右侧头像、等待文案与剩余倒计时。
 */
export function drawWaitTurnSlip(
  g: CanvasRenderingContext2D,
  right: number,
  bottom: number,
  name: string,
  drawAvatar: (x: number, y: number, radius: number) => void,
  opts: {
    seconds?: number;
    thinking?:boolean;
    fibre?: CanvasImageSource;
  } = {},
) {
  const { seconds, fibre } = opts;
  const text = opts.thinking ? name+" 正在思考…" : "等待" + name + "行动";
  const font = "bold 15.5px " + uiFont;
  const textW = Math.min(182, measure(g, text, 15.5, font));
  const timerText = seconds !== undefined ? seconds + "s" : "";
  const timerW = timerText ? 44 : 0;
  const totalW = Math.max(216, 42 + 24 + textW + timerW + 26);
  const h = 48;
  const w = totalW / 2;
  const hh = h / 2;
  const cx = right - w - 4;
  const cy = bottom - 43;
  const angle = 0.016;
  const fold = 9;
  const outline: [number, number][] = [
    [-w, -hh + 2],
    [w - fold, -hh],
    [w, -hh + fold],
    [w - 1, hh - 1],
    [-w + 2, hh],
  ];

  g.save();
  g.translate(cx, cy);
  g.rotate(angle);

  // 同款硬边纸影
  g.translate(1.5, 2.5);
  poly(g, outline, "#765539");
  g.translate(-1.5, -2.5);

  // 暖象牙手工卡纸底
  poly(g, outline, "#f8e7bd");
  if (fibre) {
    g.save();
    g.beginPath();
    outline.forEach(([px, py], i) => (i ? g.lineTo(px, py) : g.moveTo(px, py)));
    g.closePath();
    g.clip();
    g.globalAlpha = 0.14;
    g.drawImage(fibre, -w, -hh, totalW, h);
    g.restore();
  }

  // 左侧松绿/深棕折纸色带（区分等待态，柔和不抢主操作朱砂色）
  const stubW = 36;
  g.save();
  g.beginPath();
  outline.forEach(([px, py], i) => (i ? g.lineTo(px, py) : g.moveTo(px, py)));
  g.closePath();
  g.clip();
  g.fillStyle = "#59483b";
  g.fillRect(-w, -hh, stubW, h);
  // 折纸斜角轻高光
  poly(
    g,
    [
      [-w, -hh],
      [-w + stubW, -hh],
      [-w + stubW, -hh + 15],
    ],
    "#fff2cb1e",
  );
  // 撕裂虚线压痕
  g.fillStyle = "#bfa079";
  for (let py = -hh + 5; py < hh - 4; py += 5)
    g.fillRect(-w + stubW + 1, py, 1, 2.5);
  g.restore();

  // 内侧细压痕框与右上折角
  g.strokeStyle = "#caa77788";
  g.lineWidth = 1;
  g.strokeRect(-w + stubW + 5, -hh + 4, totalW - stubW - 14, h - 8);
  poly(
    g,
    [
      [w - fold, -hh],
      [w, -hh + fold],
      [w - fold - 1, -hh + fold + 1],
    ],
    "#caa777",
  );

  // 左侧几何折纸沙漏徽标
  const hx = -w + stubW / 2;
  g.fillStyle = "#f2c678";
  g.fillRect(hx - 7, -10.5, 14, 2);
  g.fillRect(hx - 7, 8.5, 14, 2);
  poly(
    g,
    [
      [hx - 5.5, -8.5],
      [hx + 5.5, -8.5],
      [hx, -0.5],
    ],
    "#fff1cf",
  );
  poly(
    g,
    [
      [hx - 3.5, -6.5],
      [hx + 3.5, -6.5],
      [hx, -1.5],
    ],
    "#d79940",
  );
  poly(
    g,
    [
      [hx, 0.5],
      [hx + 5.5, 8.5],
      [hx - 5.5, 8.5],
    ],
    "#fff1cf",
  );
  poly(
    g,
    [
      [hx, 4],
      [hx + 4.2, 8.5],
      [hx - 4.2, 8.5],
    ],
    "#efb54d",
  );

  // 玩家折纸头像
  const avX = -w + stubW + 17;
  drawAvatar(avX, 0, 8.5);

  // 等待文案（保持「等待<昵称>行动」完整语义，带宽度保护）
  g.font = font;
  g.fillStyle = "#40271c";
  g.textAlign = "left";
  g.textBaseline = "middle";
  g.fillText(text, avX + 14, 0.5, 182);

  // 右侧倒计时纸签（紧迫 ≤ 10s 时切朱砂红）
  if (timerText) {
    const urgent = seconds !== undefined && seconds <= 10;
    const tx = w - 34;
    cutPaper(g, tx - 17, -11, 34, 22, 4);
    g.fillStyle = urgent ? "#a13d26" : "#ead3a2";
    g.fill();
    g.strokeStyle = urgent ? "#f6c982" : "#b98d56";
    g.lineWidth = 1;
    g.stroke();
    g.font = "bold 12.5px " + uiFont;
    g.fillStyle = urgent ? "#fff1cf" : "#5e3d28";
    g.textAlign = "center";
    g.fillText(timerText, tx, 0.5);
  }

  g.restore();
}
