import type { ProfileStore } from "./players";
import { Race, Label, Button } from "./race";
import type { Game, Action } from "./rules/index";
import { nickname, avatar, type HistoryEntry, type Profile } from "./players";
export type RecoveryStore = {read():string; write(value:string):void};
type Socket = { send: (data: string) => void; close: () => void };
export type Connect = (
  open: () => void,
  message: (data: string) => void,
  close: (code?:number) => void,
) => Socket;
type Snapshot = {
  code: string;
  seat: number;
  token: string;
  seats: (Partial<Profile> & { ready: boolean; online: boolean })[];
  history?: HistoryEntry[];
  remainingMs?: number;
  game?: Game;
  action?: Action;
  error?: string;
};
export function online(
  connect: Connect,
  refresh: (race?: Race) => void,
  share?: (code: string) => void,
  editName?: (current: string) => Promise<string | undefined>,
  profileStore?: ProfileStore,
  recovery?: RecoveryStore,
) {
  let socket: Socket | undefined,
    room: Snapshot | undefined,
    race: Race | undefined,
    epoch = 0;
  let status = "",
    digits = "",
    visible = false;
  let saved: {code:string;token:string}|undefined;
  try {
    const v=JSON.parse(recovery?.read() || "null");
    if(v && /^\d{6}$/.test(v.code) && /^[a-f0-9]{48}$/.test(v.token))saved=v;
  } catch { /* Unavailable local storage. */ }
  function remember(value?:{code:string;token:string}) {
    if(value?.code===saved?.code && value?.token===saved?.token)return;
    saved=value;try{recovery?.write(JSON.stringify(value ?? null));}catch{}
  }
  function send(data: object) {
    socket?.send(JSON.stringify(data));
  }
  function changeProfile(profile: Profile) {
    try { profileStore?.save(profile); } catch { /* Optional local preference. */ }
    send({op:"profile", ...profile});
  }
  function join(request: {op:string; code?:string; token?:string}) {
    const id = ++epoch;
    status = "正在连接…";
    socket = connect(
      () => {
        let profile: Profile | undefined;
        try { profile = profileStore?.read(); } catch { /* Use the seat default. */ }
        send(request.op === "resume" ? request : {...request, profile});
      },
      (data) => {
        if (id !== epoch) return;
        const m: Snapshot = JSON.parse(data);
        status = m.error || "";
        if (!m.error) {
          const opening = room && !room.game && request.op !== "resume";
          room = m;
          remember({code:m.code,token:m.token});
          if (m.game) {
            const game = m.game;
            if (!race) {
              race = new Race(game.players.length);
              race.state = race.before = game;
              race.time = 10;
              if (opening && game.version === 0) race.startEntrance();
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
                race.entrance = undefined;
                race.time = 10;
                race.menu = game.settlement ? "score" : "main";
                race.placing = race.pickup = race.sealing = undefined;
              }
            }
            race.profiles = m.seats;
            if (m.history) race.history = m.history;
            race.deadline = typeof m.remainingMs === "number" ? Date.now() + m.remainingMs : undefined;
          }
        } else if (m.error==="座位已失效" || m.error==="房间不存在") {
          if(request.op==="resume")remember();
          epoch++;socket?.close();socket=room=race=undefined;
        } else if (!room) {
          epoch++;
          socket?.close();
          socket = undefined;
        }
        refresh(race);
      },
      (code) => {
        if (id !== epoch) return;
        socket = undefined;
        if(code===4001){room=race=undefined;status="座位已在另一连接恢复";refresh();return;}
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
    if(room)remember();
    send({ op: "leave" });
    socket?.close();
    socket = room = race = undefined;
    digits = status = "";
    visible = false;
    refresh();
  }
  return {
    get savedRoom(){return saved?.code;},
    restore(){if(saved && !socket){visible=true;join({op:"resume",...saved});}},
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
        const mine = room.seats[room.seat];
        if (mine.avatar !== undefined) {
          const code = room.code;
          if (editName) pill("改昵称",x-145,y+52,125,async () => {
            const name = await editName(mine.nickname || "");
            if (room?.code === code && name !== undefined) changeProfile({nickname:nickname(name),avatar:room.seats[room.seat].avatar ?? 0});
          });
          pill("换头像",x+20,y+52,125,()=>changeProfile({nickname:mine.nickname || "",avatar:((mine.avatar ?? 0)+1)%8}));
        }
        room.seats.forEach((s, i) => {
          avatar(g,x-229+(i%2)*252,y-79+Math.floor(i/2)*33,s.avatar ?? i,11);

          label(
            (s.nickname || "玩家 " + (i+1)) +
              (i === 0 ? "  房主" : "") +
              "   " +
              (!s.online ? "离线" : s.ready ? "已准备" : "等待中"),
            x - 211 + (i % 2) * 252,
            y - 79 + Math.floor(i / 2) * 33,
            16,
            s.ready ? "#a3e8bc" : "#ffedc9",
          );
        });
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
