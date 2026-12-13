import { CardLayer, cardDuration, cardProgress } from "./card-layer";
import { cardPhases } from "./motion";
import { drawHintRibbon, drawPaperTag, drawTitleBanner } from "./prompts";
import { colors, Color, legal } from "./rules/index";
import type { Race, Label, Button } from "./race";
import type { Hit } from "./table";

import { camelNames as names, saddleMarks } from "./theme";

const theme: Record<
  Color,
  {
    main: string;
    deep: string;
    light: string;
    skyTop: string;
    skyMid: string;
    skyBot: string;
    sun: string;
    duneFar: string;
    duneNear: string;
    mark: [number, number][];
  }
> = {
  red: {
    main: "#a63d27",
    deep: "#6e2315",
    light: "#d46a4d",
    skyTop: "#f4cbb0",
    skyMid: "#fae7c8",
    skyBot: "#ecc38c",
    sun: "#e89843",
    duneFar: "#d99d66",
    duneNear: "#bd7442",
    mark: saddleMarks.red,
  },
  blue: {
    main: "#235678",
    deep: "#14354c",
    light: "#4e89ae",
    skyTop: "#cde3ea",
    skyMid: "#f5ebd3",
    skyBot: "#e6c792",
    sun: "#eab153",
    duneFar: "#cfa56d",
    duneNear: "#b38049",
    mark: saddleMarks.blue,
  },
  green: {
    main: "#24614e",
    deep: "#153d30",
    light: "#4b967d",
    skyTop: "#d2eadc",
    skyMid: "#f7ecd2",
    skyBot: "#e6ca93",
    sun: "#ebb455",
    duneFar: "#d2ab6f",
    duneNear: "#b5844a",
    mark: saddleMarks.green,
  },
  yellow: {
    main: "#a2640a",
    deep: "#733c0a",
    light: "#f5c32e",
    skyTop: "#f7dfb3",
    skyMid: "#fbf0d3",
    skyBot: "#e8c488",
    sun: "#e29a3b",
    duneFar: "#d8a665",
    duneNear: "#b97f3f",
    mark: saddleMarks.yellow,
  },
  purple: {
    main: "#734370",
    deep: "#4a2748",
    light: "#a771a3",
    skyTop: "#e5d1e4",
    skyMid: "#f7ead3",
    skyBot: "#e4c292",
    sun: "#e7aa52",
    duneFar: "#cfa172",
    duneNear: "#b07c54",
    mark: saddleMarks.purple,
  },
};

const mutedTheme = {
  main: "#706556",
  deep: "#4a4238",
  light: "#998e7d",
  skyTop: "#dfd7c7",
  skyMid: "#eee7d8",
  skyBot: "#d5cab6",
  sun: "#c7ba9f",
  duneFar: "#b9ae98",
  duneNear: "#9e927c",
};

const paper = "#f7e2b5",
  cream = "#fff1cf",
  ink = "#40271c",
  honey = "#d79940",
  rust = "#a13d26",
  pine = "#195c4c",
  serif = "Georgia, 'Songti SC', 'Noto Serif CJK SC', serif";

function poly(g: CanvasRenderingContext2D, pts: number[][], fill: string) {
  g.beginPath();
  pts.forEach(([px, py], i) => (i ? g.lineTo(px, py) : g.moveTo(px, py)));
  g.closePath();
  g.fillStyle = fill;
  g.fill();
}

function circle(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  fill: string,
) {
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.fillStyle = fill;
  g.fill();
}

function rrectPath(
  g: CanvasRenderingContext2D,
  a: number,
  b: number,
  w: number,
  h: number,
  rad: number,
) {
  g.beginPath();
  g.moveTo(a + rad, b);
  g.arcTo(a + w, b, a + w, b + h, rad);
  g.arcTo(a + w, b + h, a, b + h, rad);
  g.arcTo(a, b + h, a, b, rad);
  g.arcTo(a, b, a + w, b, rad);
  g.closePath();
}

function archPath(
  g: CanvasRenderingContext2D,
  w: number,
  h: number,
  topY: number,
  shoulder = 22,
) {
  const hw = w / 2,
    botY = topY + h,
    sy = topY + shoulder;
  g.beginPath();
  g.moveTo(-hw, botY);
  g.lineTo(-hw, sy);
  g.quadraticCurveTo(-hw, topY + 4, 0, topY);
  g.quadraticCurveTo(hw, topY + 4, hw, sy);
  g.lineTo(hw, botY);
  g.closePath();
}

