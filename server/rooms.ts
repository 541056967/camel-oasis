import { companion, companions, decide } from "../src/ai";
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
import {
  avatarUrl,
  nickname,
  publicEntry,
  type Profile,
  type HistoryEntry,
} from "../src/players";
import { memoryStore, type Room, type Store } from "./store";
export function serve(
  port: number,
  host = "127.0.0.1",
  timeout = 90000,
  verify?: (code: string) => Promise<string>,
  store: Store = memoryStore(),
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
  const server = new WebSocketServer({ server: http, maxPayload: 4096 });
  const clients = new Map<
    WebSocket,
    { code: string; connection: string; rev: number }
  >();
  const lease = 30000,
    retention = 24 * 3600000;
  function addBot(r: Room) {
    const id = companions.findIndex(
      (_, i) => !r.seats.some((s) => s.bot === i),
    );
    if (id < 0 || r.seats.length >= 8) throw Error("座位已满");
    r.seats.push({ ...companion(id), ready: true, until: 0, token: "" });
  }
  function turnDelay(r: Room) {
    if (r.seats[r.game!.turn].bot === undefined) return timeout;
    const move = r.game!.lastMove;
    const animation = move
      ? 2320 + 740 * (move.steps + Number(!!move.tile))
      : 1450;
    return animation + (r.fast ? 250 : 1200) + (r.game!.settlement ? 4200 : 0);
  }
  function removeSeat(r: Room, i: number) {
    if (!r.game) {
      r.seats.splice(i, 1);
      const host = r.seats.findIndex((s) => s.bot === undefined);
      if (host < 0) return undefined;
      if (host > 0) r.seats.unshift(...r.seats.splice(host, 1));
    } else {
      // Replace only the controller. Coins, cards, tiles and turn belong to the seat.
      if (!r.seats.some((s, j) => j !== i && s.bot === undefined && s.token))
        return undefined;
      if (!r.game.finished) {
        const id = companions.findIndex(
          (_, k) => !r.seats.some((s) => s.bot === k),
        );
        if (id < 0) throw Error("没有可用旅伴");
        r.seats[i] = { ...companion(id), ready: true, until: 0, token: "" };
        if (r.game.turn === i) r.deadline = Date.now() + turnDelay(r);
      } else {
        const seat = r.seats[i];
        delete seat.connection;
        delete seat.identity;
        seat.until = 0;
        seat.token = "";
        seat.ready = false;
      }
    }
    r.rev++;
    r.expires = Date.now() + retention;
    return r;
  }
  function broadcast(r: Room) {
    for (const [ws, c] of clients) {
      if (
        c.code !== r.code ||
        c.rev >= r.rev ||
        ws.readyState !== WebSocket.OPEN
      )
        continue;
      const seat = r.seats.findIndex((s) => s.connection === c.connection);
      if (seat < 0) {
        clients.delete(ws);
        ws.close(4001, "seat replaced");
        continue;
      }
      c.rev = r.rev;
      ws.send(
        JSON.stringify({
          code: r.code,
          target: r.target,
          level: r.level,
          fast: r.fast,
          seat,
          token: r.seats[seat].token,
          seats: r.seats.map((s) => ({
            ready: s.ready,
            online: s.bot !== undefined || s.until > Date.now(),
            bot: s.bot,
            avatar: s.avatar,
            avatarUrl: s.avatarUrl,
            nickname: s.nickname,
          })),
          history: r.history,
          game: r.game && view(r.game, seat),
          remainingMs:
            r.deadline === undefined
              ? undefined
              : Math.max(0, r.deadline - Date.now()),
          action:
            r.action?.type === "winner" || r.action?.type === "loser"
              ? { type: r.action.type }
              : r.action,
        }),
      );
    }
  }
  function playTurn(r: Room, seat: number, action: Action, auto = false) {
    const before = r.game!;
    r.game = play(before, seat, action);
    r.history.push(publicEntry(before, r.game, action, auto));
    r.action = action;
    r.deadline = r.game.finished ? undefined : Date.now() + turnDelay(r);
  }
  let polling = false;
  const poll = setInterval(
    async () => {
      if (polling) return;
      polling = true;
      try {
        for (const code of new Set([...clients.values()].map((c) => c.code))) {
          const local = new Set(
            [...clients.values()]
              .filter((c) => c.code === code)
              .map((c) => c.connection),
          );
          const r = await store.edit(code, (r) => {
            if (!r) return;
            for (const s of r.seats) {
              if (
                s.connection &&
                local.has(s.connection) &&
                s.until < Date.now() + lease / 2
              ) {
                s.until = Date.now() + lease;
                r.expires = Date.now() + retention;
              } else if (s.connection && s.until < Date.now()) {
                delete s.connection;
                s.ready = false;
                r.rev++;
              }
            }
            if (
              r.deadline &&
              r.deadline <= Date.now() &&
              r.game &&
              r.seats.some((s) => s.until > Date.now())
            ) {
              const bot = r.seats[r.game.turn].bot;
              if (bot === undefined)
                playTurn(r, r.game.turn, { type: "roll" }, true);
              else playTurn(r, r.game.turn, decide(r.game, bot, r.level));
              r.rev++;
            }
            return r;
          });
          if (r) broadcast(r);
        }
      } catch {
        console.warn("房间同步暂时不可用");
      } finally {
        polling = false;
      }
    },
    Math.min(350, timeout),
  ).unref();
  server.on("close", () => {
    clearInterval(poll);
    http.close();
    void store.close();
  });
  server.on("connection", (ws) => {
    let pending = Promise.resolve();
    ws.on("error", () => ws.terminate());
    ws.on("message", (buf) => {
      pending = pending
        .then(async () => {
          if (ws.readyState !== WebSocket.OPEN) return;
          const m = JSON.parse(String(buf));
          const client = clients.get(ws);
          if (!client) {
            if (!["create", "join", "resume", "surrender"].includes(m.op))
              throw Error("无效请求");
            const identity = verify ? await verify(m.login) : undefined;
            if (verify && !identity) throw Error("微信登录失败");
            if (m.op === "surrender") {
              if (
                typeof m.code !== "string" ||
                !/^\d{6}$/.test(m.code) ||
                typeof m.token !== "string" ||
                !/^[a-f0-9]{48}$/.test(m.token)
              )
                throw Error("无效请求");
              const updated = await store.edit(m.code, (r) => {
                if (!r) return;
                const index = r.seats.findIndex(
                  (s) =>
                    s.token === m.token &&
                    s.identity === identity &&
                    s.bot === undefined,
                );
                if (index < 0) return r;
                return removeSeat(r, index);
              });
              ws.send(JSON.stringify({ left: true }));
              if (updated) broadcast(updated);
              ws.close();
              return;
            }
            const connection = randomBytes(16).toString("hex");
            let room: Room | undefined;
            do {
              const code =
                m.op === "create" ? String(randomInt(100000, 1000000)) : m.code;
              if (typeof code !== "string" || !/^\d{6}$/.test(code))
                throw Error("房间不存在");
              let collision = false;
              room = await store.edit(code, (r) => {
                if (m.op === "create") {
                  if (r) {
                    collision = true;
                    return r;
                  }
                  r = { code, rev: 0, seats: [], history: [], expires: 0 };
                }
                if (!r) throw Error("房间不存在");
                let seat = identity
                  ? r.seats.find((s) => s.identity === identity)
                  : undefined;
                if (m.op === "resume") {
                  seat = r.seats.find(
                    (s) =>
                      s.token && s.token === m.token && s.identity === identity,
                  );
                  if (!seat) throw Error("座位已失效");
                } else if (seat) {
                  if (seat.until > Date.now()) throw Error("已在房间中");
                } else {
                  if (r.game || r.seats.length >= 8)
                    throw Error(
                      !r.game && r.seats.some((s) => s.bot !== undefined)
                        ? "房间已满，请房主先移除一位旅伴"
                        : "房间已满或已开局",
                    );
                  seat = {
                    identity,
                    token: randomBytes(24).toString("hex"),
                    nickname: nickname(m.profile?.nickname),
                    avatar:
                      Number.isInteger(m.profile?.avatar) &&
                      m.profile.avatar >= 0 &&
                      m.profile.avatar < 8
                        ? m.profile.avatar
                        : r.seats.length,
                    avatarUrl: avatarUrl(m.profile?.avatarUrl),
                    ready: m.op === "create",
                    until: 0,
                  };
                  r.seats.push(seat);
                }
                if (
                  r.deadline &&
                  r.deadline < Date.now() &&
                  !r.seats.some((s) => s.until > Date.now())
                )
                  r.deadline = Date.now() + turnDelay(r);
                seat.connection = connection;
                seat.until = Date.now() + lease;
                r.expires = Date.now() + retention;
                r.rev++;
                return r;
              });
              if (!collision) break;
            } while (true);
            if (room && ws.readyState === WebSocket.OPEN) {
              clients.set(ws, { code: room.code, connection, rev: -1 });
              broadcast(room);
            }
            return;
          }
          const r = await store.edit(client.code, (r) => {
            if (!r) throw Error("房间不存在");
            const i = r.seats.findIndex(
              (s) => s.connection === client.connection,
            );
            if (i < 0) throw Error("座位已失效");
            const me = r.seats[i];
            if (m.op === "leave") {
              return removeSeat(r, i);
            } else if (m.op === "companions" && !r.game && i === 0) {
              if (m.cmd === "add") addBot(r);
              else if (
                m.cmd === "remove" &&
                Number.isInteger(m.id) &&
                r.seats.some((s) => s.bot === m.id)
              )
                r.seats = r.seats.filter((s) => s.bot !== m.id);
              else if (
                m.cmd === "target" &&
                Number.isInteger(m.value) &&
                (m.value === 0 || (m.value >= 3 && m.value <= 8))
              )
                r.target = m.value;
              else if (m.cmd === "level" && [0, 1, 2].includes(m.value))
                r.level = m.value;
              else if (m.cmd === "fast" && typeof m.value === "boolean")
                r.fast = m.value;
              else throw Error("旅伴设置无效");
            } else if (m.op === "profile" && !r.game) {
              if (
                typeof m.nickname !== "string" ||
                !Number.isInteger(m.avatar) ||
                m.avatar < 0 ||
                m.avatar > 7
              )
                throw Error("玩家资料无效");
              me.nickname = nickname(m.nickname);
              me.avatar = m.avatar;
              me.avatarUrl = avatarUrl(m.avatarUrl);
            } else if (m.op === "ready" && !r.game) me.ready = !me.ready;
            else if (
              m.op === "start" &&
              !r.game &&
              i === 0 &&
              Math.max(r.target ?? 0, r.seats.length) >= 3 &&
              r.seats.every(
                (s) => s.ready && (s.bot !== undefined || s.until > Date.now()),
              )
            ) {
              while (r.seats.length < (r.target ?? 0)) addBot(r);
              r.game = createGame(r.seats.length);
              r.deadline = Date.now() + timeout;
            } else if (
              m.op === "play" &&
              r.game &&
              m.version === r.game.version
            ) {
              const action = legal(r.game).find((a) =>
                Object.entries(a).every(([k, v]) => m.action?.[k] === v),
              );
              if (!action) throw Error("非法操作");
              playTurn(r, i, action);
            } else throw Error("请检查准备状态、回合或版本");
            r.rev++;
            r.expires = Date.now() + retention;
            return r.seats.length ? r : undefined;
          });
          if (m.op === "leave") {
            clients.delete(ws);
            ws.send(JSON.stringify({ left: true }));
            ws.close();
          }
          if (r) broadcast(r);
        })
        .catch((e) => {
          if (ws.readyState === WebSocket.OPEN)
            ws.send(
              JSON.stringify({
                error: e instanceof Error ? e.message : "操作失败",
              }),
            );
        });
    });
    ws.on("close", () => {
      const c = clients.get(ws);
      clients.delete(ws);
      if (!c) return;
      void store
        .edit(c.code, (r) => {
          const seat = r?.seats.find((s) => s.connection === c.connection);
          if (r && seat) {
            delete seat.connection;
            seat.ready = false;
            seat.until = 0;
            r.rev++;
          }
          return r;
        })
        .then((r) => {
          if (r) broadcast(r);
        })
        .catch(() => {});
    });
  });
  http.listen(port, host);
  return server;
}
