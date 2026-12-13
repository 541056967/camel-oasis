import { avatar, type Profile } from "../players";
import type { Button, Label } from "../race";
import { companions, levels } from "./index";

export type Settings = { target?: number; level?: number; fast?: boolean };
export type Command =
  | { cmd: "add" }
  | { cmd: "remove"; id: number }
  | { cmd: "target" | "level"; value: number }
  | { cmd: "fast"; value: boolean };
export function companionPanel(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  seats: Partial<Profile>[],
  settings: Settings,
  label: Label,
  pill: Button,
  send: (command: Command) => void,
  done: () => void,
  fibre?: CanvasImageSource,
  local?: (seat: number) => void,
  error = "",
) {
  const ink = "#4d301f",
    teal = "#205d50",
    rust = "#9c402c";
  g.save();
  g.fillStyle = "#673d24";
  g.fillRect(x - 294, y - 185, 590, 382);
  g.fillStyle = "#ffedc7";
  g.fillRect(x - 296, y - 190, 592, 382);
  if (fibre) {
    g.globalAlpha = 0.15;
    g.drawImage(fibre, x - 296, y - 190, 592, 382);
    g.globalAlpha = 1;
  }
  g.strokeStyle = "#c89557";
  g.strokeRect(x - 289, y - 183, 578, 368);
  label("AI 旅伴", x, y - 158, 21, rust, true);
  label(
    local
      ? "点座位切换真人和旅伴，首位留给你"
      : "点旅伴移除，自动补齐会在开局时添加",
    x,
    y - 130,
    15,
    ink,
    true,
  );
  for (let i = 0; i < 8; i++) {
    const a = x - 268 + (i % 4) * 136,
      b = y - 109 + Math.floor(i / 4) * 66;
    const seat = seats[i],
      bot = seat?.bot;
    if (!seat) {
      label("空位", a + 64, b + 21, 15, "#ac8a5d", true);
      continue;
    }
    const title = seat.nickname || "玩家 " + (i + 1);
    const enabled = !!(local && i) || bot !== undefined;
    if (enabled)
      pill(
        title,
        a,
        b,
        128,
        () => (local ? local(i) : send({ cmd: "remove", id: bot! })),
        bot !== undefined,
      );
    else label(title, a + 67, b + 21, 15, ink, true, 87);
    avatar(g, a + 16, b + 21, seat.avatar ?? i, 10, seat.avatarUrl);
    label(
      bot === undefined ? "真人" : "AI · " + companions[bot][1],
      a + 64,
      b + 52,
      13,
      bot === undefined ? ink : teal,
      true,
    );
  }
  const target = settings.target ?? 0;
  if (local)
    pill("单人挑战", x - 266, y + 35, 124, () => send({ cmd: "add" }), true);
  else pill("＋ 旅伴", x - 266, y + 35, 124, () => send({ cmd: "add" }), true);
  pill(
    local ? "全员真人" : target ? "补至 " + target + " 人" : "自动补齐：关",
    x - 134,
    y + 35,
    129,
    () =>
      send({
        cmd: "target",
        value: target === 8 ? 0 : target ? target + 1 : 3,
      }),
  );
  pill("难度 " + levels[settings.level ?? 1], x + 4, y + 35, 124, () =>
    send({ cmd: "level", value: ((settings.level ?? 1) + 1) % 3 }),
  );
  pill(settings.fast ? "快速行动" : "正常速度", x + 136, y + 35, 128, () =>
    send({ cmd: "fast", value: !settings.fast }),
  );
  label(
    error ||
      (local
        ? "设置后返回，点击「开始比赛」"
        : target
          ? "至少 " + target + " 人开局，优先保留已有座位"
          : "手动添加旅伴，或点自动补齐选择总人数"),
    x,
    y + 98,
    14,
    error ? rust : teal,
    true,
  );
  pill("完成", x - 66, y + 121, 132, done, true);
  g.restore();
}