function star(
  g: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  fill: string,
) {
  const m = r * 0.36;
  poly(
    g,
    [
      [cx, cy - r],
      [cx + m, cy - m],
      [cx + r, cy],
      [cx + m, cy + m],
      [cx, cy + r],
      [cx - m, cy + m],
      [cx - r, cy],
      [cx - m, cy - m],
    ],
    fill,
  );
}

// Multi-facet origami camel matching the 3D folded model's creases, cream saddle flap & emblem.
function drawOrigamiCamel(
  g: CanvasRenderingContext2D,
  pal: { main: string; deep: string; light: string; mark: [number, number][] },
  detailed = true,
) {
  // Subtle contact shadow under hooves
  g.save();
  g.fillStyle = "#52301a44";
  g.beginPath();
  g.ellipse(-1, 16.5, 25, 3.2, 0, 0, Math.PI * 2);
  g.fill();
  g.restore();

  // Far legs (darker crease plane behind torso)
  poly(
    g,
    [
      [-20, 4],
      [-13, 4],
      [-15, 16],
      [-21, 16],
    ],
    pal.deep,
  );
  poly(
    g,
    [
      [8, 4],
      [15, 4],
      [14, 16],
      [8, 16],
    ],
    pal.deep,
  );

  // Tail fold
  poly(
    g,
    [
      [-23, -3],
      [-33, 6],
      [-30, 9],
      [-22, 2],
    ],
    pal.deep,
  );

  // Rear torso + hump dark back slope
  poly(
    g,
    [
      [-25, -4],
      [-15, -7],
      [-7, -20],
      [-4, 5],
      [-23, 4],
    ],
    pal.main,
  );
  // Sunlit hump front facet
  poly(
    g,
    [
      [-7, -20],
      [7, -6],
      [-4, 5],
      [-14, -5],
    ],
    pal.light,
  );
  // Front chest & belly fold
  poly(
    g,
    [
      [-4, 5],
      [7, -6],
      [15, -5],
      [19, 5],
      [6, 6],
    ],
    pal.main,
  );
  // Lower belly crease shadow
  poly(
    g,
    [
      [-22, 4],
      [-4, 5],
      [18, 5],
      [10, 8],
      [-15, 8],
    ],
    pal.deep,
  );

  // Near legs (lit upper thigh + shaded lower fold)
  poly(
    g,
    [
      [-24, 1],
      [-16, 4],
      [-21, 16.5],
      [-27, 16.5],
    ],
    pal.main,
  );
  poly(
    g,
    [
      [-24, 1],
      [-19, 4],
      [-24, 16.5],
      [-27, 16.5],
    ],
    pal.light,
  );
  poly(
    g,
    [
      [12, 0],
      [19, 3],
      [23, 16.5],
      [17, 16.5],
    ],
    pal.main,
  );
  poly(
    g,
    [
      [12, 0],
      [16, 2],
      [19, 16.5],
      [17, 16.5],
    ],
    pal.light,
  );

  // Neck: two crisp folded facets
  poly(
    g,
    [
      [9, -5],
      [17, -24],
      [23, -15],
      [18, 4],
    ],
    pal.main,
  );
  poly(
    g,
    [
      [9, -5],
      [17, -24],
      [19.5, -14],
      [14, 1],
    ],
    pal.light,
  );

  // Ear
  poly(
    g,
    [
      [16.5, -23],
      [14.5, -31],
      [21.5, -24.5],
    ],
    pal.deep,
  );
  // Head & muzzle facets
  poly(
    g,
    [
      [16, -24],
      [23, -25.5],
      [34, -22],
      [31.5, -16],
      [21, -15.5],
    ],
    pal.main,
  );
  poly(
    g,
    [
      [16, -24],
      [23, -25.5],
      [34, -22],
      [23.5, -20],
    ],
    pal.light,
  );

  // Match the mesh shield. Enlarge its print at score-slip scale.
  poly(g, [[-17, -8], [7, -8], [4, 2], [-5, 7], [-14, 2]], cream);
  poly(g, [[-14, 2], [4, 2], [-5, 7]], honey);
  const size = detailed ? 4.4 : 5.3;
  poly(g, pal.mark.map(([x, y]) => [-5 + size * x, -3 - size * y]), "#302232");

  // Crisp paper eye + highlight glint
  circle(g, 23.5, -21, 1.8, "#291e1a");
  circle(g, 24.1, -21.5, 0.65, cream);
}

