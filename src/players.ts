import type { Action, Game } from "./rules/index";

export type Profile = { nickname: string; avatar: number };
export type ProfileStore = {
  read(): Profile | undefined;
  save(profile: Profile): void;
};
export type HistoryEntry = {
  leg: number;
  version: number;
  seat: number;
  text: string;
};
export const camelNames = {
  red: "红",
  blue: "蓝",
  green: "绿",
  purple: "紫",
  yellow: "黄",
  black: "黑",
  white: "白",
  grey: "灰",
};
export function nickname(value: unknown) {
  return typeof value === "string"
    ? Array.from(
        value
          .replace(
            /[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g,
            "",
          )
          .trim(),
      )
        .slice(0, 6)
        .join("")
    : "";
}
export function publicEntry(
  before: Game,
  after: Game,
  action: Action,
  auto = false,
): HistoryEntry {
  let text: string;
  if (action.type === "roll" && after.lastMove) {
    const m = after.lastMove;
    text =
      (auto ? "超时掷骰" : "掷骰") +
      " · " +
      camelNames[m.unit[0]] +
      "骆驼 " +
      m.steps +
      " 步" +
      (m.tile ? " · " + (m.tile.step === 1 ? "弹板 +1" : "沙坑 −1") : "") +
      " → 第 " +
      m.to +
      " 格";
  } else if (action.type === "ticket")
    text = "领取" + camelNames[action.color] + "色赛段预测卡";
  else if (action.type === "tile")
    text =
      "在第 " +
      action.space +
      " 格放置" +
      (action.step === 1 ? "折纸弹板" : "折纸沙坑");
  else text = "密封了" + (action.type === "winner" ? "冠军" : "垫底") + "预测";
  return { leg: before.leg, version: after.version, seat: before.turn, text };
}
const palette = [
  "#357e70",
  "#ca6646",
  "#4582ab",
  "#916ba4",
  "#bf8031",
  "#807542",
  "#a44a62",
  "#526896",
];
export function avatar(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  id: number,
  size = 13,
) {
  g.save();
  g.translate(x, y);
  g.scale(size, size);
  const points =
    id % 3 === 0
      ? [
          [-1, 0.55],
          [-0.85, -0.55],
          [0, -1],
          [0.85, -0.55],
          [1, 0.55],
          [0, 1],
        ]
      : id % 3 === 1
        ? [
            [-1, -0.9],
            [0, -0.52],
            [1, -0.9],
            [0.75, 0.55],
            [0, 1],
            [-0.75, 0.55],
          ]
        : [
            [0, -1],
            [1, 0],
            [0.55, 0.85],
            [-0.55, 0.85],
            [-1, 0],
          ];
  g.fillStyle = palette[id] ?? palette[0];
  g.beginPath();
  points.forEach(([a, b], i) => (i ? g.lineTo(a, b) : g.moveTo(a, b)));
  g.closePath();
  g.fill();
  g.fillStyle = "#fff1c690";
  g.beginPath();
  g.moveTo(...(points[0] as [number, number]));
  g.lineTo(0, 0);
  g.lineTo(...(points[2] as [number, number]));
  g.closePath();
  g.fill();
  g.restore();
}
