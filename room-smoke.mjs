import { chromium } from "playwright-core";
const b = await chromium.launch({
  channel: "chrome",
  args: [
    "--enable-unsafe-swiftshader",
    "--disable-background-timer-throttling",
  ],
});
try {
  const pages = [];
  async function click(p, x, y) {
    await p.bringToFront();
    await p.mouse.click(x, y);
    await p.waitForTimeout(250);
  }
  async function has(p, word) {
    await p.bringToFront();
    await p.waitForFunction(
      (w) => window.text.some((s) => s.includes(w)),
      word,
      { timeout: 9000 },
    );
  }
  let code = "";
  for (let i = 0; i < 3; i++) {
    const p = await b.newPage({ viewport: { width: 960, height: 540 } });
    pages.push(p);
    p.on("pageerror", console.error);
    await p.addInitScript(() => {
      window.text = [];
      const WS = window.WebSocket;
      window.WebSocket = class extends WS {
        constructor(...args) { super(...args); window.lastSocket=this; }
      };
      const proto = CanvasRenderingContext2D.prototype,
        fill = proto.fillText,
        clear = proto.clearRect;
      proto.clearRect = function (...args) {
        if (this.canvas.width === 960) window.text = [];
        return clear.apply(this, args);
      };
      proto.fillText = function (t, ...args) {
        if (this.canvas.width === 960) window.text.push(t);
        return fill.call(this, t, ...args);
      };
    });
    await p.goto("http://127.0.0.1:8077");
    await has(p, "好友房");
    await click(p, 725, 450);
    await has(p, "创建房间");
    if (i) {
      await click(p, 625, 274);
      await has(p, "输入六位房间号");
      for (const d of code) {
        const k = (Number(d) + 9) % 10;
        await click(p, 300 + (k % 5) * 91.5, 244 + Math.floor(k / 5) * 56);
      }
      await click(p, 660, 444);
    } else await click(p, 335, 274);
    await has(p, "你是玩家");
    code = await p.evaluate(() =>
      window.text.find((s) => s.startsWith("房间 ")).slice(3),
    );
    if (!i) {
      p.once("dialog", dialog => dialog.accept("纸舟"));
      await click(p, 292, 348);
      await has(p, "纸舟");
      await click(p, 480, 348);
      await p.waitForFunction(() => JSON.parse(localStorage.getItem("oasis-profile")).avatar === 1);
    } else await has(p, "纸舟");
    if (i) await click(p, 575, 436);
    await has(p, "取消准备");
  }
  const [a, c, d] = pages;
  await has(a, "玩家 3");
  await a.screenshot({ path: "/tmp/room-ready.png" });
  await click(a, 655, 444);
  await has(a, "掷骰");
  await has(a, "轮到你");
  await has(d, "等待纸舟");
  await click(a, 480, 490);
  await has(c, "掷骰");
  await has(d, "等待玩家 2");
  await d.reload();
  await has(d, "继续 "+code);
  await click(d,110,45);
  await has(d,"等待玩家 2");
  await click(d, 885, 42);
  await has(d,"玩家资产");
  await click(d, 241, 387);
  await has(d,"操作记录");
  await has(d,"纸舟");
  await has(d,"掷骰 ·");
  await click(a, 544, 39);
  await has(a, "确认退出");
  await click(a, 388, 330);
  await has(a, "退出对局");
  await c.evaluate(() => window.lastSocket.close());
  await has(c,"正在重连房间");
  await c.screenshot({path:"/tmp/room-reconnecting.png"});
  await click(c,480,330);
  await has(c,"确认退出");
  await click(c,566,330);
  await has(c,"好友房");
  await c.waitForFunction(()=>!JSON.parse(localStorage.getItem("oasis-room"))?.pending);
  await has(a,"阿布");
  await c.reload();
  await has(c,"好友房");
  if(await c.evaluate(()=>window.text.some(t=>String(t).startsWith("继续 "))))throw Error("退出后仍可恢复");
  console.log("Three clients verified profiles, turn prompts and public action history");
} finally {
  await b.close();
}
