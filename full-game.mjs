import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
  page.on("pageerror", (e) => {
    console.error(e);
    process.exitCode = 1;
  });
  await page.addInitScript(() => {
    const p = CanvasRenderingContext2D.prototype,
      fill = p.fillText,
      clear = p.clearRect;
    window.labels = [];
    p.clearRect = function (...args) {
      if (this.canvas.width === 960) window.labels = [];
      return clear.apply(this, args);
    };
    p.fillText = function (text, ...args) {
      if (this.canvas.width === 960) window.labels.push(text);
      return fill.call(this, text, ...args);
    };
  });
  await page.clock.install({ time: new Date("2026-01-01T00:00:00Z") });
  await page.clock.pauseAt(new Date("2026-01-01T00:00:01Z"));
  await page.goto("http://127.0.0.1:8077");
  await page.waitForSelector("body[data-loaded=paper]");
  const labels = () => page.evaluate(() => window.labels);
  async function tap(x, y, ms = 110) {
    await page.mouse.click(x, y);
    await page.clock.fastForward(ms);
  }
  await page.clock.fastForward(100);
  await tap(235, 450);
  await tap(575, 368, 6500);
  await tap(875, 490);
  await tap(547, 400);
  await tap(230, 350, 850);
  let legs = 0;
  for (let i = 0; i < 180; i++) {
    const a = await labels();
    if (a.some((s) => s.startsWith("终局 ·"))) break;
    if (a.includes("下一赛段")) {
      legs++;
      await tap(480, 477);
      continue;
    }
    assert.ok(a.includes("掷骰"), JSON.stringify(a));
    await tap(480, 490, 8200);
  }
  console.log("legs", legs, await labels());
  assert.ok((await labels()).includes("再来一局"));
  await page.screenshot({ path: "/tmp/oasis-final.png" });
  await tap(695, 477);
  assert.ok((await labels()).includes("最终预测揭牌"));
  assert.ok((await labels()).includes("红骆驼"));
  await page.screenshot({ path: "/tmp/oasis-reveal.png" });
  await tap(480, 466);
  await tap(480, 477, 6500);
  assert.ok(
    (await labels()).includes("01") && (await labels()).includes("赛段"),
  );
} finally {
  await browser.close();
}
