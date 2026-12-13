import { companionPanel, type Settings } from "./ai/panel";
import { drawPaperButton } from "./prompts";
import { roomPaper } from "./room-paper";
import type { Hit } from "./table";
import type { ProfileStore } from "./players";
import { Race, Label } from "./race";
import type { Game, Action } from "./rules/index";
import { nickname, avatar, type HistoryEntry, type Profile } from "./players";
export type RecoveryStore = { read(): string; write(value: string): void };
type Socket = { send: (data: string) => void; close: () => void };
export type Connect = (
  open: () => void,
  message: (data: string) => void,
  close: (code?: number) => void,
) => Socket;
type Snapshot = Settings & {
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
  let managing=false;
  let socket: Socket | undefined,
    room: Snapshot | undefined,
    race: Race | undefined,
    epoch = 0;
  let status = "",
    digits = "",
    visible = false,
    joining = false;
  let saved: { code: string; token: string } | undefined;
  try {
    const v = JSON.parse(recovery?.read() || "null");
    if (v && /^\d{6}$/.test(v.code) && /^[a-f0-9]{48}$/.test(v.token))
      saved = v;
  } catch {
    /* Unavailable local storage. */
  }
  function remember(value?: { code: string; token: string }) {
    if (value?.code === saved?.code && value?.token === saved?.token) return;
    saved = value;
    try {
      recovery?.write(JSON.stringify(value ?? null));
    } catch {}
  }
  function send(data: object) {
    socket?.send(JSON.stringify(data));
  }
  function changeProfile(profile: Profile) {
    try {
      profileStore?.save(profile);
    } catch {
      /* Optional local preference. */
    }
    send({ op: "profile", ...profile });
  }
  function join(request: { op: string; code?: string; token?: string }) {
    const id = ++epoch;
    status = "正在连接…";
    socket = connect(
      () => {
        let profile: Profile | undefined;
        try {
          profile = profileStore?.read();
        } catch {
          /* Use the seat default. */
        }
        send(request.op === "resume" ? request : { ...request, profile });
      },
      (data) => {
        if (id !== epoch) return;
        const m: Snapshot = JSON.parse(data);
        status = m.error || "";
        if (!m.error) {
          const opening = room && !room.game && request.op !== "resume";
          room = m;
          remember({ code: m.code, token: m.token });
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
            race.deadline =
              typeof m.remainingMs === "number"
                ? Date.now() + m.remainingMs
                : undefined;
          }
        } else if (m.error === "座位已失效" || m.error === "房间不存在") {
          if (request.op === "resume") remember();
          epoch++;
          socket?.close();
          socket = room = race = undefined;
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
        if (code === 4001) {
          room = race = undefined;
          status = "座位已在另一连接恢复";
          refresh();
          return;
        }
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
    managing=false;
    epoch++;
    if (room) remember();
    send({ op: "leave" });
    socket?.close();
    socket = room = race = undefined;
    digits = status = "";
    visible = false;
    joining = false;
    refresh();
  }
  return {
    get savedRoom() {
      return saved?.code;
    },
    restore() {
      if (saved && !socket) {
        visible = true;
        joining = false;
        join({ op: "resume", ...saved });
      }
    },
    get active() {
      return visible;
    },
    get status() {
      return status;
    },
    syncProfile(profile: Profile) {
      if (room && !room.game && socket) {
        changeProfile(profile);
      }
    },
    leave,
    invite(code: string) {
      if (room || socket) return;
      visible = true;
      joining = true;
      digits = code;
      status = "已收到好友邀请，点击加入房间";
      refresh();
    },
    show() {
      visible = true;
      joining = false;
      status = "";
    },
    draw(
      g: CanvasRenderingContext2D,
      x: number,
      y: number,
      label: Label,
      hit: Hit,
      fibre?: CanvasImageSource,
    ) {
      if(managing && room?.seat===0 && !room.game){
        g.fillStyle="#2d190da6";g.fillRect(x-2000,y-2000,4000,4000);
        companionPanel(g,x,y,room.seats,room,label,(title,a,b,w,fn,main)=>hit(drawPaperButton(g,title,a,b,w,main,fibre),fn),
          command=>send({op:"companions",...command}),()=>{managing=false;status="";},fibre,undefined,status);
        return;
      }
      const { button: pill, slots, modeCard } = roomPaper(
        g,
        x,
        y,
        label,
        hit,
        fibre,
        room?.code,
        !room && joining ? "加入房间" : undefined,
      );
      const text = (s: string, b: number, size = 18) =>
        label(s, x, y + b, size, "#653c24", true);
      if (room) {
        label(
          "你是玩家 " + (room.seat + 1) +  (room.target ? "   ·   开局补至 "+room.target+" 人" : "   ·   3–8 人，全部准备后由房主开局"),
          x - 65,
          y - 121,
          15,
          "#653c24",
          true,
        );
        if (share)
          pill(
            "邀请好友",
            x + 148,
            y - 144,
            110,
            () => share(room!.code),
            true,
          );
        if(room.seat===0)pill("AI 旅伴",x+153,y+52,114,()=>{managing=true;status="";},true);
        const mine = room.seats[room.seat];
        if (mine.avatar !== undefined) {
          const code = room.code;
          if (editName)
            pill("改昵称", x - 145, y + 52, 125, async () => {
              const name = await editName(mine.nickname || "");
              if (room?.code === code && name !== undefined)
                changeProfile({
                  nickname: nickname(name),
                  avatar: room.seats[room.seat].avatar ?? 0,
                  avatarUrl: room.seats[room.seat].avatarUrl,
                });
            });
          pill("换头像", x + 20, y + 52, 125, () =>
            changeProfile({
              nickname: mine.nickname || "",
              avatar: ((mine.avatar ?? 0) + 1) % 8,
              avatarUrl: undefined,
            }),
          );
        }
        for (let i = 0; i < 8; i++) {
          const cx = x - 248 + (i % 2) * 252,
            cy = y - 91 + Math.floor(i / 2) * 33;
          g.fillStyle =
            i === room.seat ? "#e9c590" : room.seats[i] ? "#fff1d1" : "#e8d4ae";
          g.fillRect(cx, cy, 244, 29);
          if (!room.seats[i])
            label("空位", cx + 122, cy + 15, 13, "#866846", true);
        }
        room.seats.forEach((s, i) => {
          avatar(
            g,
            x - 229 + (i % 2) * 252,
            y - 76 + Math.floor(i / 2) * 33,
            s.avatar ?? i,
            11,
            s.avatarUrl,
          );

          label(
            (s.nickname || "玩家 " + (i + 1)) +
              (i === 0 ? "  房主" : "") +
              "   " +
              (s.bot!==undefined ? "AI · 已准备" : !s.online ? "离线" : s.ready ? "已准备" : "等待中"),
            x - 211 + (i % 2) * 252,
            y - 76 + Math.floor(i / 2) * 33,
            16,
            s.ready ? "#245c47" : "#623e29", false, 206,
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
      } else if (joining) {
        slots(digits);
        for (let i = 0; i < 10; i++)
          pill(
            String((i + 1) % 10),
            x - 200 + (i % 5) * 82,
            y - 44 + Math.floor(i / 5) * 50,
            72,
            () => {
              if (digits.length < 6) {
                digits += (i + 1) % 10;
                status = "";
              }
            },
          );
        pill("退格", x + 149, y - 100, 71, () => {
          digits = digits.slice(0, -1);
          status = "";
        });
        pill("返回", x - 220, y + 135, 125, () => {
          joining = false;
          digits = "";
          status = "";
        });
        pill(
          "加入房间",
          x + 95,
          y + 135,
          125,
          () => {
            if (digits.length !== 6) status = "请输入完整的六位房间号";
            else if (!socket) join({ op: "join", code: digits });
          },
          true,
        );
      } else {
        label("选择联机方式 · 3–8 人好友同玩", x, y - 118, 16, "#653c24", true);
        modeCard(
          x - 130,
          y + 4,
          230,
          212,
          "创建房间",
          "生成六位房号邀请好友",
          "#276251",
          "create",
          () => {
            if (!socket) join({ op: "create" });
          },
        );
        modeCard(
          x + 130,
          y + 4,
          230,
          212,
          "加入房间",
          "输入好友分享的六位房号",
          "#a63f26",
          "join",
          () => {
            joining = true;
            status = "";
          },
        );
        pill("返回大厅", x - 62, y + 135, 125, leave);
      }
      text(status, room ? 113 : joining ? 86 : 118, 14);
      if (room) pill("返回大厅", x - 220, y + 135, 125, leave);
    },
  };
}
