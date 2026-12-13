import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({ viewport: { width: 960, height: 540 } });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.addInitScript(() => {
    const proto = CanvasRenderingContext2D.prototype,
      orig = proto.fillText;
    window.labels = [];
    proto.fillText = function (t, ...args) {
      window.labels.push(t);
      return orig.call(this, t, ...args);
    };
  });
  const wait = (t) =>
    p.waitForFunction(
      (v) => window.labels.some((l) => String(l).includes(v)),
      t,
      { timeout: 12000 },
    );
  const click = async (x, y, t) => {
    await p.evaluate(() => (window.labels = []));
    await p.mouse.click(x, y);
    await wait(t);
  };
  const url = process.env.AI_URL || "http://127.0.0.1:8093";
  const shot = async (name) => {
    if (process.env.AI_SHOTS) {
      await p.waitForTimeout(400);
      await p.screenshot({ path: "/tmp/ai-" + name + ".png" });
    }
  };
  await p.goto(url);
  await wait("本地模式");
  await click(235, 450, "AI 旅伴");
  await click(724, 270, "8 人");
  await click(431, 366, "单人挑战");
  await click(250, 336, "纳吉");
  await shot("solo");
  await click(710, 335, "快速行动");
  await click(480, 430, "7 位旅伴");
  await click(589, 366, "跳过入场");
  await click(866, 42, "掷骰");
  await click(615, 490, "红骆驼");
  await click(223, 300, "正在思考");
  await wait("阿布 ·");
  await p.reload();
  await wait("好友房");
  await click(725, 450, "创建房间");
  await click(335, 274, "AI 旅伴");
  await click(710, 350, "＋ 旅伴");
  await click(245, 335, "阿布");
  await click(400, 335, "补至 3 人");
  await shot("host");
  await click(480, 430, "开局补至");
  await click(480, 442, "取消准备");
  await click(656, 441, "跳过入场");
  await click(860, 43, "掷骰");
  assert.deepEqual(errors, []);
  console.log("AI controls and games passed");
} finally {
  await browser.close();
}
