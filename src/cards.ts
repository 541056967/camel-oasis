import { CardLayer, cardProgress } from "./card-layer";
import { drawHintRibbon, drawPaperTag, drawTitleBanner } from "./prompts";
import { colors, Color, legal } from "./rules/index";
import type { Race, Label, Button } from "./race";
import type { Hit } from "./table";

import { camelInks as inks, camelNames as names } from "./theme";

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
    emblemSides: number;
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
    emblemSides: 4,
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
    emblemSides: 3,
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
    emblemSides: 5,
  },
  yellow: {
    main: "#af691b",
    deep: "#74410d",
    light: "#dc9942",
    skyTop: "#f7dfb3",
    skyMid: "#fbf0d3",
    skyBot: "#e8c488",
    sun: "#e29a3b",
    duneFar: "#d8a665",
    duneNear: "#b97f3f",
    emblemSides: 6,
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
    emblemSides: 7,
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
  emblemSides: 4,
};

const paper = "#f7e2b5",
  cream = "#fff3d6",
  ink = "#43261b",
  honey = "#efb54d",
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
  pal: { main: string; deep: string; light: string; emblemSides: number },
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

  // Origami saddle flap (cream reverse paper + golden inner trim + unique polygon emblem)
  poly(
    g,
    [
      [-16, -6.5],
      [6, -6.5],
      [-5, 6.5],
    ],
    cream,
  );
  poly(
    g,
    [
      [-13, -5.8],
      [3.5, -5.8],
      [-5, 4.2],
    ],
    honey,
  );
  if (detailed) {
    const n = pal.emblemSides;
    const pts: number[][] = [];
    for (let i = 0; i < n; i++) {
      const a = (i * Math.PI * 2) / n - Math.PI / 2;
      pts.push([-5 + Math.cos(a) * 3.1, -1.8 + Math.sin(a) * 3.1]);
    }
    poly(g, pts, ink);
  }

  // Crisp paper eye + highlight glint
  circle(g, 23.5, -21, 1.8, "#291e1a");
  circle(g, 24.1, -21.5, 0.65, cream);
}

