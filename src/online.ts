import { Race, Label, Button } from "./race";
import type { Game, Action } from "./rules/index";
type Socket = { send: (data: string) => void; close: () => void };
export type Connect = (
  open: () => void,
  message: (data: string) => void,
  close: () => void,
) => Socket;
type Snapshot = {
  code: string;
  seat: number;
  token: string;
  seats: { ready: boolean; online: boolean }[];
  game?: Game;
  action?: Action;
  error?: string;
};
export function online(
  connect: Connect,
  refresh: (race?: Race) => void,
  share?: (code: string) => void,
) {
  let socket: Socket | undefined,
    room: Snapshot | undefined,
    race: Race | undefined,
    epoch = 0;
  let status = "",
    digits = "",
    visible = false;
  function send(data: object) {
    socket?.send(JSON.stringify(data));
  }
  function join(request: object) {
    const id = ++epoch;
    status = "正在连接…";
    socket = connect(
      () => send(request),
      (data) => {
        if (id !== epoch) return;
        const m: Snapshot = JSON.parse(data);
        status = m.error || "";
        if (!m.error) {
          room = m;
          if (m.game) {
            const game = m.game;
            if (!race) {
              race = new Race(game.players.length);
              race.state = race.before = game;
              race.menu = game.settlement ? "score" : "main";
              race.remote = {
                seat: m.seat,
                submit: (action) =>
                  send({ op: "play", version: race!.state.version, action }),
              };
            } else if (race.state.version !== game.version) {
              if (m.action && game.version === race.state.version + 1)
                race.receive(m.action, game);
              else {
                race.state = race.before = game;
                race.time = 10;
                race.menu = game.settlement ? "score" : "main";
                race.placing = race.pickup = race.sealing = undefined;
              }
            }
          }
        } else if (!room) {
          epoch++;
          socket?.close();
          socket = undefined;
        }
        refresh(race);
      },
      () => {
        if (id !== epoch) return;
        socket = undefined;
        status = room ? "正在重连…" : "服务未连接，请启动好友房服务";
        if (room)
          setTimeout(() => {
            if (epoch === id && room)
              join({ op: "resume", code: room.code, token: room.token });
          }, 1500);
        refresh(race);
      },
    );
  }
  function leave() {
    epoch++;
    send({ op: "leave" });
    socket?.close();
    socket = room = race = undefined;
    digits = status = "";
    visible = false;
    refresh();
  }
  return {
    get active() {
      return visible;
    },
    get status() {
      return status;
    },
    leave,
    invite(code: string) {
      if (room || socket) return;
      visible = true;
      digits = code;
      status = "已收到好友邀请，点击加入房间";
      refresh();
    },
    show() {
      visible = true;
    },
    draw(
      g: CanvasRenderingContext2D,
      x: number,
      y: number,
      label: Label,
      pill: Button,
    ) {
      g.fillStyle = "#342218f5";
      g.fillRect(x - 290, y - 202, 580, 404);
      const text = (s: string, b: number, size = 18) =>
        label(s, x, y + b, size, "#ffe5ab", true);
      text(room ? "房间 " + room.code : "好友房", -165, 26);
      if (room) {
        text(
          "你是玩家 " + (room.seat + 1) + "   ·   3–8 人，全部准备后由房主开局",
          -125,
          15,
        );
        if (share)
          pill(
            "邀请好友",
            x + 147,
            y - 185,
            119,
            () => share(room!.code),
            true,
          );
        room.seats.forEach((s, i) =>
          label(
            "玩家 " +
              (i + 1) +
              (i === 0 ? "  房主" : "") +
              "   " +
              (!s.online ? "离线" : s.ready ? "已准备" : "等待中"),
            x - 208 + (i % 2) * 225,
            y - 72 + Math.floor(i / 2) * 39,
            16,
            s.ready ? "#a3e8bc" : "#ffedc9",
          ),
        );
        pill(
          room.seats[room.seat].ready ? "取消准备" : "准备",
          x - 68,
          y + 135,
          136,
          () => send({ op: "ready" }),
          true,
        );
        if (room.seat === 0)
          pill("开局", x + 95, y + 135, 125, () => send({ op: "start" }), true);
      } else {
        text(
          "房间号    " + digits.padEnd(6, "_").split("").join(" "),
          -109,
          22,
        );
        for (let i = 0; i < 10; i++)
          pill(
            String((i + 1) % 10),
            x - 200 + (i % 5) * 82,
            y - 72 + Math.floor(i / 5) * 52,
            72,
            () => {
              if (digits.length < 6) digits += (i + 1) % 10;
            },
          );
        pill("退格", x - 55, y + 38, 110, () => (digits = digits.slice(0, -1)));
        pill(
          "创建房间",
          x - 68,
          y + 135,
          136,
          () => {
            if (!socket) join({ op: "create" });
          },
          true,
        );
        pill(
          "加入房间",
          x + 95,
          y + 135,
          125,
          () => {
            if (!socket && digits.length === 6)
              join({ op: "join", code: digits });
          },
          true,
        );
      }
      text(status, 104, 15);
      pill("返回大厅", x - 220, y + 135, 125, leave);
    },
  };
}
