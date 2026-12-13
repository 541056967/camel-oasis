import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { localStore } from "../server/store";
import { once } from "node:events";
import { WebSocket } from "ws";
import test from "node:test";
import assert from "node:assert/strict";
import { serve } from "../server/rooms";

test(
  "host manages bots, fills to eight and server plays after reconnect",
  { timeout: 13000 },
  async (t) => {
    const dir = mkdtempSync(join(tmpdir(), "camel-bot-"));
    const boot = () => serve(0, "127.0.0.1", 90000, undefined, localStore(dir));
    let server = boot();
    await once(server, "listening");
    const sockets: WebSocket[] = [];
    t.after(() => {
      sockets.forEach((s) => s.terminate());
      server.close(() => rmSync(dir, { recursive: true, force: true }));
    });
    async function connect() {
      const ws = new WebSocket(
        "ws://127.0.0.1:" + (server.address() as { port: number }).port,
      );
      sockets.push(ws);
      await once(ws, "open");
      const queue: any[] = [];
      ws.on("message", (buf) => queue.push(JSON.parse(String(buf))));
      async function next(check: (msg: any) => boolean) {
        for (;;) {
          while (queue.length) {
            const m = queue.shift();
            if (check(m)) return m;
          }
          await once(ws, "message");
        }
      }
      return {
        ws,
        next,
        send: (data: object) => ws.send(JSON.stringify(data)),
      };
    }
    const a = await connect(),
      b = await connect();
    a.send({ op: "create", profile: { bot: 0 } });
    const { code, token, seats } = await a.next((m) => m.code);
    assert.equal(seats[0].bot, undefined);
    b.send({ op: "join", code });
    await b.next((m) => m.code);
    const cmd = (cmd: string, value?: number | boolean) =>
      a.send({ op: "companions", cmd, value });
    b.send({ op: "companions", cmd: "add" });
    await b.next((m) => m.error);
    cmd("add");
    await a.next((m) => m.seats?.[2]?.bot === 0);
    a.send({ op: "companions", cmd: "remove", id: 0 });
    await a.next((m) => m.seats?.length === 2);
    cmd("target", 9);
    await a.next((m) => m.error);
    cmd("target", 8);
    cmd("fast", true);
    await a.next((m) => m.target === 8 && m.fast);
    b.send({ op: "leave" });
    await a.next((m) => m.seats?.length === 1);
    a.send({ op: "ready" });
    a.send({ op: "start" });
    const initial = await a.next((m) => m.game);
    assert.equal(initial.seats.length, 8);
    assert.equal(
      new Set(initial.seats.slice(1).map((s: any) => s.bot)).size,
      7,
    );
    cmd("add");
    await a.next((m) => m.error);
    a.send({
      op: "play",
      version: 0,
      action: { type: "winner", color: "green" },
    });
    await a.next((m) => m.game?.version === 1);
    a.ws.close();
    await once(a.ws, "close");
    await new Promise<void>((resolve) => server.close(() => resolve()));
    server = boot();
    await once(server, "listening");
    const c = await connect();
    c.send({ op: "resume", code, token });
    const after = await c.next((m) => m.game?.version === 2);
    assert.equal(after.history[1].seat, 1);
    assert.equal(after.seats[1].nickname, "阿布");
    assert.equal(after.game.turn, 2);
    assert.equal(after.fast, true);
    assert.equal(after.target, 8);
  },
);
