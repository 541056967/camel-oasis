import { createServer } from "node:http";
import { WebSocketServer, WebSocket } from "ws";
import { randomBytes, randomInt } from "node:crypto";
import {
  createGame,
  Game,
  Action,
  play,
  view,
  legal,
} from "../src/rules/index";
import { nickname, publicEntry, type Profile, type HistoryEntry } from "../src/players";
type Seat = Profile & {
  identity?: string;
  token: string;
  ready: boolean;
  ws?: WebSocket;
};
type Room = {
  code: string;
  seats: Seat[];
  game?: Game;
  history: HistoryEntry[];
  deadline?: number;
  timer?: NodeJS.Timeout;
  expires?: NodeJS.Timeout;
};
export function serve(
  port: number,
  host = "127.0.0.1",
  timeout = 90000,
  verify?: (code: string) => Promise<string>,
) {
  const http = createServer((req, res) => {
    if (
      (req.method === "GET" || req.method === "HEAD") &&
      (req.url === "/healthz" || req.url === "/")
    ) {
      res.writeHead(200, {
        "Content-Type": "application/json",
        "Cache-Control": "no-store",
      });
      res.end(JSON.stringify({ ok: true, service: "camel-rooms" }));
    } else {
      res.writeHead(404);
      res.end();
    }
  });
  const server = new WebSocketServer({ server: http, maxPayload: 4096 }),
    rooms = new Map<string, Room>();
  function broadcast(r: Room, action?: Action) {
    const seats = r.seats.map((s) => ({ ready: s.ready, online: !!s.ws, nickname: s.nickname, avatar: s.avatar }));
    r.seats.forEach((p, seat) =>
      p.ws?.send(
        JSON.stringify({
          code: r.code,
          seat,
          token: p.token,
          seats,
          history: r.history,
          remainingMs: r.deadline === undefined ? undefined : Math.max(0,r.deadline-Date.now()),
          game: r.game && view(r.game, seat),
          action:
            action?.type === "winner" || action?.type === "loser"
              ? { type: action.type }
              : action,
        }),
      ),
    );
  }
  function advance(r: Room, action?: Action) {
    clearTimeout(r.timer);
    r.deadline = r.game && !r.game.finished ? Date.now()+timeout : undefined;
    broadcast(r, action);
    if (r.game && !r.game.finished)
      r.timer = setTimeout(() => {
        if (!r.game) return;
        const roll = { type: "roll" } as const;
        const before = r.game;
        r.game = play(before, before.turn, roll);
        r.history.push(publicEntry(before,r.game,roll,true));
        advance(r, roll);
      }, timeout).unref();
  }
  server.on("close", () => {
    http.close();
    for (const r of rooms.values()) {
      clearTimeout(r.timer);
      clearTimeout(r.expires);
    }
  });
  server.on("connection", (ws) => {
    let room: Room | undefined, me: Seat | undefined;
    ws.on("error", () => ws.terminate());
    let checking = false;
    ws.on("message", async (buf) => {
      if (checking) return;
      try {
        const m = JSON.parse(String(buf));
        if (!room) {
          if (!["create", "join", "resume"].includes(m.op))
            throw Error("无效请求");
          let identity: string | undefined;
          if (verify) {
            checking = true;
            try {
              identity = await verify(m.login);
              if (!identity) throw Error("微信登录失败");
            } finally {
              checking = false;
            }
            if (ws.readyState !== WebSocket.OPEN) return;
          }
          let code = m.code;
          if (m.op === "create") {
            do {
              code = String(randomInt(100000, 1000000));
            } while (rooms.has(code));
            rooms.set(code, { code, seats: [], history: [] });
          }
          const r = rooms.get(code);
          if (!r) throw Error("房间不存在");
          const existing = identity
            ? r.seats.find((p) => p.identity === identity)
            : undefined;
          if (m.op === "join" && existing) {
            if (existing.ws) throw Error("已在房间中");
            me = existing;
          } else if (m.op === "resume") {
            const p = r.seats.find((p) => p.token === m.token);
            if (!p || !m.token || p.identity !== identity)
              throw Error("座位已失效");
            p.ws?.terminate();
            me = p;
          } else {
            if (
              !["join", "create"].includes(m.op) ||
              r.game ||
              r.seats.length >= 8
            )
              throw Error("房间已满或已开局");
            me = {
              nickname: nickname(m.profile?.nickname),
              avatar: Number.isInteger(m.profile?.avatar) && m.profile.avatar >= 0 && m.profile.avatar < 8 ? m.profile.avatar : r.seats.length,
              identity,
              token: randomBytes(24).toString("hex"),
              ready: false,
            };
            r.seats.push(me);
          }
          room = r;
          me.ws = ws;
          clearTimeout(r.expires);
          broadcast(r);
          return;
        }
        if (!me || me.ws !== ws) throw Error("连接已替换");
        const r = room,
          i = r.seats.indexOf(me);
        if (m.op === "leave") {
          if (!r.game) r.seats.splice(i, 1);
          me.token = "";
          ws.close();
          if (!r.seats.length) rooms.delete(r.code);
          return;
        }
        if (m.op === "profile" && !r.game) {
          if (typeof m.nickname !== "string" || !Number.isInteger(m.avatar) || m.avatar < 0 || m.avatar > 7) throw Error("玩家资料无效");
          me.nickname = nickname(m.nickname);
          me.avatar = m.avatar;
          broadcast(r);
          return;
        }
        if (m.op === "ready" && !r.game) {
          me.ready = !me.ready;
          broadcast(r);
          return;
        }
        if (
          m.op === "start" &&
          i === 0 &&
          !r.game &&
          r.seats.length >= 3 &&
          r.seats.every((p) => p.ready && p.ws)
        ) {
          r.game = createGame(r.seats.length);
          advance(r);
          return;
        }
        if (m.op === "play" && r.game && m.version === r.game.version) {
          const action = legal(r.game).find((a) =>
            Object.entries(a).every(([k, v]) => m.action?.[k] === v),
          );
          if (!action) throw Error("非法操作");
          const before = r.game;
          r.game = play(before, i, action);
          r.history.push(publicEntry(before,r.game,action));
          advance(r, action);
          return;
        }
        throw Error("请检查准备状态、回合或版本");
      } catch (e) {
        ws.send(
          JSON.stringify({
            error: e instanceof Error ? e.message : "操作失败",
          }),
        );
      }
    });
    ws.on("close", () => {
      if (!room || !me || me.ws !== ws) return;
      me.ws = undefined;
      me.ready = false;
      broadcast(room);
      const r = room;
      if (!r.seats.some((p) => p.ws))
        r.expires = setTimeout(() => {
          clearTimeout(r.timer);
          rooms.delete(r.code);
        }, 600000).unref();
    });
  });
  http.listen(port, host);
  return server;
}