// Layered papercut desert vignette framed inside an Arabian pointed arch cutout.
function drawArchScene(
  g: CanvasRenderingContext2D,
  pal: (typeof theme)[Color],
  w: number,
  h: number,
  topY: number,
  shoulder: number,
  camelY: number,
  camelScale: number,
  ornament?: "sun" | "crown" | "hourglass",
) {
  g.save();
  archPath(g, w, h, topY, shoulder);
  g.fillStyle = pal.skyMid;
  g.fill();
  g.clip();

  const hw = w / 2,
    botY = topY + h;
  const sky = g.createLinearGradient?.(0, topY, 0, botY);
  if (sky) {
    sky.addColorStop(0, pal.skyTop);
    sky.addColorStop(0.58, pal.skyMid);
    sky.addColorStop(1, pal.skyBot);
    g.fillStyle = sky;
    g.fillRect(-hw - 2, topY - 2, w + 4, h + 4);
  } else {
    g.fillStyle = pal.skyMid;
    g.fillRect(-hw - 2, topY - 2, w + 4, h + 4);
  }

  // Haloed paper sun disk behind the camel
  const hasTopEmblem = ornament === "crown" || ornament === "hourglass";
  const sunY = topY + h * (hasTopEmblem ? 0.52 : 0.45);
  circle(g, 3, sunY, w * 0.24, "#fff5db88");
  circle(g, 3, sunY, w * 0.18, pal.sun);

  // Subtle decorative stars in the upper arch sky
  star(g, -hw * 0.56, topY + shoulder * 0.9, 3.0, "#fff5d8cc");
  star(g, hw * 0.56, topY + shoulder * 0.98, 2.4, "#fff5d8bb");
  if (ornament === "crown") {
    poly(
      g,
      [
        [-7, topY + 12.5],
        [-5.5, topY + 7.2],
        [-2, topY + 10.2],
        [0, topY + 5.8],
        [2, topY + 10.2],
        [5.5, topY + 7.2],
        [7, topY + 12.5],
      ],
      "#c98422",
    );
    poly(
      g,
      [
        [-6.2, topY + 11.8],
        [-5, topY + 7.8],
        [-2, topY + 10.4],
        [0, topY + 6.5],
        [2, topY + 10.4],
        [5, topY + 7.8],
        [6.2, topY + 11.8],
      ],
      honey,
    );
  } else if (ornament === "hourglass") {
    poly(
      g,
      [
        [-4.5, topY + 6.5],
        [4.5, topY + 6.5],
        [0, topY + 10.5],
        [4.5, topY + 14.5],
        [-4.5, topY + 14.5],
        [0, topY + 10.5],
      ],
      "#7e557c",
    );
  }

  // Distant paper pyramid silhouette
  const horizonY = botY - h * 0.24;
  poly(
    g,
    [
      [-hw * 0.82, horizonY + 8],
      [-hw * 0.44, horizonY - 14],
      [-hw * 0.16, horizonY + 8],
    ],
    "#e5be84",
  );
  poly(
    g,
    [
      [-hw * 0.44, horizonY - 14],
      [-hw * 0.32, horizonY + 8],
      [-hw * 0.16, horizonY + 8],
    ],
    "#cfa064",
  );

  // Layered cut-paper dunes
  poly(
    g,
    [
      [-hw - 2, botY + 2],
      [-hw - 2, horizonY + 3],
      [-hw * 0.35, horizonY - 3],
      [hw * 0.22, horizonY + 4],
      [hw * 0.72, horizonY - 4],
      [hw + 2, horizonY + 2],
      [hw + 2, botY + 2],
    ],
    pal.duneFar,
  );
  poly(
    g,
    [
      [-hw - 2, botY + 2],
      [-hw - 2, botY - 8],
      [-hw * 0.28, horizonY + 5],
      [hw * 0.38, botY - 9],
      [hw + 2, horizonY + 4],
      [hw + 2, botY + 2],
    ],
    pal.duneNear,
  );
  // Crisp paper cut highlight edge on the near dune
  g.beginPath();
  g.moveTo(-hw - 2, botY - 8);
  g.lineTo(-hw * 0.28, horizonY + 5);
  g.lineTo(hw * 0.38, botY - 9);
  g.lineTo(hw + 2, horizonY + 4);
  g.strokeStyle = "#fff1cf88";
  g.lineWidth = 1.1;
  g.stroke();

  // Folded origami camel hero
  g.save();
  g.translate(0, camelY);
  g.scale(camelScale, camelScale);
  drawOrigamiCamel(g, pal, true);
  g.restore();

  // Inner cutout shadow along the arch for layered papercut depth
  g.strokeStyle = "#2e160a44";
  g.lineWidth = 5;
  archPath(g, w, h, topY, shoulder);
  g.stroke();
  g.restore();

  // Delicate gilt trim around the arch
  g.save();
  g.strokeStyle = honey;
  g.lineWidth = 1.4;
  archPath(g, w, h, topY, shoulder);
  g.stroke();
  g.restore();
}

