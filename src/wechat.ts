import { soundBank } from "./audio";
import "./wechat-polyfill";
import { originals } from "./paper";
import { game } from "./app";
import { invitation, Launch } from "./invite";
type SocketTask = {
  onOpen(f: () => void): void;
  onMessage(f: (e: { data: string }) => void): void;
  onClose(f: (event?:{code?:number}) => void): void;
  onError(f: () => void): void;
  send(o: { data: string }): void;
  close(o: object): void;
};
declare const __ROOM_URL__: string;
declare const __CLOUD_ENV__: string;
declare const __CLOUD_SERVICE__: string;
let cloudReady = false;
declare const wx: {
  login(o: { success: (v: { code: string }) => void; fail: () => void }): void;
  shareAppMessage(o: { title: string; query: string }): void;
  getLaunchOptionsSync?(): Launch;
  cloud?: {
    init(o: { env: string; traceUser: boolean }): void;
    connectContainer(o: {
      config: { env: string };
      service: string;
      path: string;
    }): Promise<{ socketTask?: SocketTask }>;
  };
  connectSocket(o: { url: string; success: () => void }): SocketTask;
  getStorageSync(key: string): unknown;
  setStorageSync(key: string, value: string): void;
  createInnerAudioContext(): { src: string; loop: boolean; volume: number; pause(): void; play(): void; stop(): void };
  createImage(): HTMLImageElement;
  loadSubpackage(o: {
    name: string;
    success: () => void;
    fail: (e: unknown) => void;
  }): void;
  createCanvas(): HTMLCanvasElement;
  getWindowInfo(): {
    windowWidth: number;
    windowHeight: number;
    pixelRatio: number;
    safeArea?: { left: number; right: number };
  };
  onTouchStart(
    f: (event: { touches: { clientX: number; clientY: number }[] }) => void,
  ): void;
  onHide(f: () => void): void;
  onShow(f: (options?: Launch) => void): void;
  onWindowResize(f: () => void): void;
  showModal(options: {
    title: string;
    content: string;
    showCancel: boolean;
    editable?: boolean;
    placeholderText?: string;
    success?: (result: {confirm: boolean; content?: string}) => void;
    fail?: () => void;
  }): void;
};
async function start() {
  try {
    const canvas = wx.createCanvas();
    if (!canvas.addEventListener)
      Object.assign(canvas, {
        addEventListener() {},
        removeEventListener() {},
        setAttribute() {},
      });
    const stock = await new Promise<void>((success, fail) =>
      wx.loadSubpackage({ name: "stock", success, fail }),
    )
      .then(() => originals(() => wx.createImage()))
      .catch((e) => {
        console.warn("使用备用纸纹", e);
        return undefined;
      });
    const app = game(
      stock,
      canvas,
      () => wx.createCanvas(),
      (f) => requestAnimationFrame(f),
      (open, msg, close) => {
        let ws: SocketTask | undefined,
          opened = false,
          ended = false,
          login: string | undefined;
        const queue: string[] = [];
        const fail = () => {
          if (!ended) {
            msg(JSON.stringify({ error: "微信登录失败，请重试" }));
            ws?.close({});
          }
        };
        const attach = (task: SocketTask) => {
          if (ended) {
            task.close({});
            return;
          }
          ws = task;
          task.onOpen(() => {
            opened = true;
            for (const data of queue.splice(0)) task.send({ data });
            if (__ROOM_URL__.startsWith("ws://")) return open();
            wx.login({
              success: (v) => {
                if (!v.code) return fail();
                login = v.code;
                if (!ended) open();
              },
              fail,
            });
          });
          task.onMessage((e) => msg(e.data));
          task.onClose((event) => {
            ended = true;
            close(event?.code);
          });
          task.onError(() => task.close({}));
        };
        const direct = () =>
          attach(wx.connectSocket({ url: __ROOM_URL__, success() {} }));
        if (__CLOUD_SERVICE__ && wx.cloud?.connectContainer) {
          try {
            if (!cloudReady) {
              wx.cloud.init({ env: __CLOUD_ENV__, traceUser: false });
              cloudReady = true;
            }
            const pending = wx.cloud.connectContainer({
              config: { env: __CLOUD_ENV__ },
              service: __CLOUD_SERVICE__,
              path: "/",
            });
            if (pending && typeof pending.then === "function")
              pending
                .then((r) => (r?.socketTask ? attach(r.socketTask) : direct()))
                .catch(() => direct());
            else direct();
          } catch {
            cloudReady = false;
            direct();
          }
        } else direct();
        return {
          send: (data) => {
            if (login) {
              data = JSON.stringify({ ...JSON.parse(data), login });
              login = undefined;
            }
            if (ws && opened) ws.send({ data });
            else queue.push(data);
          },
          close: () => {
            ended = true;
            ws?.close({});
          },
        };
      },
      soundBank((path, loop = false) => {
        const player = wx.createInnerAudioContext();
        player.loop = loop;
        player.volume = loop ? 0.16 : 1;
        player.src = path;
        return {
          play() { if (!loop) player.stop(); player.play(); },
          stop() { if (loop) player.pause(); else player.stop(); },
        };
      }, {
        read: () => wx.getStorageSync("oasis-music") !== "off",
        save: (enabled) => wx.setStorageSync("oasis-music", enabled ? "on" : "off"),
      }),
      (code) => {
        wx.shareAppMessage({
          title: "骆驼快跑 · 来加入房间 " + code,
          query: "room=" + code,
        });
      },
      (current) => new Promise(resolve => wx.showModal({
        title:"修改昵称", content:current, editable:true, placeholderText:"最多 6 个字",
        showCancel:true, success:r=>resolve(r.confirm ? r.content : undefined), fail:()=>resolve(undefined),
      })),
      {
        read: () => JSON.parse(String(wx.getStorageSync("oasis-profile") || "") || "null") ?? undefined,
        save: profile => wx.setStorageSync("oasis-profile", JSON.stringify(profile)),
      },
      {read:()=>String(wx.getStorageSync("oasis-room")||""),write:value=>wx.setStorageSync("oasis-room",value)},
    );
    function resize() {
      const {
        windowWidth: w,
        windowHeight: h,
        pixelRatio,
        safeArea: s,
      } = wx.getWindowInfo();
      app.resize(
        w,
        h,
        pixelRatio,
        s?.left ?? 0,
        s ? Math.max(0, w - s.right) : 0,
      );
    }
    resize();
    wx.onWindowResize(resize);
    wx.onTouchStart(({ touches: [p] }) => {
      if (p) app.tap(p.clientX, p.clientY);
    });
    wx.onHide(() => app.pause(true));
    const invite = (o?: Launch) => {
      const code = invitation(o);
      if (code) app.invite(code);
    };
    invite(wx.getLaunchOptionsSync?.());
    wx.onShow((o) => {
      app.pause(false);
      invite(o);
    });
  } catch (error) {
    wx.showModal({
      title: "场景启动失败",
      content: String(error),
      showCancel: false,
    });
  }
}
void start();
