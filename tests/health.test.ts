import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { serve } from "../server/rooms";
test("health endpoint on room port returns only service status", async (t) => {
  const s = serve(0);
  t.after(() => {
    s.close();
  });
  await once(s, "listening");
  const url = "http://127.0.0.1:" + (s.address() as { port: number }).port;
  const res = await fetch(url + "/healthz", {
    headers: { "x-wx-openid": "fake" },
  });
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { ok: true, service: "camel-rooms" });
  assert.equal((await fetch(url + "/secret")).status, 404);
});