function drawEmbossedValue(
  g: CanvasRenderingContext2D,
  value: number,
  col: string,
  deep: string,
  cy: number,
) {
  // Medal tone distinguishes ticket tier (+5 warm gold, +3 ivory silver, +2 sand copper)
  const rim = value >= 5 ? "#efb54d" : value === 3 ? "#e8d6b2" : "#d19b66";
  const face = value >= 5 ? "#fff6dc" : value === 3 ? "#fbf2de" : "#f7e5c2";

  g.save();
  g.shadowColor = "#2a140844";
  g.shadowBlur = 3;
  g.shadowOffsetY = 1.5;
  rrectPath(g, -30, cy - 15.5, 60, 31, 15.5);
  g.fillStyle = rim;
  g.fill();
  g.restore();

  rrectPath(g, -27.5, cy - 13, 55, 26, 13);
  g.fillStyle = face;
  g.fill();

  g.save();
  g.strokeStyle = col + "55";
  g.lineWidth = 0.9;
  g.setLineDash([2.2, 2.2]);
  rrectPath(g, -24.5, cy - 10.5, 49, 21, 10.5);
  g.stroke();
  g.restore();

  // Decorative side dots
  circle(g, -36, cy, 2, "#efb54d");
  circle(g, 36, cy, 2, "#efb54d");

  // Embossed serif +value typography
  g.save();
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.font = "900 17px " + serif;
  g.fillStyle = "#dfcaa0";
  g.fillText("+", -10, cy + 0.5);
  g.fillStyle = col;
  g.fillText("+", -10.5, cy - 0.5);

  g.font = "900 26px " + serif;
  g.fillStyle = "#dfcaa0";
  g.fillText(String(value), 6, cy + 2);
  g.fillStyle = deep;
  g.fillText(String(value), 5.3, cy + 0.8);
  g.fillStyle = col;
  g.fillText(String(value), 5, cy - 0.2);
  g.restore();
}

// Repeat the saddle print at label size, so colour is never the only cue.
function drawNameplate(
  g: CanvasRenderingContext2D,
  pal: (typeof theme)[Color],
  c: Color,
  cy: number,
) {
  poly(g, pal.mark.map(([x, y]) => [-31 + 6 * x, cy - 6 * y]), cream);
  g.font = "bold 18px sans-serif";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillStyle = cream;
  g.fillText(names[c] + "骆驼", 9, cy);
}

