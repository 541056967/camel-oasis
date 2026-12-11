import { chromium } from "playwright-core";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  for (const width of [960, 1170]) {
    const page = await browser.newPage({ viewport: { width, height: 540 } });
    page.on("pageerror", (e) => {
      console.error(e);
      process.exitCode = 1;
    });
    page.on("console", (m) => {
      if (m.type() === "error" || m.text().includes("备用纤维")) {
        console.error(m.text());
        process.exitCode = 1;
      }
    });
    await page.clock.install({ time: new Date("2026-01-01T00:00:00Z") });
    await page.clock.pauseAt(new Date("2026-01-01T00:00:01Z"));
    await page.goto("http://127.0.0.1:8077");
    await page.waitForSelector("body[data-loaded=paper]", { timeout: 6000 });
    async function shot(ms, name) {
      await page.clock.fastForward(ms);
      await page.screenshot({
        path: "/tmp/oasis-" + width + name + ".png",
        timeout: 5000,
      });
    }
    await shot(100, "start");
    await page.mouse.click(width / 2 - 95, 350);
    await shot(1430, "walk1");
    await shot(135, "walk2");
    await shot(585, "approach");
    await shot(220, "landing");
    await shot(630, "stack");
    await shot(1140, "release");
    await shot(1260, "split");
    await shot(1500, "end");
    for (const mode of ["low", "high"]) {
      await page.mouse.click(width - 208, 46);
      await shot(120, mode);
    }
    async function tap(x, y, ms, name) {
      await page.mouse.click(x, y);
      await shot(ms, name);
    }
    await tap(width - 330, 490, 100, "lobby");
    if (width === 1170) await tap(width / 2 + 220, 270, 100, "eight");
    await tap(width / 2 + 95, 350, 6500, "race");
    await tap(width - 343, 490, 100, "tickets");
    await tap(width / 2 - 250, 300, 300, "took");
    await shot(500, "received");
    await tap(width - 210, 490, 100, "tiles");
    await tap(width / 2 + 268, 278, 100, "side");
    await tap(width / 2 - 120, 270, 100, "placed");
    await tap(width - 85, 490, 100, "secret");
    await tap(width / 2, 300, 100, "private");
    await tap(width / 2 + 145, 145, 100, "loser");
    await tap(width / 2 - 250, 350, 100, "bet");
    await shot(750, "sealed");
    if (width === 1170)
      for (let j = 0; j < 7; j++) {
        await tap(width - 343, 490, 80, "more");
        await tap(width / 2 + ((j % 5) - 2) * 155, 280, 850, "more-taken");
      }
    await tap(width - 480, 490, 350, "shake");
    await shot(850, "die");
    await shot(4300, "roll0");
    for (let i = 1; i < 5; i++) await tap(width - 480, 490, 5500, "roll" + i);
    await page.close();
  }
  const wxPage = await browser.newPage({
    viewport: { width: 960, height: 540 },
  });
  await wxPage.route("http://127.0.0.1:8077/mock", (r) =>
    r.fulfill({ contentType: "text/html", body: "<body></body>" }),
  );
  await wxPage.goto("http://127.0.0.1:8077/mock");
  await wxPage.evaluate(() => {
    let first = true;
    window.wx = {
      getLaunchOptionsSync: () => ({ query: { room: "123456" } }),
      login: ({ success }) => success({ code: "test-login" }),
      shareAppMessage(value) {
        this.sent = value;
      },
      connectSocket({ url }) {
        this.url = url;
        return {
          onOpen(f) {
            setTimeout(f, 0);
          },
          onClose() {},
          onError() {},
          onMessage(f) {
            this.reply = f;
          },
          close() {},
          send({ data }) {
            wx.request = JSON.parse(data);
            this.reply({
              data: JSON.stringify({
                code: "123456",
                seat: 0,
                seats: [{ ready: false, online: true }],
                token: "private",
              }),
            });
          },
        };
      },
      createImage: () => new Image(),
      loadSubpackage: ({ success }) => success(),
      createCanvas() {
        const c = document.createElement("canvas");
        if (first) {
          document.body.appendChild(c);
          first = false;
        }
        return c;
      },
      getWindowInfo: () => ({
        windowWidth: 960,
        windowHeight: 540,
        pixelRatio: 1,
      }),
      onWindowResize() {},
      onHide(f) {
        this.hide = f;
      },
      onShow(f) {
        this.show = f;
      },
      onTouchStart(f) {
        this.tap = f;
      },
      showModal(o) {
        throw Error(o.content);
      },
    };
  });
  wxPage.on("pageerror", (e) => {
    console.error(e);
    process.exitCode = 1;
  });
  await wxPage.addScriptTag({ path: "minigame/game.js" });
  await wxPage.waitForFunction(() => !!window.wx.tap);
  await wxPage.evaluate(async () => {
    await new Promise(requestAnimationFrame);
    for (let i = 0; i < 3; i++) {
      wx.hide();
      wx.show();
    }
    wx.tap({ touches: [{ clientX: 650, clientY: 440 }] });
  });
  await wxPage.waitForFunction(() => window.wx.request, {}, { timeout: 5000 });
  await wxPage.evaluate(async () => {
    await new Promise(requestAnimationFrame);
    if (wx.request.code !== "123456" || wx.request.op !== "join")
      throw Error("invitation failed");
    if (wx.url.startsWith("wss:") && wx.request.login !== "test-login")
      throw Error("login missing");
    wx.tap({ touches: [{ clientX: 710, clientY: 88 }] });
    if (wx.sent?.query !== "room=123456") throw Error("invalid share payload");
  });
} finally {
  await browser.close();
}
