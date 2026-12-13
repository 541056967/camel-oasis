import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({ viewport: { width: 860, height: 460 } });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.addInitScript(() => {
    const proto = CanvasRenderingContext2D.prototype,
      orig = proto.fillText;
    window.seen = [];
    proto.fillText = function (text, ...args) {
      window.seen.push(text);
      return orig.call(this, text, ...args);
    };
  });
  const wait = async (text) =>
    p.waitForFunction((t) => window.seen.includes(t), text, { timeout: 10000 });
  const tap = async (x, y, text) => {
    await p.evaluate(() => (window.seen = []));
    await p.mouse.click(x, y);
    await wait(text);
  };
  await p.goto(process.env.GUIDE_URL || "http://127.0.0.1:8093");
  await wait("新手教学");
  await tap(70, 38, "谁会一起走？");
  await tap(536, 315, "红带蓝走两格，蓝仍然领先。");
  for (const [i, title] of [
    "当心反向搭车",
    "落在牌上会怎样？",
    "这张卡能赚多少？",
    "越早猜对，赚得越多",
  ].entries()) {
    if (process.env.GUIDE_SHOTS) {
      await p.waitForTimeout(450);
      await p.screenshot({ path: "/tmp/guide" + i + ".png" });
    }
    await tap(710, 380, title);
  }
  await tap(491, 215, "第一个猜对，赚 8 币");
  if (process.env.GUIDE_SHOTS) {
    await p.waitForTimeout(480);
    await p.screenshot({ path: "/tmp/guide-final.png" });
  }
  await tap(735, 215, "第五个及以后猜对，赚 1 币");
  await tap(544, 323, "猜错扣 1 币，最低扣到 0 币");
  await tap(682, 323, "点选金币堆，试试不同顺序");
  await tap(710, 380, "规则手册");
  await p.reload();
  await wait("规则手册");
  await tap(70, 38, "谁会一起走？");
  await tap(555, 100, "这张卡能赚多少？");
  await tap(135, 379, "规则手册");
  await tap(210, 390, "开始比赛");
  await tap(515, 317, "跳过入场");
  await tap(770, 37, "规则");
  if (process.env.GUIDE_SHOTS) {
    await p.waitForTimeout(450);
    await p.screenshot({ path: "/tmp/guide-race.png" });
  }
  await tap(600, 35, "谁会一起走？");
  await tap(135, 379, "掷骰");
  assert.deepEqual(errors, []);
  console.log("Guide passed");
} finally {
  await browser.close();
}