export function drawCamelThumb(
  g: CanvasRenderingContext2D,
  c: Color,
  a: number,
  b: number,
  scale = 0.38,
) {
  g.save();
  g.translate(a, b);
  g.scale(-scale, scale);
  drawOrigamiCamel(g, theme[c], false);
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
  const s = h / 158,
    u = 53,
    v = 79,
    pal = theme[c];
  g.save();
  g.translate(a, b);
  g.rotate(angle);
  g.scale(s, s);

  // Drop shadow & layered paper card stock
  g.fillStyle = "#8a603b88";
  g.fillRect(-u + 4, -v + 5, u * 2, v * 2);
  g.fillStyle = paper;
  g.fillRect(-u, -v, u * 2, v * 2);
  g.fillStyle = pal.main;
  g.fillRect(-u + 4, -v + 4, u * 2 - 8, v * 2 - 8);
  g.fillStyle = paper;
  g.fillRect(-u + 6.5, -v + 6.5, u * 2 - 13, v * 2 - 13);
  g.fillStyle = pal.main;
  g.fillRect(-u + 8, -v + 8, u * 2 - 16, v * 2 - 16);

  // Header
  label(names[c] + "骆驼", 0, -58, 15, "#fff3d6", true);
  // Arch cutout with folded camel
  drawArchScene(g, pal, 80, 62, -45, 19, -7, 0.86);
  // Embossed ticket score seal
  drawEmbossedValue(g, value, pal.main, pal.deep, 32);
  // Footer strip (leaves clean breathing room for the curled bottom-right corner)
  g.fillStyle = pal.deep;
  g.fillRect(-43, 51, 86, 16);
  label("二 +1 · 其余 −1", -1, 59, 9.5, "#fff3d6", true);

  // Curled bottom-right paper corner
  poly(
    g,
    [
      [u - 10, v],
      [u, v - 10],
      [u, v],
    ],
    "#d6b582",
  );
  poly(
    g,
    [
      [u - 10, v],
      [u - 2.5, v - 9.5],
      [u - 1.5, v - 2.5],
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
  layer?: CardLayer,
  bottomInset = 0,
) {
  const x = W / 2,
    y = H / 2;
  const main = g;
  const text = (s: string, a: number, b: number, n = 15, c = paper) => {
    if (g === main) return label(s, a, b, n, c, true);
    g.font = "bold " + n + "px sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillStyle = c;
    g.fillText(s, a, b);
  };
  const rect = (a: number, b: number, w: number, h: number, c: string) => {
    g.fillStyle = c;
    g.fillRect(a, b, w, h);
  };
  const path = (pts: number[][], c: string) => poly(g, pts, c);
  const dot = (a: number, b: number, n: number, c: string) =>
    circle(g, a, b, n, c);
  const rrect = (a: number, b: number, w: number, h: number, rad: number) =>
    rrectPath(g, a, b, w, h, rad);

  function cardOutline(w: number, h: number, notchY?: number) {
    const u = w / 2,
      v = h / 2;
    if (notchY === undefined) {
      return [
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
    }
    // Ticket stub with symmetric semi-cut notches on left & right edges
    return [
      [-u + 4, -v],
      [0, -v + 0.5],
      [u - 3, -v],
      [u, -v + 4],
      [u - 0.4, notchY - 6],
      [u - 5.2, notchY],
      [u - 0.4, notchY + 6],
      [u, v - 5],
      [u - 4, v],
      [-u + 5, v - 0.5],
      [-u, v - 3],
      [-u + 0.4, notchY + 6],
      [-u + 5.2, notchY],
      [-u + 0.4, notchY - 6],
      [-u + 0.4, -v + 3],
    ];
  }

  function sheet(
    a: number,
    b: number,
    w: number,
    h: number,
    angle: number,
    col: string,
    draw: () => void,
    click?: () => void,
    notchY?: number,
    key?: string,
    flight?: Parameters<CardLayer["fly"]>[3],
  ) {
    const u = w / 2,
      v = h / 2;
    const edge = cardOutline(w, h, notchY);
    const paint = () => {
      g.save();

      g.shadowColor = "#231408aa";
      g.shadowBlur = 9;
      g.shadowOffsetX = 3;
      g.shadowOffsetY = 6;
      path(edge, "#a2764b");
      g.shadowColor = "transparent";
      g.translate(0, -2);
      path(edge, notchY !== undefined ? paper : cream);
      g.clip();
      rect(-u + 4, -v + 4, w - 8, h - 8, col);
      if (notchY !== undefined) {
        rect(-u + 6, -v + 6, w - 12, h - 12, paper);
        rect(-u + 7, -v + 7, w - 14, h - 14, col);
        // Subtle gold hairline crease border
        g.save();
        g.strokeStyle = "#f7e2b544";
        g.lineWidth = 0.9;
        g.setLineDash([3, 3]);
        g.strokeRect(-u + 9.5, -v + 9.5, w - 19, h - 19);
        g.restore();
        for (const s of [-1, 1])
          for (const t of [-1, 1]) {
            const p = s * (u - 11.5),
              q = t * (v - 11.5);
            star(g, p, q, 3.2, "#f7e2b5dd");
          }
      } else {
        // Light on the upper fold, shade on the opposite edge.
        path([[-u + 4, -v + 4], [u - 4, -v + 4], [u - 9, -v + 9],
          [-u + 9, -v + 9], [-u + 4, v - 4]], "#fff7d82b");
        path([[u - 4, -v + 4], [u - 4, v - 4], [-u + 4, v - 4],
          [-u + 9, v - 9], [u - 9, v - 9]], "#32160433");
      }
      draw();
      if (notchY !== undefined) {
        // Tear perforation line between ticket illustration and value stub
        g.save();
        g.strokeStyle = "#f7e2b566";
        g.lineWidth = 1;
        g.setLineDash([3, 3]);
        g.beginPath();
        g.moveTo(-u + 7, notchY);
        g.lineTo(u - 7, notchY);
        g.stroke();
        g.restore();
      }
      if (fibre) {
        g.globalAlpha = notchY !== undefined ? 0.19 : 0.12;
        g.globalCompositeOperation = "multiply";
        g.drawImage(fibre, -u, -v, w, h);
        g.globalCompositeOperation = "source-over";
        g.globalAlpha = 1;
      }
      if (notchY !== undefined) {
        // Curled paper corner
        const curl = 10;
        path(
          [
            [u - curl, v],
            [u, v - curl],
            [u, v],
          ],
          "#d6b582",
        );
        path(
          [
            [u - curl, v],
            [u - curl * 0.24, v - curl * 0.92],
            [u - curl * 0.16, v - curl * 0.24],
          ],
          "#fff1cd",
        );
      } else {
        // A folded tip casts a small triangular shadow onto the printed face.
        const fold = 15;
        path([[u - fold - 3, v], [u - fold - 3, v - fold], [u, v - fold]], "#36170942");
        path([[u - fold, v], [u, v - fold], [u, v]], "#c18b50");
        path([[u - fold, v], [u - fold, v - fold], [u, v - fold]], paper);
      }
      g.restore();
    };
    const image =
      layer && key
        ? layer.face(key, w + 32, h + 32, (ctx) => {
            g = ctx;
            try {
              paint();
            } finally {
              g = main;
            }
          })
        : undefined;
    if (image && flight) layer!.fly(image, W, H, flight);
    else {
      g.save();
      g.translate(a, b);
      g.rotate(angle);
      if (image) g.drawImage(image, -u - 16, -v - 16, w + 32, h + 32);
      else paint();
      g.restore();
    }
    if (click)
      hit(
        edge.map(([p, q]) => [
          a + p * Math.cos(angle) - (q - 2) * Math.sin(angle),
          b + p * Math.sin(angle) + (q - 2) * Math.cos(angle),
        ]),
        click,
      );
  }

  function ticket(
    c: Color,
    j: number,
    a: number,
    b: number,
    angle: number,
    click?: () => void,
    flight?: Parameters<CardLayer["fly"]>[3],
  ) {
    const pal = theme[c];
    const value = [5, 3, 2, 2][j];
    const notchY = 18;
    sheet(
      a,
      b,
      106,
      158,
      angle,
      pal.main,
      () => {
        // Title header flanked by tiny gilt diamonds
        text(names[c] + "骆驼", 0, -58, 15, "#fff3d6");
        for (const s of [-1, 1]) {
          path(
            [
              [s * 30, -58],
              [s * 33, -61],
              [s * 36, -58],
              [s * 33, -55],
            ],
            "#efb54d",
          );
        }

        // Layered Arabian pointed arch papercut window + origami camel
        drawArchScene(g, pal, 82, 61, -46, 18, -8, 0.86, "sun");

        // Embossed ticket reward badge below perforation
        drawEmbossedValue(g, value, pal.main, pal.deep, 35.5);

        // Deep pressed payout rule footer bar (clear of curled corner)
        g.save();
        g.fillStyle = pal.deep;
        rrect(-41, 53.5, 82, 14.5, 4);
        g.fill();
        g.restore();
        text("第二 +1 · 其余 −1", 0, 60.8, 9.5, "#fff3d6");
      },
      click,
      notchY,
      "ticket-" + c + "-" + value,
      flight,
    );
  }

  rect(0, 0, W, H, "#26150ee0");
  if (r.menu === "ticket" || r.pickup) {
    drawTitleBanner(g, x, y - 172, "赛段预测", {
      emblem: "tickets",
      badge: "第 " + r.state.leg + " 赛段",
      badgeColor: "#256150",
      fibre,
    });
    drawHintRibbon(g, x, y - 129, "拿取一张顶牌 · 猜中领先者获得票面金币", {
      icon: "coin",
      size: 13.5,
    });
    colors.forEach((c, i) => {
      const a = x + (i - 2) * 135,
        used = r.state.players
          .flatMap((p) => p.tickets)
          .filter((t) => t.color === c).length;
      if (used === 4) {
        drawPaperTag(g, a, y, "已取完", {
          fill: "rgba(56, 36, 26, 0.85)",
          stroke: "#c9b28a77",
          color: "#d9ccb4",
          size: 14,
          angle: -0.09,
        });
      }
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
      drawPaperTag(g, a, y + 117, "余 " + (4 - used), {
        dots: 4 - used,
        maxDots: 4,
        dotColor: used === 4 ? "#a8987c" : theme[c].light,
        stroke: used === 4 ? "#a8987c55" : "#efb54d77",
        color: used === 4 ? "#c7baa2" : "#ffe39a",
      });
    });
    if (r.pickup) {
      const c = r.pickup,
        i = colors.indexOf(c),
        j = r.before.players
          .flatMap((p) => p.tickets)
          .filter((t) => t.color === c).length,
        p = placement(i, j),
        pose = (time: number) => {
          const { lift, travel, settle } = cardPhases(time / cardDuration);
          return {
            x: x + ((i - 2) * 135 + p.dx) * (1 - travel),
            y:
              y +
              p.dy * (1 - travel) +
              160 * travel -
              32 * lift -
              34 * Math.sin(travel * Math.PI) +
              4 * settle,
            scale: (1 + 0.06 * lift - 0.72 * travel) * (1 - 0.03 * settle),
            angle: p.angle * (1 - travel) - 0.16 * Math.sin(travel * Math.PI),
          };
        };
      const frame = pose(r.time);
      g.save();
      if (!layer) {
        g.translate(frame.x, frame.y);
        g.scale(frame.scale, frame.scale);
      }
      ticket(c, j, 0, 0, frame.angle, undefined, pose);
      g.restore();
      drawHintRibbon(
        g,
        x + 146,
        y + 163,
        r.displayName(r.before.turn) + " 收下" + names[c] + "色票",
        {
          icon: "spark",
          iconColor: theme[c].light,
          size: 14,
        },
      );
    } else pill("返回", x - 54, Math.min(y + 147, H - 56 - bottomInset), 108, () => (r.menu = "main"));
    return;
  }
  if (r.menu === "side") {
    drawTitleBanner(g, x, y - 168, "选择观众牌", {
      emblem: "tile",
      badge: "第 " + r.space + " 格",
      badgeColor: rust,
      light: true,
      badgeSide: "left",
      fibre,
    });

    const archWindow = (w: number, h: number, topY: number) =>
      archPath(g, w, h, topY, 34);

    for (const step of [1, -1] as const) {
      const isSpring = step === 1;
      const col = isSpring ? pine : rust;
      const deep = isSpring ? "#123e31" : "#702415";
      sheet(
        x - 122 * step,
        y - 12,
        196,
        234,
        -step * 0.035,
        col,
        () => {
          text(isSpring ? "折纸弹板" : "折纸沙坑", 0, -90, 22, cream);
          for (const s of [-1, 1]) star(g, s * 61, -90, 5, "#f9cd7e");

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
              star(g, sx, sy, 5, honey);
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

          // Paper medallion and a diagram showing where the moving stack lands.
          const badge = [
            [-22, -41], [22, -41], [34, -29], [34, 7],
            [22, 19], [-22, 19], [-34, 7], [-34, -29],
          ];
          path(badge.map(([a, b]) => [a, b + 3]), deep);
          path(badge, cream);
          g.strokeStyle = honey;
          g.lineWidth = 2;
          g.stroke();
          text(isSpring ? "+1" : "−1", 0, -10, 39, deep);

          text(isSpring ? "沿原方向多走一格" : "沿反方向退回一格", 0, 66, 18, cream);
          rect(-88, 81, 176, 26, cream);
          for (const row of [-1, 0, 1]) {
            const cy = 94 + row * 6;
            const selected = row === -step;
            rect(-56, cy - 2, 18, 4, selected ? col : "#ceb58a");
            if (selected) path([[-64, cy - 3], [-59, cy], [-64, cy + 3]], col);
          }
          text(isSpring ? "叠在最上方" : "放在最下方", 14, 94, 16, deep);
        },
        () => r.act({ type: "tile", step, space: r.space }),
        undefined,
        "tile-" + step,
      );
    }

    // 底部金币提示丝带
    drawHintRibbon(g, x, y + 128, "触发时，牌主获得 1 金币", {
      icon: "coin",
      size: 16,
      textColor: cream,
      minWidth: 238,
    });

    pill("重新选格", x - 70, Math.min(y + 154, H - 56 - bottomInset), 140, () => (r.menu = "tile"));
    return;
  }
  // A closed, anonymous envelope is also used during the private handoff.
  function envelope(w: number, h: number, active: boolean) {
    const u = w / 2 - 8, v = h / 2 - 8;
    path([[-u, v], [0, -9], [u, v]], active ? "#2d100f33" : "#ae744532");
    path([[-u, -v], [0, 14], [u, -v]], "#2d100f44");
    path([[-u, -v], [0, 10], [u, -v]], active ? "#fff1cf24" : cream);
    g.strokeStyle = active ? "#f7d497aa" : "#a16c3677";
    g.lineWidth = 1.25;
    g.beginPath();
    g.moveTo(-u, -v);
    g.lineTo(0, 10);
    g.lineTo(u, -v);
    g.stroke();
  }

  function seal(cx: number, cy: number, active: boolean) {
    dot(cx, cy + 2, 21, active ? "#441e19" : "#946737");
    dot(cx, cy, 21, active ? "#f6c879" : "#cc9b58");
    dot(cx, cy, 18, active ? "#fff1cf" : "#e4ba77");
    if (active) {
      path([[cx - 11, cy], [cx - 8, cy - 3], [cx - 3, cy + 2],
        [cx + 8, cy - 9], [cx + 11, cy - 6], [cx - 3, cy + 8]], ink);
    } else {
      star(g, cx, cy, 10, ink);
    }
  }

  if (r.sealing) {
    const t = cardProgress(r.time);
    const isWin = r.sealing === "winner";
    drawHintRibbon(g, x, y + 132, isWin ? "冠军预测已密封" : "垫底预测已密封", {
      icon: "seal",
      textColor: cream,
      size: 18,
      minWidth: 222,
    });
    sheet(
      x,
      y + 55 - 95 * t,
      180,
      112,
      0.12 - 0.22 * t,
      isWin ? rust : pine,
      () => {
        envelope(180, 112, true);
        seal(0, 8, true);
      },
      undefined,
      undefined,
      "seal-" + r.sealing,
      (time) => {
        const { lift, travel, settle } = cardPhases(time / cardDuration);
        return {
          x,
          y: y + 55 - 16 * lift - 95 * travel + 4 * settle,
          angle: 0.12 - 0.22 * travel,
          scale: 1 + 0.05 * lift - 0.04 * settle,
        };
      },
    );
    return;
  }
  const targetingWinner = r.menu === "winner";
  const accent = targetingWinner ? rust : pine;
  drawTitleBanner(g, x, y - 188, "最终预测", {
    emblem: "seal",
    light: true,
    accent,
    badge: r.displayName(r.state.turn),
    badgeColor: accent,
    fibre,
  });
  for (const [i, side] of (["winner", "loser"] as const).entries()) {
    const count = r.state.bets.filter((b) => b.type === side).length;
    const a = x + (i - 0.5) * 253,
      active = r.menu === side;
    const col = i ? pine : rust;
    // A small stack behind the envelope hints at sealed bets. Only the count
    // is public, never the animals on those cards.
    for (let k = Math.min(count, 3); k > 0; k--) {
      sheet(
        a + (i ? 1 : -1) * k * 3,
        y - 107 + k * 2,
        193,
        96,
        (i ? 1 : -1) * k * 0.018,
        "#be915e",
        () => {},
      );
    }
    sheet(
      a,
      y - 107,
      193,
      96,
      0,
      active ? col : paper,
      () => {
        envelope(193, 96, active);
        seal(-58, 0, active);
        text((i ? "垫底" : "冠军") + "牌堆", 21, -14, 21, active ? cream : col);
        text("已密封 " + count + " 张", 21, 16, 15, active ? cream : ink);
      },
      () => (r.menu = side),
    );
  }
  drawHintRibbon(
    g,
    x,
    y - 26,
    "点选手牌，密封放入" + (targetingWinner ? "冠军" : "垫底") + "牌堆",
    { icon: "seal", textColor: cream, size: 16 },
  );
  const available = legal(r.state);
  colors.forEach((c, i) => {
    const a = x + (i - 2) * 120,
      b = y + 69 + 2 * (i - 2) ** 2;
    const choice = available.find(
      (v) => v.type === r.menu && "color" in v && v.color === c,
    );
    const pal = choice ? theme[c] : { ...mutedTheme, mark: theme[c].mark };
    sheet(
      a,
      b,
      105,
      142,
      (i - 2) * 0.034,
      pal.deep,
      () => {
        drawNameplate(g, pal, c, -50);
        drawArchScene(g, pal, 84, 62, -37, 19, 3, 0.97,
          targetingWinner ? "crown" : "hourglass");

        // Match the chosen envelope and leave spent cards clearly disabled.
        rect(-46, 29, 92, 34, choice ? cream : "#d5cbb8");
        if (choice) {
          rect(-33, 39, 23, 15, accent);
          path([[-33, 39], [-21.5, 48], [-10, 39]], "#fff1cf66");
          dot(-21.5, 48, 3, honey);
          text("密封", 15, 46, 18, accent);
        } else {
          text("已使用", 0, 46, 16, pal.deep);
        }
      },
      choice ? () => r.act(choice) : undefined,
      undefined,
      "final-" + r.menu + "-" + c + "-" + !!choice,
    );
  });
  pill("返回", x - 50, Math.min(y + 164, H - 56 - bottomInset), 100, () => (r.menu = "main"));
}
