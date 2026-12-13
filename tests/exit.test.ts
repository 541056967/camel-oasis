import { readFileSync, existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { localStore } from "../server/store";
import { once } from "node:events";
import { WebSocket } from "ws";
import test from "node:test";
import assert from "node:assert/strict";
import { serve } from "../server/rooms";

test(
  "permanent exit revokes identity and token, preserves seat assets and schedules one AI turn",
  { timeout: 13000 },
  async (t) => {
    const dir = mkdtempSync(join(tmpdir(), "camel-bot-"));
    const boot = () =>
      serve(0, "127.0.0.1", 90000, async (code) => code, localStore(dir));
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
      b = await connect(),
      c = await connect();
    a.send({ op: "create", login: "A" });
    const { code, token } = await a.next((m) => m.code);
    b.send({ op: "join", code, login: "B" });
    const other = await b.next((m) => m.token);
    c.send({ op: "join", code, login: "C" });
    await c.next((m) => m.code);
    for (const p of [b, c]) p.send({ op: "ready" });
    await a.next(
      (m) => m.seats?.length === 3 && m.seats.every((s: any) => s.ready),
    );
    a.send({ op: "start" });
    await a.next((m) => m.game);
    a.send({
      op: "play",
      version: 0,
      action: { type: "ticket", color: "blue" },
    });
    const before = await c.next((m) => m.game?.version === 1);
    a.send({ op: "leave" });
    const replaced = await c.next((m) => m.seats?.[0].bot === 0);
    assert.deepEqual(replaced.game, before.game);
    assert.equal(replaced.seats[0].nickname, "阿布");
    for (const op of ["resume", "join"]) {
      const p = await connect();
      p.send({ op, login: "A", code, token });
      assert.ok((await p.next((m) => m.error || m.code)).error);
    }
    b.ws.close();
    await c.next((m) => m.seats?.[1].online === false);
    for (const login of ["A", "B", "B"]) {
      const p = await connect();
      p.send({ op: "surrender", code, token: other.token, login });
      await p.next((m) => m.left);
      if (login === "A") {
        const row = JSON.parse(readFileSync(join(dir, code + ".json"), "utf8"));
        assert.equal(row.seats[1].identity, "B");
      }
    }
    const taking = await c.next((m) => m.seats?.[1].bot === 1);
    assert.equal(taking.game.turn, 1);
    assert.ok(taking.remainingMs < 5000);
    const played = await c.next((m) => m.game?.version === 2);
    assert.equal(played.game.turn, 2);
    assert.equal(played.history.length, 2);
    c.send({ op: "leave" });
    await c.next((m) => m.left);
    assert.equal(existsSync(join(dir, code + ".json")), false);
  },
);

import { online } from "../src/online";
test("relaunch sends pending exit without attempting to resume", async () => {
  const seat = { code: "123456", token: "a".repeat(48) };
  let data = JSON.stringify({ pending: [seat] });
  const sent: unknown[] = [];
  const net = online(
    (open, message) => {
      queueMicrotask(open);
      return {
        send(raw) {
          sent.push(JSON.parse(raw));
          message(JSON.stringify({ left: true }));
        },
        close() {},
      };
    },
    () => {},
    undefined,
    undefined,
    undefined,
    {
      read: () => data,
      write: (value) => {
        data = value;
      },
    },
  );
  assert.equal(net.savedRoom, undefined);
  net.restore();
  await new Promise((resolve) => setTimeout(resolve, 30));
  assert.deepEqual(sent, [{ op: "surrender", ...seat }]);
  assert.equal(net.pendingExit, false);
  assert.equal(JSON.parse(data), null);
});
