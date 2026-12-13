import test from "node:test";
import assert from "node:assert/strict";
import { WebSocket } from "ws";
import { once } from "node:events";
import { serve } from "../server/rooms";
test(
  "three seats sync, protect cards, reject stale turns and resume",
  { timeout: 8000 },
  async (t) => {
    const server = serve(0);
    await once(server, "listening");
    const sockets: WebSocket[] = [];
    t.after(() => {
      sockets.forEach((s) => s.terminate());
      server.close();
    });
    async function client() {
      const ws = new WebSocket(
        "ws://127.0.0.1:" + (server.address() as { port: number }).port,
      );
      sockets.push(ws);
      await once(ws, "open");
      const queue: any[] = [];
      ws.on("message", (buf) => queue.push(JSON.parse(String(buf))));
      return {
        ws,
        send: (m: object) => ws.send(JSON.stringify(m)),
        async next(predicate: (v: any) => boolean) {
          for (;;) {
            while (queue.length) {
              const v = queue.shift();
              if (predicate(v)) return v;
            }
            await once(ws, "message");
          }
        },
      };
    }
    const a = await client(),
      b = await client(),
      c = await client();
    a.send({ op: "create", profile:{nickname:"WonderLand",avatar:3} });
    const { code, seats } = await a.next((m) => m.code);
    assert.equal(seats[0].ready, true);
    a.send({ op: "ready" });
    assert.equal((await a.next(m=>m.seats)).seats[0].ready, false);
    a.send({ op: "ready" });
    assert.equal((await a.next(m=>m.seats)).seats[0].ready, true);
    b.send({ op: "join", code });
    const { token, seats: joined } = await b.next((m) => m.token);
    assert.deepEqual(joined.map((s: any) => s.ready), [true, false]);
    b.send({op:"profile",nickname:"纸船",avatar:6});
    await a.next(m=>m.seats?.[1]?.nickname==="纸船");
    c.send({ op: "join", code });
    await c.next((m) => m.token);
    for (const p of [b, c]) p.send({ op: "ready" });
    await a.next(
      (m) => m.seats?.length === 3 && m.seats.every((s: any) => s.ready),
    );
    a.send({ op: "start" });
    const started = await c.next((m) => m.game);
    assert.equal(started.seats[0].nickname,"WonderLand");
    assert.equal(started.seats[1].avatar,6);
    assert.ok(started.remainingMs > 0 && started.remainingMs <= 90000);
    c.send({ op: "play", version: 0, action: { type: "roll" } });
    await c.next((m) => m.error);
    a.send({
      op: "play",
      version: 0,
      action: { type: "winner", color: "blue" },
    });
    const hidden = await b.next((m) => m.game?.version === 1);
    assert.equal(hidden.game.bets[0].color, undefined);
    assert.equal(hidden.action.color, undefined);
    assert.deepEqual(hidden.history,[{leg:1,version:1,seat:0,text:"密封了冠军预测"}]);
    b.send({ op: "play", version: 0, action: { type: "roll" } });
    await b.next((m) => m.error);
    b.ws.close();
    await a.next((m) => m.seats?.[1]?.online === false);
    const d = await client();
    d.send({ op: "resume", code, token });
    const restored = await d.next((m) => m.game);
    assert.equal(restored.seat,1);
    assert.deepEqual(restored.history,hidden.history);
    assert.equal(restored.seats[1].nickname,"纸船");
    d.send({ op: "play", version: 1, action: { type: "roll" } });
    const states = await Promise.all(
      [a, c, d].map((p) => p.next((m) => m.game?.version === 2)),
    );
    assert.equal(states[2].history.length,2);
    assert.deepEqual(states[0].game.track, states[2].game.track);
  },
);