// Layered papercut desert vignette framed inside an Arabian pointed arch cutout.
function drawArchScene(
  g: CanvasRenderingContext2D,
  pal: (typeof theme)[Color] | typeof mutedTheme,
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
  circle(g, -36, cy, 2, honey);
  circle(g, 36, cy, 2, honey);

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
  label(names[c] + "骆驼", 0, -58, 15, cream, true);
  // Arch cutout with folded camel
  drawArchScene(g, pal, 80, 62, -45, 19, -7, 0.86);
  // Embossed ticket score seal
  drawEmbossedValue(g, value, pal.main, pal.deep, 32);
  // Footer strip (leaves clean breathing room for the curled bottom-right corner)
  g.fillStyle = pal.deep;
  g.fillRect(-43, 51, 86, 16);
  label("二 +1 · 其余 −1", -1, 59, 9.5, cream, true);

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
      path(edge, paper);
      g.clip();
      rect(-u + 4, -v + 4, w - 8, h - 8, col);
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
        g.globalAlpha = 0.19;
        g.globalCompositeOperation = "multiply";
        g.drawImage(fibre, -u, -v, w, h);
        g.globalCompositeOperation = "source-over";
        g.globalAlpha = 1;
      }
      // Curled paper corner
      const curl = notchY !== undefined ? 10 : 12;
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
        text(names[c] + "骆驼", 0, -58, 15, cream);
        for (const s of [-1, 1]) {
          path(
            [
              [s * 30, -58],
              [s * 33, -61],
              [s * 36, -58],
              [s * 33, -55],
            ],
            honey,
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
        text("第二 +1 · 其余 −1", 0, 60.8, 9.5, cream);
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
          const t = cardProgress(time);
          return {
            x: x + ((i - 2) * 135 + p.dx) * (1 - t),
            y: y + p.dy * (1 - t) + 160 * t - 45 * Math.sin(t * Math.PI),
            scale: 1 - 0.72 * t,
            angle: p.angle * (1 - t) - 0.16 * Math.sin(t * Math.PI),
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
        x + 92,
        y + 163,
        r.displayName(r.before.turn) + " 收下" + names[c] + "色票",
        {
          icon: "spark",
          iconColor: theme[c].light,
          size: 14,
        },
      );
    } else pill("返回", x - 54, y + 147, 108, () => (r.menu = "main"));
    return;
  }
  if (r.menu === "side") {
    drawTitleBanner(g, x, y - 168, "选择观众牌", {
      emblem: "tile",
      badge: "第 " + r.space + " 格",
      badgeColor: "#9c4123",
      badgeSide: "left",
      fibre,
    });

    const archWindow = (w: number, h: number, topY: number) =>
      archPath(g, w, h, topY, 34);

    for (const step of [1, -1] as const) {
      const isSpring = step === 1;
      const col = isSpring ? inks.green : inks.red;
      const deep = isSpring ? "#184235" : "#782818";
      const accent = isSpring ? "#49a078" : "#d96b43";
      sheet(
        x - 122 * step,
        y - 12,
        196,
        234,
        -step * 0.06,
        col,
        () => {
          // 压痕虚线内框
          g.save();
          g.strokeStyle = "#f7e2b544";
          g.lineWidth = 1;
          g.setLineDash([4, 4]);
          g.strokeRect(-86, -104, 172, 208);
          g.restore();

          // 卡片标题 + 两侧小菱形
          text(isSpring ? "折纸弹板" : "折纸沙坑", 0, -88, 19, "#fff4d9");
          for (const s of [-1, 1]) {
            path(
              [
                [s * 52, -88],
                [s * 56, -92],
                [s * 60, -88],
                [s * 56, -84],
              ],
              honey,
            );
          }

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

          // 中央立体火漆/纸徽章（+1 / -1 复古衬线浮雕数字）
          g.save();
          g.shadowColor = "#2a140866";
          g.shadowBlur = 6;
          g.shadowOffsetY = 3;
          dot(0, -10, 32, deep);
          g.restore();
          dot(0, -11, 30, honey);
          dot(0, -11, 26, "#fff5db");
          g.save();
          g.strokeStyle = accent;
          g.lineWidth = 1.2;
          g.setLineDash([2.5, 2.5]);
          g.beginPath();
          g.arc(0, -11, 22.5, 0, Math.PI * 2);
          g.stroke();
          g.restore();

          // 手工排版符号 + 大号衬线数字（带轻微浮雕投影与高光）
          g.save();
          g.textAlign = "center";
          g.textBaseline = "middle";
          g.font = "900 22px " + serif;
          g.fillStyle = "#e6cfa3";
          g.fillText(isSpring ? "+" : "−", -11, -10);
          g.fillStyle = accent;
          g.fillText(isSpring ? "+" : "−", -11, -12);
          g.font = "900 38px " + serif;
          g.fillStyle = "#e6cfa3";
          g.fillText("1", 7, -7);
          g.fillStyle = deep;
          g.fillText("1", 6, -9);
          g.fillStyle = col;
          g.fillText("1", 6, -10.5);
          g.restore();

          // 底部规则说明区
          text(
            isSpring ? "沿行进方向多走一格" : "沿反方向退回一格",
            0,
            68,
            14,
            "#fff4d9",
          );
          // 叠放位置小标签
          g.save();
          g.fillStyle = deep;
          rrect(-58, 81, 116, 22, 11);
          g.fill();
          g.restore();
          text(isSpring ? "▲ 叠在最上方" : "▼ 放在最下方", 0, 92, 13, honey);
        },
        () => r.act({ type: "tile", step, space: r.space }),
        undefined,
        "tile-" + step,
      );
    }

    // 底部金币提示丝带
    drawHintRibbon(g, x, y + 128, "触发时，牌主获得 1 金币", {
      icon: "coin",
      size: 14,
      minWidth: 238,
    });

    pill("重新选格", x - 70, y + 154, 140, () => (r.menu = "tile"));
    return;
  }
  if (r.sealing) {
    const t = cardProgress(r.time);
    const isWin = r.sealing === "winner";
    drawHintRibbon(g, x, y + 120, isWin ? "冠军预测已加盖火漆密封" : "垫底预测已加盖火漆密封", {
      icon: "seal",
      accent: isWin ? "#efb54dcc" : "#c099b7cc",
      textColor: "#fff2d0",
      size: 17,
      minWidth: 256,
    });
    sheet(
      x,
      y + 55 - 95 * t,
      180,
      112,
      0.12 - 0.22 * t,
      isWin ? "#8e4d26" : "#5c3f55",
      () => {
        // Folded envelope flap with crisp paper seam
        path(
          [
            [-82, -48],
            [0, 14],
            [82, -48],
          ],
          isWin ? "#b56e3f" : "#7a5772",
        );
        g.strokeStyle = "#f7e2b588";
        g.lineWidth = 1.2;
        g.beginPath();
        g.moveTo(-82, -48);
        g.lineTo(0, 14);
        g.lineTo(82, -48);
        g.stroke();
        // Wax seal
        dot(0, 6, 24, "#591d14");
        dot(0, 3, 21, "#b83f26");
        dot(0, 3, 16.5, "#9c2f1b");
        text(isWin ? "♛" : "◆", 0, 3, 18, honey);
      },
      undefined,
      undefined,
      "seal-" + r.sealing,
      (time) => {
        const progress = cardProgress(time);
        return {
          x,
          y: y + 55 - 95 * progress,
          angle: 0.12 - 0.22 * progress,
          scale: 1,
        };
      },
    );
    return;
  }
  drawTitleBanner(g, x, y - 188, "最终预测", {
    emblem: "seal",
    accent: r.menu === "winner" ? "#914f27" : "#5e3f56",
    badge: r.displayName(r.state.turn),
    badgeColor: r.menu === "winner" ? "#9c4123" : "#644468",
    fibre,
  });
  for (const [i, side] of (["winner", "loser"] as const).entries()) {
    const count = r.state.bets.filter((b) => b.type === side).length;
    const a = x + (i - 0.5) * 253,
      active = r.menu === side;
    const col = i ? "#5e3f56" : "#914f27";
    const flapCol = i ? "#77526d" : "#b1683a";
    for (const k of [2, 1]) {
      sheet(
        a + (i ? 1 : -1) * k * 4,
        y - 103 + k * 3,
        195,
        94,
        (i ? 1 : -1) * (k === 2 ? 0.13 : -0.09),
        k === 2 ? "#a47645" : "#bd8b56",
        () => {},
      );
    }
    for (let j = Math.min(count, 5); j >= 0; j--) {
      const p = placement(i + 2, j);
      sheet(
        a + p.dx,
        y - 107 + p.dy * 0.55,
        193,
        96,
        p.angle * 0.76,
        col,
        () => {
          if (j) return;
          // Folded envelope V-flap crease across top
          path(
            [
              [-88, -40],
              [0, 6],
              [88, -40],
            ],
            flapCol,
          );
          g.strokeStyle = active ? "#ffdf96aa" : "#f7e2b544";
          g.lineWidth = 1.1;
          g.beginPath();
          g.moveTo(-88, -40);
          g.lineTo(0, 6);
          g.lineTo(88, -40);
          g.stroke();
          // Wax seal emblem on left
          dot(-58, 2, 22, "#4a1e15");
          dot(-58, -1, 19.5, active ? "#c44525" : "#6f4033");
          g.save();
          g.strokeStyle = active ? "#ffe39d" : "#d6b58288";
          g.lineWidth = 1.1;
          g.beginPath();
          g.arc(-58, -1, 15.2, 0, Math.PI * 2);
          g.stroke();
          g.restore();
          text(active ? "✓" : i ? "◆" : "♛", -58, -1, 17, "#ffdf9e");
          text(
            (i ? "垫底" : "冠军") + "牌堆",
            22,
            -13,
            18,
            active ? "#ffe28a" : cream,
          );
          // Count pill
          g.save();
          g.fillStyle = "#2b160d66";
          rrect(-22, 4, 88, 20, 10);
          g.fill();
          g.restore();
          text("已密封 " + count + " 张", 22, 14, 12.5, active ? honey : paper);
        },
        j ? undefined : () => (r.menu = side),
      );
    }
  }
  drawHintRibbon(
    g,
    x,
    y - 26,
    "点选手牌，密封放入" + (r.menu === "winner" ? "冠军" : "垫底") + "牌堆",
    {
      icon: r.menu === "winner" ? "crown" : "hourglass",
      iconColor: r.menu === "winner" ? honey : "#d4b2d8",
      accent: r.menu === "winner" ? "#efb54d99" : "#b88ec099",
      size: 14,
    },
  );
  const available = legal(r.state);
  const targetingWinner = r.menu === "winner";
  colors.forEach((c, i) => {
    const a = x + (i - 2) * 120,
      b = y + 61 + 5 * (i - 2) ** 2;
    const choice = available.find(
      (v) => v.type === r.menu && "color" in v && v.color === c,
    );
    const pal = choice ? theme[c] : mutedTheme;
    sheet(
      a,
      b,
      105,
      142,
      (i - 2) * 0.087,
      pal.main,
      () => {
        // Secret dossier header
        text(names[c] + "骆驼", 0, -51, 14.5, choice ? cream : "#dcd2bf");

        // Arch cutout with multi-facet origami camel & winner/loser sky emblem
        drawArchScene(
          g,
          pal,
          80,
          64,
          -39,
          19,
          2,
          0.88,
          targetingWinner ? "crown" : "hourglass",
        );

        // Envelope V-flap decorative fold at bottom of card
        path(
          [
            [-43, 30],
            [0, 44],
            [43, 30],
            [43, 62],
            [-43, 62],
          ],
          pal.deep,
        );
        g.strokeStyle = choice ? "#efb54d66" : "#d8ccb644";
        g.lineWidth = 1;
        g.beginPath();
        g.moveTo(-43, 30);
        g.lineTo(0, 44);
        g.lineTo(43, 30);
        g.stroke();

        // Wax seal action pill
        if (choice) {
          g.save();
          g.shadowColor = "#1f0e0688";
          g.shadowBlur = 4;
          g.shadowOffsetY = 2;
          rrect(-33, 35, 66, 23, 11.5);
          g.fillStyle = targetingWinner ? "#b83f26" : "#5e3d62";
          g.fill();
          g.restore();
          g.save();
          g.strokeStyle = honey;
          g.lineWidth = 1.1;
          rrect(-33, 35, 66, 23, 11.5);
          g.stroke();
          g.restore();
          circle(g, -21, 46.5, 4.5, honey);
          circle(g, -21, 46.5, 2.2, cream);
          text("密 封", 6, 46.5, 13, cream);
        } else {
          rrect(-33, 36, 66, 21, 10.5);
          g.fillStyle = "#3f3830";
          g.fill();
          text("已使用", 0, 46.5, 12.5, "#c5baa7");
        }
      },
      choice ? () => r.act(choice) : undefined,
      undefined,
      "final-" + r.menu + "-" + c + "-" + !!choice,
    );
  });
  pill("返回", x - 50, y + 164, 100, () => (r.menu = "main"));
}
