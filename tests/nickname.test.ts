import test from "node:test";
import assert from "node:assert/strict";
import { nickname, syncedName } from "../src/players";

test("昵称保留英文大小写，按中英文混排宽度限制", () => {
  assert.equal(nickname(" WonderLand "), "WonderLand");
  assert.equal(nickname("ABCDEFGHIJKLM"), "ABCDEFGHIJKL");
  assert.equal(nickname("沙漠旅行小队长"), "沙漠旅行小队");
  assert.equal(nickname("驼WonderLand!"), "驼WonderLand");
  assert.equal(nickname("Wonder\u202eLand"), "WonderLand");
});
test("仅补全旧版截断的微信昵称，保留不同的自定义名", () => {
  assert.equal(syncedName("Wonder", "WonderLand"), "WonderLand");
  assert.equal(syncedName("小驼", "WonderLand"), "小驼");
  assert.equal(syncedName("Wonder", "微信用户"), "Wonder");
});
