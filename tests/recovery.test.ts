import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { WebSocket } from "ws";
import { serve } from "../server/rooms";
import { mysqlStore } from "../server/store";

test(
  "three players restore a committed game after both instances restart",
  { skip: !process.env.TEST_ROOM_DATABASE_URL, timeout: 15000 },
  async (t) => {
    const servers = new Set<ReturnType<typeof serve>>(),
      sockets = new Set<WebSocket>();
    async function boot() {
      const srv = serve(
        0,
        "127.0.0.1",
        90000,
        undefined,
        await mysqlStore(process.env.TEST_ROOM_DATABASE_URL!),
      );
      servers.add(srv);
      await once(srv, "listening");
      return (srv.address() as { port: number }).port;
    }
    async function shutdown() {
      for (const s of sockets) s.terminate();
      sockets.clear();
      await Promise.all(
        [...servers].map((s) => new Promise<void>((ok) => s.close(() => ok()))),
      );
      servers.clear();
    }
    t.after(shutdown);
    async function client(port: number) {
      const ws = new WebSocket("ws://127.0.0.1:" + port);
      sockets.add(ws);
      const queue: any[] = [];
      ws.on("message", (raw) => queue.push(JSON.parse(String(raw))));
      await once(ws, "open");
      return {
        send: (m: object) => ws.send(JSON.stringify(m)),
        async next(accept: (m: any) => boolean) {
          for (;;) {
            while (queue.length) {
              const m = queue.shift();
              if (accept(m)) return m;
            }
            await once(ws, "message");
          }
        },
      };
    }
    t.mock.method(Math, "random", () => 0.1);
    const [p, q] = await Promise.all([boot(), boot()]);
    const peers = await Promise.all([client(p), client(q), client(p)]);
    const tokens: string[] = [];
    let code = "";
    for (const peer of peers) {
      peer.send({ op: code ? "join" : "create", code });
      const m = await peer.next((m) => m.token);
      tokens.push(m.token);
      code = m.code;
      if (peer !== peers[0]) peer.send({ op: "ready" });
    }
    await peers[0].next(
      (m) => m.seats?.length === 3 && m.seats.every((s: any) => s.ready),
    );
    peers[0].send({ op: "start" });
    await peers[0].next((m) => m.game);
    peers[0].send({
      op: "play",
      version: 0,
      action: { type: "winner", color: "blue" },
    });
    let before = await Promise.all(
      peers.map((p) => p.next((m) => m.game?.version === 1)),
    );
    for (let version = 1; version <= 5; version++) {
      peers[version % 3].send({
        op: "play",
        version,
        action: { type: "roll" },
      });
      before = await Promise.all(
        peers.map((p) => p.next((m) => m.game?.version === version + 1)),
      );
    }
    assert.equal(before[0].game.leg, 2);
    assert.equal(before[0].game.bets[0].color, "blue");
    assert.equal(before[1].game.bets[0].color, undefined);
    await shutdown();
    const [r, s] = await Promise.all([boot(), boot()]);
    const restored = await Promise.all([client(s), client(r), client(s)]);
    for (const [i, peer] of restored.entries()) {
      peer.send({ op: "resume", code, token: tokens[i] });
      const m = await peer.next((m) => m.game);
      assert.deepEqual(m.game, before[i].game);
      assert.deepEqual(m.history, before[i].history);
      assert.equal(m.seat, i);
    }
    restored[0].send({ op: "play", version: 6, action: { type: "roll" } });
    for (const peer of restored)
      assert.equal(
        (await peer.next((m) => m.game?.version === 7)).history.length,
        7,
      );
  },
);

test(
  "MySQL serializes concurrent edits of a new room and rolls back rejected edits",
  { skip: !process.env.TEST_ROOM_DATABASE_URL },
  async (t) => {
    const { randomInt } = await import("node:crypto");
    const code = String(randomInt(100000, 1000000));
    const stores = await Promise.all([
      mysqlStore(process.env.TEST_ROOM_DATABASE_URL!),
      mysqlStore(process.env.TEST_ROOM_DATABASE_URL!),
    ]);
    t.after(async () => {
      await stores[0].edit(code, () => undefined);
      await Promise.all(stores.map((s) => s.close()));
    });
    await Promise.all(
      Array.from({ length: 16 }, (_, i) =>
        stores[i % 2].edit(code, (old) => ({
          ...(old ?? {
            code,
            seats: [],
            history: [],
            expires: Date.now() + 60000,
          }),
          rev: (old?.rev ?? 0) + 1,
        })),
      ),
    );
    await assert.rejects(
      stores[1].edit(code, (r) => {
        r!.rev = 99;
        throw Error("cancel");
      }),
    );
    assert.equal((await stores[0].edit(code, (r) => r))?.rev, 16);
  },
);

test("cloud MySQL settings preserve special characters in credentials", async () => {
  const { roomDatabaseUrl } = await import("../server/store");
  const url = new URL(
    roomDatabaseUrl({
      MYSQL_ADDRESS: "db:3306",
      MYSQL_USERNAME: "room",
      MYSQL_PASSWORD: "x@:/#%!",
      MYSQL_DATABASE: "camel",
    })!,
  );
  assert.equal(decodeURIComponent(url.password), "x@:/#%!");
  assert.equal(url.host, "db:3306");
  assert.throws(() => roomDatabaseUrl({ MYSQL_ADDRESS: "db:3306" }));
});
