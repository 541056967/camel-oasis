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
    customOutline?: number[][],
  ) {
    const u = w / 2,
      v = h / 2;
    const edge = customOutline ?? cardOutline(w, h, notchY);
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
      } else if (!customOutline) {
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
        g.globalAlpha = notchY !== undefined ? 0.19 : 0.14;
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
      } else if (!customOutline) {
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
        dur = r.cardActionDuration,
        watchingOther = dur > cardDuration,
        pose = (time: number) => {
          // 观战他人领票时：先抬起停顿片刻方便看清所选颜色与面值，再平稳飞向底部收票
          const u = watchingOther
            ? time < 0.45
              ? (time / 0.45) * 0.2
              : 0.2 + Math.min(1, (time - 0.45) / (dur - 0.55)) * 0.8
            : time / dur;
          const { lift, travel, settle } = cardPhases(u);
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
        watchingOther ? x : x + 146,
        y + 163,
        r.displayName(r.before.turn) +
          " 领取了" +
          names[c] +
          "色票（+" +
          [5, 3, 2, 2][j] +
          "）",
        {
          icon: "spark",
          iconColor: theme[c].light,
          size: watchingOther ? 16 : 14,
          minWidth: watchingOther ? 260 : 0,
        },
      );
    } else pill("返回", x - 54, Math.min(y + 147, H - 56 - bottomInset), 108, () => (r.menu = "main"));
    return;
  }
  if (r.menu === "side") {
    drawTitleBanner(g, x, y - 170, "选择观众牌", {
      emblem: "tile",
      badge: "第 " + r.space + " 格",
      badgeColor: rust,
      light: true,
      badgeSide: "left",
      fibre,
    });

    // 精致票根圆角轮廓（四角圆润倒角 + 侧腰对称半圆票口 + 右下纸艺卷角，柔和自然不生硬）
    const w = 196,
      h = 228,
      u = w / 2,
      v = h / 2;
    const plaqueOutline = (inset = 0): number[][] => {
      const rx = u - inset,
        ry = v - inset,
        r = Math.max(8, 16 - inset * 0.7),
        ny = 46,
        nr = 6.5;
      const pts: number[][] = [];
      const arc = (cx: number, cy: number, rad: number, a0: number, a1: number, seg = 6) => {
        for (let i = 0; i <= seg; i++) {
          const a = a0 + ((a1 - a0) * i) / seg;
          pts.push([cx + Math.cos(a) * rad, cy + Math.sin(a) * rad]);
        }
      };
      // 顶边与右上圆角
      arc(-rx + r, -ry + r, r, Math.PI, Math.PI * 1.5);
      arc(rx - r, -ry + r, r, -Math.PI / 2, 0);
      // 右腰内凹半圆票口
      arc(rx, ny, nr, -Math.PI / 2, -Math.PI * 1.5, 6);
      // 右下圆角与左下圆角
      arc(rx - r, ry - r, r, 0, Math.PI / 2);
      arc(-rx + r, ry - r, r, Math.PI / 2, Math.PI);
      // 左腰内凹半圆票口
      arc(-rx, ny, nr, Math.PI / 2, -Math.PI / 2, 6);
      return pts;
    };
    const outerPlaque = plaqueOutline(0);
    const innerPlaque = plaqueOutline(5);
    const dashPlaque = plaqueOutline(9);

    const archWindow = (ww: number, hh: number, topY: number) =>
      archPath(g, ww, hh, topY, 34);

    for (const step of [1, -1] as const) {
      const isSpring = step === 1;
      const col = isSpring ? pine : rust;
      const deep = isSpring ? "#113a2d" : "#6c2113";
      const softCol = isSpring ? "#27745d" : "#be5334";
      sheet(
        x - 124 * step,
        y - 10,
        w,
        h,
        -step * 0.045,
        col,
        () => {
          // 圆角票根内衬色面 + 细金虚线边
          path(innerPlaque, col);
          g.save();
          g.beginPath();
          dashPlaque.forEach(([px, py], idx) =>
            idx ? g.lineTo(px, py) : g.moveTo(px, py),
          );
          g.closePath();
          g.strokeStyle = "#f7e2b555";
          g.lineWidth = 1;
          g.setLineDash([3, 3]);
          g.stroke();
          g.restore();

          // 顶部精致小标题 + 两侧小星点（顶部平直，视觉端正舒展）
          text(isSpring ? "折纸弹板" : "折纸沙坑", 0, -86, 17, cream);
          for (const s of [-1, 1]) {
            star(g, s * 49, -86, 3.6, "#f9cd7e");
            g.fillStyle = "#f9cd7e55";
            g.fillRect(s > 0 ? 57 : -71, -86.5, 14, 1);
          }

          // 拱形微缩插画舞台（绿洲弹板跃驼 vs 沙漠流沙陷驼）
          const winTop = -67,
            winH = 107;
          g.save();
          archWindow(160, winH, winTop);
          g.fillStyle = isSpring ? "#f7ebd0" : "#f4ddc0";
          g.fill();
          g.clip();

          // 层次天空渐变
          const sky = g.createLinearGradient?.(0, winTop, 0, winTop + winH);
          if (sky) {
            if (isSpring) {
              sky.addColorStop(0, "#cdebdc");
              sky.addColorStop(0.55, "#f7edd1");
              sky.addColorStop(1, "#eccd97");
            } else {
              sky.addColorStop(0, "#f2bfa0");
              sky.addColorStop(0.55, "#f6e0c2");
              sky.addColorStop(1, "#d99e6c");
            }
            g.fillStyle = sky;
            g.fillRect(-82, winTop - 2, 164, winH + 6);
          } else {
            rect(-82, winTop - 2, 164, winH + 6, isSpring ? "#eef0d8" : "#f2d6b8");
          }

          // 剪纸暖日与薄云
          dot(isSpring ? -42 : 44, -42, 13, isSpring ? "#f6c96c" : "#e58958");
          dot(isSpring ? -42 : 44, -42, 9.5, isSpring ? "#ffefc1" : "#f7be86");
          for (const [cx0, cy0, cw] of isSpring
            ? [
                [26, -46, 20],
                [-12, -52, 15],
              ]
            : [
                [-34, -46, 22],
                [10, -51, 16],
              ]) {
            path(
              [
                [cx0 - cw, cy0],
                [cx0 - cw * 0.4, cy0 - 5],
                [cx0 + cw * 0.2, cy0 - 3],
                [cx0 + cw, cy0],
              ],
              "#fff8e2bb",
            );
          }

          if (isSpring) {
            // 远景叠纸沙丘 + 绿洲水洼
            path(
              [
                [-82, 46],
                [-40, 12],
                [8, 28],
                [56, 8],
                [82, 46],
              ],
              "#dfc08a",
            );
            path(
              [
                [-82, 46],
                [-16, 22],
                [38, 30],
                [82, 18],
                [82, 46],
              ],
              "#cfa568",
            );
            // 绿洲迷你水湾
            g.beginPath();
            g.ellipse(-44, 35, 22, 6, 0, 0, Math.PI * 2);
            g.fillStyle = "#52b3a8";
            g.fill();
            g.beginPath();
            g.ellipse(-44, 34, 15, 3.5, 0, 0, Math.PI * 2);
            g.fillStyle = "#9de0d4";
            g.fill();

            // 左侧折纸棕榈树
            path([[-62, 34], [-59, 6], [-56, 6], [-58, 34]], "#8f552e");
            for (const [dx, dy, c0] of [
              [-16, -4, "#256d57"],
              [14, -6, "#2f8569"],
              [-10, -14, "#4aa47f"],
              [10, -14, "#3b9272"],
            ] as const) {
              path(
                [
                  [-58, 6],
                  [-58 + dx * 0.6, 6 + dy - 4],
                  [-58 + dx, 6 + dy + 2],
                  [-58 + dx * 0.45, 6 + dy + 3],
                ],
                c0,
              );
            }

            // 中央风琴折纸弹板（呼应棋盘上的绿色折叠弹板 3D 模型）
            path([[-30, 38], [22, 38], [26, 43], [-34, 43]], "#e8cf9d");
            for (let k = 0; k < 5; k++) {
              const bx = -26 + k * 9.5;
              const peak = k % 2 === 0 ? 22 : 34;
              const nextPeak = k % 2 === 0 ? 34 : 22;
              path(
                [
                  [bx, peak],
                  [bx + 9.5, nextPeak],
                  [bx + 9.5, 38],
                  [bx, 38],
                ],
                k % 2 === 0 ? "#24745e" : "#6db796",
              );
            }

            // 弹射弧线轨迹（虚线抛物线 + 前冲折纸小箭头）
            g.save();
            g.strokeStyle = "#195c4c88";
            g.lineWidth = 1.6;
            g.setLineDash([3.5, 3]);
            g.beginPath();
            g.moveTo(-8, 22);
            g.quadraticCurveTo(18, -28, 48, -6);
            g.stroke();
            g.restore();
            path([[51, -4], [41, -11], [44, -4], [40, 2]], col);

            // 腾空跃起的折纸小骆驼插画！
            g.save();
            g.translate(14, -4);
            g.rotate(-0.22);
            g.scale(0.68, 0.68);
            drawOrigamiCamel(g, theme.green, false);
            g.restore();

            // 欢呼金色星芒
            star(g, -22, -16, 4.2, honey);
            star(g, 46, -26, 3.6, honey);
          } else {
            // 远景炽热沙丘 + 仙人掌剪影
            path(
              [
                [-82, 46],
                [-44, 10],
                [6, 26],
                [54, 10],
                [82, 46],
              ],
              "#dfa371",
            );
            path(
              [
                [-82, 46],
                [-20, 20],
                [34, 24],
                [82, 16],
                [82, 46],
              ],
              "#cf8b57",
            );
            // 远景折纸仙人掌
            path([[54, 24], [54, 4], [59, 4], [59, 24]], "#4f7c54");
            path([[50, 15], [50, 9], [54, 9], [54, 15]], "#3e6844");
            path([[59, 13], [63, 13], [63, 7], [59, 7]], "#5e8f62");

            // 中心同心折纸流沙漏斗（呼应棋盘沙坑 3D 模型）
            for (const [rx0, ry0, c0] of [
              [54, 18, "#c7784d"],
              [38, 12, "#a35030"],
              [22, 7, "#6c2416"],
            ] as const) {
              g.beginPath();
              g.ellipse(0, 32, rx0, ry0, 0, 0, Math.PI * 2);
              g.fillStyle = c0;
              g.fill();
            }
            // 四角折纸坑沿碎纸片
            for (const [px0, py0, rot0] of [
              [-34, 18, -0.4],
              [30, 14, 0.5],
              [20, 4, -0.3],
            ]) {
              g.save();
              g.translate(px0, py0);
              g.rotate(rot0);
              path([[-5, 0], [5, -2], [1, 5]], "#f2c38d");
              g.restore();
            }

            // 左侧斜插警示三角小红旗
            g.save();
            g.translate(-55, 24);
            g.rotate(-0.18);
            rect(-1, -30, 2.2, 34, ink);
            path([[1, -30], [18, -23], [1, -16]], rust);
            g.restore();

            // 踩中沙坑后仰退步的折纸小骆驼插画！
            g.save();
            g.translate(6, 8);
            g.rotate(0.18);
            g.scale(0.68, 0.68);
            drawOrigamiCamel(g, theme.red, false);
            g.restore();

            // 反向折返虚线箭头
            g.save();
            g.strokeStyle = "#8a2917aa";
            g.lineWidth = 1.6;
            g.setLineDash([3.5, 3]);
            g.beginPath();
            g.moveTo(28, -22);
            g.quadraticCurveTo(0, -34, -32, -16);
            g.stroke();
            g.restore();
            path([[-36, -14], [-26, -21], [-28, -14], [-24, -8]], rust);
          }

          // 拱窗内阴影纵深
          g.strokeStyle = "#3a1e1038";
          g.lineWidth = 5;
          archWindow(160, winH, winTop);
          g.stroke();
          g.restore();

          // 拱窗细金描边
          g.save();
          g.strokeStyle = honey;
          g.lineWidth = 1.4;
          archWindow(160, winH, winTop);
          g.stroke();
          g.restore();

          // 右上角精致菱圆徽章（不遮挡中央小骆驼插画，字号收敛有呼吸感）
          const bx = isSpring ? -52 : 52,
            by = -44;
          g.save();
          g.shadowColor = "#2a120655";
          g.shadowBlur = 4;
          g.shadowOffsetY = 2;
          dot(bx, by, 18.5, deep);
          g.restore();
          dot(bx, by - 1, 17, honey);
          dot(bx, by - 1, 14.5, cream);
          text(isSpring ? "+1" : "−1", bx, by - 0.5, 16, deep);

          // 腰部撕裂压痕线（衔接两侧票口）
          g.save();
          g.strokeStyle = "#f7e2b555";
          g.lineWidth = 1;
          g.setLineDash([3, 3]);
          g.beginPath();
          g.moveTo(-u + 12, 46);
          g.lineTo(u - 12, 46);
          g.stroke();
          g.restore();

          // 底部精炼说明区（字号下调至 13.5 / 12.5，留足边距不显笨重）
          text(
            isSpring ? "沿原方向多走一格" : "沿反方向退回一格",
            0,
            63,
            13.5,
            cream,
          );

          // 圆角叠放示意图胶囊条
          g.save();
          rrect(-64, 77, 128, 22, 11);
          g.fillStyle = cream;
          g.fill();
          g.strokeStyle = softCol + "88";
          g.lineWidth = 1;
          g.stroke();
          g.restore();
          for (const row of [-1, 0, 1]) {
            const cy = 88 + row * 4.8;
            const selected = row === -step;
            rect(-44, cy - 1.5, 14, 3, selected ? col : "#d3bb92");
            if (selected)
              path(
                [
                  [-50, cy - 2.6],
                  [-46, cy],
                  [-50, cy + 2.6],
                ],
                col,
              );
          }
          text(isSpring ? "叠在最上方" : "放在最下方", 12, 88.5, 12.5, deep);
        },
        () => r.act({ type: "tile", step, space: r.space }),
        undefined,
        "tile-v3-" + step,
        undefined,
        outerPlaque,
      );
    }

    // 底部金币提示丝带
    drawHintRibbon(g, x, y + 129, "触发时，牌主获得 1 金币", {
      icon: "coin",
      size: 14,
      textColor: cream,
      minWidth: 220,
    });

    pill("重新选格", x - 68, Math.min(y + 154, H - 56 - bottomInset), 136, () => (r.menu = "tile"));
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
    const dur = r.cardActionDuration;
    const watchingOther = dur > cardDuration;
    const t = cardProgress(r.time, dur);
    const isWin = r.sealing === "winner";
    if (watchingOther) {
      drawTitleBanner(g, x, y - 166, "终局预测", {
        emblem: "seal",
        light: true,
        accent: isWin ? rust : pine,
        badge: r.displayName(r.before.turn),
        badgeColor: isWin ? rust : pine,
        fibre,
      });
    }
    drawHintRibbon(
      g,
      x,
      y + 132,
      watchingOther
        ? r.displayName(r.before.turn) +
            " 密封了" +
            (isWin ? "冠军" : "垫底") +
            "预测"
        : isWin
          ? "冠军预测已密封"
          : "垫底预测已密封",
      {
        icon: "seal",
        textColor: cream,
        size: 18,
        minWidth: 248,
      },
    );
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
        const u = watchingOther
          ? time < 0.35
            ? (time / 0.35) * 0.2
            : 0.2 + Math.min(1, (time - 0.35) / (dur - 0.55)) * 0.8
          : time / dur;
        const { lift, travel, settle } = cardPhases(u);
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
