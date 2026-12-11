import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { WebSocket } from "ws";
import { serve } from "../server/rooms";
import { exchange } from "../server/auth";
import { invitation } from "../src/invite";
test("only use six-digit invitation codes", () => {
  assert.equal(invitation({ query: { room: "123456" } }), "123456");
  assert.equal(invitation({ query: { room: "123456&token=bad" } }), undefined);
});
test("exchange rejects errors and keeps session key on server", async () => {
  const verify = exchange("app", "secret", async (url) => {
    assert.equal(new URL(url).searchParams.get("js_code"), "c");
    return Response.json({ openid: "id", session_key: "private" });
  });
  assert.equal(await verify("c"), "id");
  await assert.rejects(
    exchange("app", "secret", async () => Response.json({ errcode: 40029 }))(
      "c",
    ),
  );
});
test(
  "authenticated rooms reject anonymous, duplicate and stolen seat credentials",
  { timeout: 5000 },
  async (t) => {
    const server = serve(0, "127.0.0.1", 90000, async (code) => {
      if (!code) throw Error("invalid");
      return code;
    });
    await once(server, "listening");
    const sockets: WebSocket[] = [];
    t.after(() => {
      sockets.forEach((s) => s.terminate());
      server.close();
    });
    async function request(m: object) {
      const ws = new WebSocket(
        "ws://127.0.0.1:" + (server.address() as { port: number }).port,
      );
      sockets.push(ws);
      await once(ws, "open");
      ws.send(JSON.stringify(m));
      return JSON.parse(String((await once(ws, "message"))[0]));
    }
    assert.ok((await request({ op: "create" })).error);
    const { code, token } = await request({ op: "create", login: "A" });
    assert.ok(code && token);
    assert.ok((await request({ op: "resume", code, token, login: "B" })).error);
    assert.ok((await request({ op: "join", code, login: "A" })).error);
    const other = await request({ op: "join", code, login: "B" });
    assert.equal(other.seat, 1);
    assert.equal(other.seats[0].identity, undefined);
  },
);
