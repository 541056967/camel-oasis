import { soundBank } from "./audio";
import { originals } from "./paper";
import { setAvatarLoader } from "./players";
import { game } from "./app";
const surface = () => document.createElement("canvas");
const canvas = document.body.appendChild(surface());
async function start() {
  try {
    const stock = await originals(() => new Image());
    const app = game(
      stock,
      canvas,
      surface,
      (f) => requestAnimationFrame(f),
      (open, msg, close) => {
        const ws = new WebSocket("ws://" + location.hostname + ":8078");
        ws.onopen = open;
        ws.onmessage = (e) => msg(String(e.data));
        ws.onclose = e=>close(e.code);
        return ws;
      },
      soundBank((path, loop = false) => {
        const player = new Audio(path);
        player.loop = loop;
        player.volume = loop ? 0.16 : 1;
        player.preload = "auto";
        return {
          play() {
            if (!loop) player.currentTime = 0;
            return player.play();
          },
          stop() { player.pause(); },
        };
      }, {
        read: () => localStorage.getItem("oasis-music") !== "off",
        save: (enabled) => localStorage.setItem("oasis-music", enabled ? "on" : "off"),
      }),
      undefined,
      async (current) => window.prompt("昵称（最多 6 个汉字或 12 个英文字符）", current) ?? undefined,
      {
        read: () => JSON.parse(localStorage.getItem("oasis-profile") || "null") ?? undefined,
        save: profile => localStorage.setItem("oasis-profile", JSON.stringify(profile)),
      },
      {read:()=>localStorage.getItem("oasis-room") || "",write:value=>localStorage.setItem("oasis-room",value)},
      {read:()=>localStorage.getItem("oasis-guide-v1") || "",write:value=>localStorage.setItem("oasis-guide-v1",value)},
    );
    setAvatarLoader(() => new Image(), () => app.redraw());
    function resize() {
      canvas.style.width = innerWidth + "px";
      canvas.style.height = innerHeight + "px";
      app.resize(innerWidth, innerHeight, devicePixelRatio);
    }
    resize();
    document.body.dataset.loaded = "paper";
    window.addEventListener("resize", resize);
    canvas.onpointerdown = (e) => {
      if (e.isPrimary && e.button === 0) app.tap(e.clientX, e.clientY);
    };
    document.onvisibilitychange = () => app.pause(document.hidden);
  } catch (e) {
    document.body.textContent = String(e);
    throw e;
  }
}
void start();
