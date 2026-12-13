import { drawCamelThumb } from "./cards";
import type { Hit } from "./table";
import type { Label, Button } from "./race";

export type LobbyPage = "home" | "local" | "matching";

export function drawLobby(
  g: CanvasRenderingContext2D,
  left: number,
  right: number,
  height: number,
  label: Label,
  pill: Button,
  hit: Hit,
  fibre: CanvasImageSource | undefined,
  page: LobbyPage,
  navigate: (page: LobbyPage) => void,
  seats: number,
  select: (n: number) => void,
  start: () => void,
  friends: () => void,
  saved: string | undefined,
  resume: () => void,
  bottomInset = 0,
) {
  const x = (left + right) / 2,
    y = height / 2;
  const ink = "#40271c",
    cream = "#fff1cf",
    rust = "#a13d26",
    pine = "#195c4c",
    gold = "#d79940";
  function paper(points: number[][], color: string) {
    g.beginPath();
    points.forEach(([u, v], i) => (i ? g.lineTo(u, v) : g.moveTo(u, v)));
    g.closePath();
    g.fillStyle = color;
    g.fill();
  }
  function sheet(edge: number[][], color: string, shadow: number) {
    g.save();
    g.shadowColor = "#4d260e77";
    g.shadowBlur = shadow;
    g.shadowOffsetY = shadow * 0.6;
    paper(edge, color);
    if (fibre) {
      g.clip();
      g.shadowColor = "transparent";
      g.globalAlpha = 0.14;
      const xs = edge.map((p) => p[0]),
        ys = edge.map((p) => p[1]);
      const l = Math.min(...xs),
        t = Math.min(...ys);
      g.drawImage(fibre, l, t, Math.max(...xs) - l, Math.max(...ys) - t);
    }
    g.restore();
  }

  function fold(u: number, v: number, size: number, color: string) {
    paper(
      [
        [u - size, v],
        [u, v + size],
        [u - size - 3, v + size + 3],
      ],
      "#6e391e44",
    );
    paper(
      [
        [u - size, v],
        [u, v + size],
        [u - size, v + size],
      ],
      color,
    );
  }

  // Fold the ends behind the printed face, keeping the type flat and clear.
  function ribbon(title: string, cy: number, large = false) {
    const w = large ? 158 : 102,
      h = large ? 39 : 24,
      tail = large ? 42 : 35;
    g.save();
    g.translate(0, cy);
    for (const side of [-1, 1]) {
      g.save();
      g.scale(side, 1);
      g.translate(w, 0);
      paper(
        [
          [-16, -h + 11],
          [tail, -h + 11],
          [tail - 16, 8],
          [tail, h + 7],
          [-16, h + 7],
        ],
        "#7e2b1a",
      );
      paper(
        [
          [0, -h + 11],
          [tail, -h + 11],
          [tail - 16, 8],
          [0, h],
        ],
        "#b34828",
      );
      paper(
        [
          [-16, h + 7],
          [0, h],
          [0, h - 12],
          [-16, h - 4],
        ],
        "#542116",
      );
      g.restore();
    }
    sheet(
      [
        [-w, -h],
        [w, -h],
        [w, h],
        [-w, h],
      ],
      rust,
      5,
    );
    g.fillStyle = "#edb96a";
    g.fillRect(-w, -h + 3, w * 2, 1);
    g.fillRect(-w, h - 4, w * 2, 1);
    for (const side of [-1, 1]) {
      const u = side * (w - 15);
      paper(
        [
          [u - 6, 0],
          [u, -6],
          [u + 6, 0],
          [u, 6],
        ],
        gold,
      );
      paper(
        [
          [u, 0],
          [u, -6],
          [u + 6, 0],
        ],
        cream,
      );
    }
    if (large) {
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.font = "900 57px 'Songti SC', serif";
      for (const [i, ch] of Array.from(title).entries()) {
        const u = (i - 1.5) * 62;
        g.fillStyle = "#612518";
        g.fillText(ch, u, 3);
        g.fillStyle = cream;
        g.fillText(ch, u, 0);
      }
    } else label(title, 0, 0, 26, cream, true);
    g.restore();
  }

  function action(
    cx: number,
    cy: number,
    width: number,
    title: string,
    primary: boolean,
    fn: () => void,
  ) {
    const w = width / 2;
    const edge = [
      [-w, -23],
      [w - 12, -23],
      [w, -11],
      [w, 23],
      [-w, 23],
    ];
    g.save();
    g.translate(cx, cy);
    sheet(edge, primary ? rust : "#ecd4a4", 5);
    fold(w, -23, 12, primary ? "#ed9a59" : "#bd8647");
    const fg = primary ? cream : ink;
    label(title, primary ? -8 : 8, 0, 20, fg, true);
    g.scale(primary ? 1 : -1, 1);
    g.translate(w - 20, 0);
    paper(
      [
        [-6, -8],
        [6, 0],
        [-6, 8],
        [-3, 0],
      ],
      fg,
    );
    g.restore();
    hit(
      edge.map(([u, v]) => [x + cx + u, y + cy + v]),
      fn,
    );
  }

  if (page !== "home") {
    const local = page === "local";
    const w = local ? 292 : 260,
      h = local ? 133 : 116;
    const edge = [
      [-w, -h],
      [w - 20, -h],
      [w, -h + 20],
      [w, h],
      [-w, h],
    ];
    g.save();
    g.translate(x, y);
    g.fillStyle = "#29180f88";
    g.fillRect(-x, -y, g.canvas.width * 2, height);
    g.save();
    g.translate(0, 4);
    g.rotate(-0.013);
    sheet(edge, "#b78149", 13);
    g.restore();
    sheet(edge, cream, 5);
    for (const side of [-1, 1]) {
      g.save();
      g.scale(side, 1);
      paper(
        [
          [w, h - 61],
          [w, h],
          [w - 116, h],
        ],
        "#f1cf94",
      );
      paper(
        [
          [w, h - 34],
          [w, h],
          [w - 77, h],
        ],
        "#dfae69",
      );
      paper(
        [
          [w - 65, h - 21],
          [w - 21, h - 28],
          [w, h],
          [w - 101, h],
        ],
        "#f4dba9",
      );
      g.restore();
    }
    g.strokeStyle = "#c28b4b";
    g.lineWidth = 1;
    g.strokeRect(-w + 10, -h + 10, w * 2 - 20, h * 2 - 20);
    fold(w, -h, 20, "#d6a565");
    ribbon(local ? "本地模式" : "快速匹配", -h + 6);
    if (!local) {
      g.fillStyle = "#efb253";
      g.beginPath();
      g.arc(0, -46, 22, 0, Math.PI * 2);
      g.fill();
      paper(
        [
          [-132, -20],
          [-58, -38],
          [30, -23],
          [78, -35],
          [132, -20],
        ],
        "#ecc588",
      );
      paper(
        [
          [-92, -20],
          [5, -34],
          [90, -20],
        ],
        "#d69a50",
      );
      for (const side of [-1, 1]) {
        g.save();
        g.scale(side, 1);
        drawCamelThumb(g, side === 1 ? "green" : "red", 38, -40, 0.96);
        g.restore();
      }
      label("匹配即将开放，先邀请好友来一局吧", 0, 8, 20, ink, true);
      action(-89, 63, 146, "返回大厅", false, () => navigate("home"));
      action(81, 63, 162, "好友房", true, friends);
      g.restore();
      return;
    }
    label("选择同屏人数", 0, -78, 18, ink, true);
    for (const side of [-1, 1]) {
      g.fillStyle = gold;
      g.fillRect(side * 108 - 33, -79, 66, 1);
      const dx = side * 72;
      paper(
        [
          [dx - 4, -78],
          [dx, -82],
          [dx + 4, -78],
          [dx, -74],
        ],
        gold,
      );
    }
    const colors = ["blue", "red", "green", "purple", "yellow", "blue"] as const;
    for (let i = 0; i < 6; i++) {
      const count = i + 3,
        chosen = count === seats;
      const cx = (i - 2.5) * 87,
        cy = chosen ? -7 : 1;
      g.save();
      g.translate(cx, cy);

      const edge = [
        [-37, -47],
        [37, -47],
        [37, 7],
        [33, 11],
        [37, 15],
        [37, 47],
        [-37, 47],
        [-37, 15],
        [-33, 11],
        [-37, 7],
      ];
      sheet(edge, chosen ? pine : "#fff4d6", chosen ? 9 : 4);
      g.strokeStyle = chosen ? "#f4c779" : "#c59862";
      g.lineWidth = 1;
      g.strokeRect(-33, -43, 66, 86);
      g.save();
      g.beginPath();
      g.rect(-31, -41, 62, 48);
      g.clip();
      g.fillStyle = "#f9deb0";
      g.fillRect(-31, -41, 62, 48);
      g.fillStyle = "#e9aa52";
      g.beginPath();
      g.arc(12, -24, 12, 0, Math.PI * 2);
      g.fill();
      paper(
        [
          [-32, -10],
          [-12, -20],
          [12, -8],
          [32, -16],
          [32, 8],
          [-32, 8],
        ],
        "#dfac71",
      );
      paper(
        [
          [-32, -4],
          [2, -13],
          [32, -4],
          [32, 8],
          [-32, 8],
        ],
        "#efc58a",
      );
      drawCamelThumb(g, colors[i], 0, -10, 0.81);
      g.restore();
      g.fillStyle = chosen ? "#f4c779" : "#c59862";
      for (let k = -29; k < 30; k += 5) g.fillRect(k, 11, 3, 1);
      label(count + " 人", 0, 27, 21, chosen ? cream : ink, true);
      if (chosen) {
        g.fillStyle = pine;
        g.beginPath();
        g.arc(30, -40, 11, 0, 2 * Math.PI);
        g.fill();
        g.strokeStyle = cream;
        g.lineWidth = 2;
        g.stroke();
        g.beginPath();
        g.moveTo(25, -40);
        g.lineTo(29, -36);
        g.lineTo(35, -44);
        g.stroke();
      }
      g.restore();
      hit(
        [
          [cx - 41, -59],
          [cx + 41, -59],
          [cx + 41, 50],
          [cx - 41, 50],
        ].map(([u, v]) => [x + u, y + v]),
        () => select(count),
      );
    }

    action(-101, 87, 144, "返回大厅", false, () => navigate("home"));
    action(84, 87, 176, "开始比赛", true, start);
    g.restore();
    return;
  }
  // Layer the title like cut lettering on the sand.
  g.save();
  g.translate(x, 67);
  g.rotate(-0.027);
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.lineJoin = "round";
  g.font = "900 61px 'Songti SC', serif";
  for (const [i, ch] of Array.from("骆驼快跑").entries()) {
    g.save();
    g.translate((i - 1.5) * 65, [0, -5, 0, -4][i]);
    g.rotate([-0.07, 0.04, -0.035, 0.075][i]);
    g.lineWidth = 10;
    g.strokeStyle = "#733a22";
    g.strokeText(ch, 0, 5);
    g.strokeStyle = cream;
    g.strokeText(ch, 0, 0);
    g.fillStyle = i < 2 ? "#ad4222" : "#873821";
    g.fillText(ch, 0, 0);
    g.restore();
  }
  g.restore();

  const spacing = Math.min(220, (right - left) / 3),
    half = spacing / 2 - 9;
  const baseline = height - 76 - bottomInset;
  const options = [
    {
      name: "本地模式",
      hint: "3–8 人同屏",
      color: "#236251",
      open: () => navigate("local"),
    },
    {
      name: "快速匹配",
      hint: "即将开放",
      color: "#66594d",
      open: () => navigate("matching"),
    },
    { name: "好友房", hint: "创建或加入", color: "#a14129", open: friends },
  ];
  options.forEach(({ name, hint, color, open }, i) => {
    const cx = x + (i - 1) * spacing,
      cy = baseline + (i === 1 ? -4 : 0),
      a = [-0.029, 0.012, 0.025][i];
    const edge = [
      [-half, -39],
      [half - 12, -40],
      [half, -28],
      [half - 1, 38],
      [-half + 2, 40],
    ];
    g.save();
    g.translate(cx, cy);
    g.rotate(a);
    g.shadowColor = "#4b210c77";
    g.shadowBlur = 7;
    g.shadowOffsetY = 5;
    paper(edge, "#9a683f");
    g.shadowColor = "transparent";
    g.translate(0, -3);
    paper(edge, cream);
    g.save();
    g.clip();
    g.fillStyle = color;
    g.fillRect(-half, -40, 67, 81);
    if (fibre) {
      g.globalAlpha = 0.14;
      g.drawImage(fibre, -half, -40, half * 2, 80);
    }
    g.restore();
    paper(
      [
        [half - 12, -40],
        [half, -28],
        [half - 13, -27],
      ],
      "#d2ab74",
    );
    g.save();
    g.translate(-half + 33, 0);
    if (i === 0) {
      for (const j of [-1, 0, 1]) {
        g.save();
        g.translate(j * 13, Math.abs(j) * 3);
        g.rotate(j * 0.28);
        g.fillStyle = cream;
        g.fillRect(-11, -17, 22, 35);
        g.fillStyle = ["#cb7541", "#317a70", "#ae4827"][j + 1];
        g.fillRect(-9, -15, 18, 30);
        paper(
          [
            [0, -8],
            [6, 0],
            [0, 8],
            [-6, 0],
          ],
          cream,
        );
        g.restore();
      }
    } else if (i === 1) {
      g.strokeStyle = cream;
      g.lineWidth = 3;
      g.beginPath();
      g.arc(-4, -4, 14, 0, Math.PI * 2);
      g.moveTo(6, 6);
      g.lineTo(20, 20);
      g.stroke();
      g.fillStyle = "#efc375";
      g.fillRect(-10, -5, 12, 2);
      g.fillRect(-5, -10, 2, 12);
    } else {
      paper(
        [
          [-23, -8],
          [0, -23],
          [23, -8],
          [23, 14],
          [-23, 14],
        ],
        "#e3ac60",
      );
      g.fillStyle = cream;
      g.fillRect(-18, -16, 36, 26);
      drawCamelThumb(g, "red", 0, -6, 0.37);
      paper(
        [
          [-23, -8],
          [0, 5],
          [23, -8],
          [23, 16],
          [-23, 16],
        ],
        "#f4c678",
      );
      paper(
        [
          [-23, 16],
          [0, 0],
          [23, 16],
        ],
        cream,
      );
    }
    g.restore();
    label(name, 32, -10, 22, ink, true);
    label(hint, 32, 15, 14, color, true);
    g.restore();
    hit(
      edge.map(([u, v]) => [
        cx + u * Math.cos(a) - (v - 3) * Math.sin(a),
        cy + u * Math.sin(a) + (v - 3) * Math.cos(a),
      ]),
      open,
    );
  });
  if (saved) {
    const resumeW = Math.min(154, Math.max(118, x - 204 - left));
    pill("继续 " + saved, left, 18, resumeW, resume, true);
  }
}
