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
) {
  const x = (left + right) / 2,
    y = height / 2;
  const ink = "#502f20",
    cream = "#fff1cd";
  function paper(points: number[][], color: string) {
    g.beginPath();
    points.forEach(([u, v], i) => (i ? g.lineTo(u, v) : g.moveTo(u, v)));
    g.closePath();
    g.fillStyle = color;
    g.fill();
  }
  if (page === "local") {
    g.save();
    g.translate(x, y);
    g.fillStyle = "#29180f88";
    g.fillRect(-x, -y, g.canvas.width * 2, height);
    const rust = "#a63f26",
      gold = "#efba60";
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
    const panel = [
      [-292, -125],
      [273, -126],
      [292, -108],
      [290, 134],
      [-290, 135],
    ];
    g.save();
    g.rotate(-0.018);
    sheet(panel, "#bb834e", 14);
    g.restore();
    sheet(panel, "#f6e3b9", 6);
    paper(
      [
        [273, -126],
        [292, -108],
        [271, -106],
      ],
      "#c5935a",
    );
    g.strokeStyle = "#b88148";
    g.lineWidth = 1;
    g.strokeRect(-281, -115, 562, 239);
    for (const side of [-1, 1]) {
      g.save();
      g.scale(side, 1);
      paper(
        [
          [82, -137],
          [145, -137],
          [132, -116],
          [146, -96],
          [86, -97],
        ],
        "#82341f",
      );
      paper(
        [
          [86, -97],
          [108, -105],
          [108, -120],
        ],
        "#5b281b",
      );
      g.restore();
    }
    sheet(
      [
        [-109, -148],
        [109, -149],
        [108, -104],
        [-108, -103],
      ],
      rust,
      4,
    );
    label("本地模式", 0, -126, 25, cream, true);
    label("选择同屏人数", 0, -78, 16, "#794c2b", true);
    for (const side of [-1, 1]) {
      g.fillStyle = "#b88047";
      g.fillRect(side * 108 - 33, -79, 66, 1);
      const dx = side * 68;
      paper(
        [
          [dx - 4, -78],
          [dx, -82],
          [dx + 4, -78],
          [dx, -74],
        ],
        "#b88047",
      );
    }
    const colors = [
      "blue",
      "red",
      "green",
      "purple",
      "yellow",
      "blue",
    ] as const;
    for (let i = 0; i < 6; i++) {
      const count = i + 3,
        chosen = count === seats;
      const cx = (i - 2.5) * 87,
        cy = chosen ? -7 : 1;
      g.save();
      g.translate(cx, cy);
      g.rotate(chosen ? 0 : [-0.035, 0.02, -0.02, 0.028, -0.018, 0.035][i]);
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
      sheet(edge, chosen ? rust : "#fff4d6", chosen ? 9 : 4);
      g.strokeStyle = chosen ? gold : "#c59862";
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
      drawCamelThumb(g, colors[i], 0, -10, 0.69);
      g.restore();
      g.fillStyle = chosen ? gold : "#c59862";
      for (let k = -29; k < 30; k += 5) g.fillRect(k, 11, 3, 1);
      label(count + " 人", 0, 28, 18, chosen ? cream : ink, true);
      if (chosen) {
        g.fillStyle = "#285e49";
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
          [cx - 41, -56],
          [cx + 41, -56],
          [cx + 41, 50],
          [cx - 41, 50],
        ].map(([u, v]) => [x + u, y + v]),
        () => select(count),
      );
    }
    function action(
      cx: number,
      w: number,
      title: string,
      primary: boolean,
      fn: () => void,
    ) {
      g.save();
      g.translate(cx, 87);
      const h = w / 2;
      const edge = [
        [-h, -22],
        [h - 11, -22],
        [h, -11],
        [h, 22],
        [-h, 22],
      ];
      sheet(edge, primary ? rust : "#ead2a3", 4);
      paper(
        [
          [h - 11, -22],
          [h, -11],
          [h - 11, -11],
        ],
        primary ? "#e28c51" : "#b78c58",
      );
      label(title, primary ? -8 : 7, 0, 18, primary ? cream : ink, true);
      g.save();
      g.translate(primary ? 61 : -48, 0);
      g.scale(primary ? 1 : -1, 1);
      paper(
        [
          [-6, -7],
          [5, 0],
          [-6, 7],
          [-3, 0],
        ],
        primary ? cream : ink,
      );
      g.restore();
      g.restore();
      hit(
        edge.map(([u, v]) => [x + cx + u, y + 87 + v]),
        fn,
      );
    }
    action(-101, 144, "返回大厅", false, () => navigate("home"));
    action(84, 176, "开始比赛", true, start);
    g.restore();
    return;
  }
  if (page !== "home") {
    g.save();
    g.translate(x, y);
    g.fillStyle = "#2d190e77";
    g.fillRect(-x, -y, g.canvas.width * 2, height);
    g.shadowColor = "#38200f77";
    g.shadowBlur = 16;
    g.shadowOffsetY = 6;
    paper(
      [
        [-274, -111],
        [256, -112],
        [274, -94],
        [272, 110],
        [-272, 112],
      ],
      cream,
    );
    g.shadowColor = "transparent";
    if (fibre) {
      g.save();
      g.clip();
      g.globalAlpha = 0.12;
      g.drawImage(fibre, -274, -112, 548, 224);
      g.restore();
    }
    paper(
      [
        [256, -112],
        [274, -94],
        [255, -93],
      ],
      "#cca772",
    );
    g.restore();
    label("快速匹配", x, y - 73, 26, ink, true);
    label("匹配即将开放，先邀请好友来一局吧", x, y - 9, 18, ink, true);
    pill("返回大厅", x - 162, y + 42, 146, () => navigate("home"));
    pill("好友房", x, y + 42, 162, friends, true);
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
  const baseline = height - 76;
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
  if (saved) pill("继续 " + saved, left, 18, 154, resume, true);
}
