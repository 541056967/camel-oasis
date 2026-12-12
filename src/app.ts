import { CardLayer, showingCards } from "./card-layer";
import type { ProfileStore } from "./players";
import type { soundBank } from "./audio";
import { online, Connect, RecoveryStore } from "./online";
import { inside } from "./table";
import { Race, raceUI } from "./race";
import { coinDisplaySeat } from "./coin-tray";
import type { Stock } from "./paper";
import { lens } from "./optics";
import * as T from "three";
import { Demo } from "./demo";
import { world, texture, Surface } from "./world";
export function game(
  stock: Stock | undefined,
  canvas: HTMLCanvasElement,
  surface: Surface,
  frame: (f: () => void) => void,
  connect: Connect,
  audio: ReturnType<typeof soundBank>,
  share?: (code: string) => void,
  editName?: (current: string) => Promise<string | undefined>,
  profileStore?: ProfileStore,
  recovery?: RecoveryStore,
) {
  const gl = canvas.getContext("webgl2", { antialias: true, alpha: false });
  if (!gl) throw Error("需要 WebGL 2 才能运行纸艺赛道");
  const renderer = new T.WebGLRenderer({
    canvas,
    context: gl,
    antialias: true,
  });
  renderer.autoClear = false;
  const glHasAlpha = !!gl.getContextAttributes()?.alpha;
  renderer.shadowMap.type = T.BasicShadowMap;

  const d = new Demo(),
    board = world(surface, stock);
  const effects = lens(renderer, board);
  const ui = surface(),
    g = ui.getContext("2d")!,
    hud = new T.Scene(),
    eye = new T.OrthographicCamera(-1, 1, 1, -1, 0, 2);
  const map = texture(ui),
    panel = new T.Mesh(
      new T.PlaneGeometry(2, 2),
      new T.MeshBasicMaterial({ map, transparent: true, depthTest: false }),
    );
  panel.position.z = -1;
  hud.add(panel);
  const cards = new CardLayer(surface, hud);
  const backdrop = new T.Mesh(
    panel.geometry,
    new T.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      uniforms: { frameImage: { value: null } },
      vertexShader:
        "varying vec2 coords; void main(){coords=uv;gl_Position=vec4(position.xy,0.,1.);}",
      fragmentShader:
        "uniform sampler2D frameImage; varying vec2 coords; void main(){gl_FragColor=texture2D(frameImage,coords);}",
    }),
  );
  backdrop.position.z = -1;
  backdrop.visible = false;
  backdrop.renderOrder = -1;
  hud.add(backdrop);
  let snapshot: T.FramebufferTexture | undefined;
  function thaw() {
    backdrop.visible = false;
    backdrop.material.uniforms.frameImage.value = null;
    snapshot?.dispose();
    snapshot = undefined;
  }
  let race: Race | undefined,
    seats = 4,
    lobby = true;
  let w = 0,
    h = 0,
    ratio = 1,
    low = false,
    lock = false,
    follow = 1,
    debug = false,
    last = 0,
    previous = "",
    calls = 0,
    stats = "",
    left = 0,
    right = 0;
  let zones: Array<[number[][], () => void]> = [];
  let actions: Array<[number, number, number, number, () => void]> = [];
  const net = online(
    connect,
    (next) => {
      race = next;
      lobby = !next;
      previous = "";
      actions = [];
      zones = [];
    },
    share,
    editName,
    profileStore,
    recovery,
  );
  function resize(width: number, height: number, dpr: number, l = 0, r = 0) {
    w = width;
    h = height;
    ratio = dpr;
    left = l;
    right = r;
    renderer.shadowMap.enabled = !low;
    renderer.setPixelRatio(Math.min(low ? 1 : 1.5, dpr, 1600 / w, 960 / h));
    renderer.setSize(w, h, false);
    thaw();
    effects.resize(low);
    map.dispose();
    ui.width = Math.round(w * Math.min(2, dpr));
    ui.height = Math.round(h * Math.min(2, dpr));
    previous = "";
  }
  function draw() {
    const title =
      d.t === 0
        ? "蓝背着红，准备出发"
        : d.t < 2.6
          ? "蓝带着红前进两格"
          : d.t < 3.7
            ? "从上到下　红 · 蓝 · 绿"
            : d.t < 5.1
              ? "蓝从中层带走红"
              : "绿留在原格，红仍在蓝上方";
    const wallet = race ? coinDisplaySeat(race) : undefined;
    const key = [
      title,
      race?.state.version,
      race?.menu,
      race?.moving,
      race?.hudAnimating,
      Boolean(race?.entrance),
      race?.message,
      showingCards(race) ? undefined : race?.secondsLeft,
      wallet?.seat,
      wallet?.coins,
      audio.musicEnabled,
      d.running,
      lock,
      debug,
      low,
      debug ? stats : "",
    ].join();
    if (
      previous === key &&
      (!race?.hudAnimating || race.pickup || race.sealing)
    )
      return;
    cards.reset();
    previous = key;
    actions = [];
    zones = [];
    const scale = Math.min(w / 860, h / 460),
      W = w / scale,
      H = h / scale,
      L = 24 + left / scale,
      R = W - 24 - right / scale;
    g.setTransform(ui.width / W, 0, 0, ui.height / H, 0, 0);
    g.clearRect(0, 0, W, H);
    function label(
      text: string,
      x: number,
      y: number,
      size: number,
      color: string,
      center = false,
    ) {
      g.font = "bold " + size + "px sans-serif";
      g.textAlign = center ? "center" : "left";
      g.textBaseline = "middle";
      g.fillStyle = color;
      g.fillText(text, x, y);
    }
    function pill(
      text: string,
      x: number,
      y: number,
      width: number,
      fn: () => void,
      main = false,
    ) {
      g.fillStyle = main ? "#a73a24" : "#402d25";
      g.beginPath();
      g.arc(x + 21, y + 21, 21, Math.PI / 2, Math.PI * 1.5);
      g.arc(x + width - 21, y + 21, 21, -Math.PI / 2, Math.PI / 2);
      g.fill();
      label(text, x + width / 2, y + 21, 16, "#fff4d5", true);
      actions.push([x * scale, y * scale, width * scale, 42 * scale, fn]);
    }
    if (lobby || !race || (race.menu === "main" && !race.moving)) {
      const x = lobby ? R - 90 : R - 456;
      pill(
        audio.musicEnabled ? "音乐 开" : "音乐 关",
        x,
        19,
        86,
        audio.toggleMusic,
      );
    }
    if (lobby && net.active) {
      net.draw(g, W / 2, H / 2, label, pill);
      map.needsUpdate = true;
      return;
    }
    if (lobby) {
      if (net.savedRoom)
        pill(
          "继续 " + net.savedRoom,
          W / 2 + 85,
          H / 2 + 126,
          160,
          net.restore,
          true,
        );
      pill("好友房", W / 2 - 75, H / 2 + 126, 150, net.show, true);
      g.fillStyle = "#38231fee";
      g.fillRect(W / 2 - 273, H / 2 - 112, 546, 224);
      label("骆驼快跑", W / 2, H / 2 - 74, 33, "#ffebbb", true);
      label(
        "本地同屏   ·   选择玩家人数",
        W / 2,
        H / 2 - 36,
        16,
        "#efc18a",
        true,
      );
      for (let i = 3; i <= 8; i++)
        pill(
          i + " 人",
          W / 2 - 225 + (i - 3) * 76,
          H / 2 - 12,
          70,
          () => (seats = i),
          seats === i,
        );
      pill("叠跑演示", W / 2 - 162, H / 2 + 49, 146, () => {
        lobby = false;
        d.start();
      });
      pill(
        "开始比赛",
        W / 2,
        H / 2 + 49,
        162,
        () => {
          lobby = false;
          race = new Race(seats);
          race.startEntrance();
        },
        true,
      );
      map.needsUpdate = true;
      return;
    }
    if (!race) {
      label("骆驼快跑", L, 34, 27, "#59311f");
      label("绿 洲 赛 道    /    叠 跑 演 示", L, 61, 12, "#844622");
    }
    if (!race || (race.menu === "main" && !race.moving)) {
      pill(
        lock ? "锁定全景" : "自动跟拍",
        R - 108,
        19,
        108,
        () => (lock = !lock),
      );
      pill(low ? "省电" : "高清", R - 194, 19, 78, () => {
        low = !low;
        resize(w, h, ratio, left, right);
      });
      pill("性能", R - 280, 19, 78, () => (debug = !debug));
      if (debug) label(stats || "采样中…", R - 280, 81, 14, "#48251d");
    }
    if (race) {
      if (!race.moving && race.menu === "main") {
        const p = board.pyramidPoint();
        actions.push([
          ((1 + p.x) * w) / 2 - h * 0.08,
          ((1 - p.y) * h) / 2 - h * 0.09,
          h * 0.16,
          h * 0.18,
          () => race?.act({ type: "roll" }),
        ]);
      }
      raceUI(
        race,
        g,
        W,
        H,
        L,
        R,
        pill,
        label,
        () => {
          if (net.active) net.leave();
          race = undefined;
          lobby = true;
          d.reset();
        },
        (i, side) => board.project(i, W, H, side),
        (points, fn) =>
          zones.push([points.map(([x, y]) => [x * scale, y * scale]), fn]),
        stock?.map.image as CanvasImageSource,
        cards,
      );
      if (net.status) label(net.status, W / 2, 85, 18, "#962e21", true);
      map.needsUpdate = true;
      return;
    }
    pill("大厅", R - 317, H - 62, 80, () => {
      d.reset();
      lobby = true;
    });
    label(title, L, H - 40, 17, "#532e1e");
    pill("复位", R - 226, H - 62, 82, () => d.reset());
    pill(
      d.running ? "演示中…" : d.t ? "再看一次" : "演示叠跑  ▶",
      R - 136,
      H - 62,
      136,
      () => d.start(),
      true,
    );
    map.needsUpdate = true;
  }
  let times: number[] = [],
    elapsed = 0;
  let previousEntrance: Race["entrance"];
  function loop() {
    frame(loop);
    if (d.paused || !w) return;
    const now = Date.now(),
      dt = last ? (now - last) / 1000 : 0;
    last = now;
    if (previousEntrance && previousEntrance !== race?.entrance)
      audio.stopEntrance();
    previousEntrance = race?.entrance;
    d.tick(dt, audio.play);
    if (race?.moving) {
      race.tick(dt, audio.play);
    }
    follow = T.MathUtils.damp(follow, lock ? 0 : 1, 6, dt);
    const freeze = showingCards(race);
    if (!freeze && snapshot) thaw();
    if (!snapshot) {
      const zoom = board.update(d, w / h, follow, race, dt);
      if (low) {
        renderer.clear();
        renderer.render(board.scene, board.camera);
        calls = renderer.info.render.calls;
      } else calls = effects.draw(dt, zoom);
      if (freeze) {
        snapshot = new T.FramebufferTexture(canvas.width, canvas.height);
        snapshot.format = glHasAlpha ? T.RGBAFormat : T.RGBFormat;
        if (!glHasAlpha) snapshot.internalFormat = "RGB8";
        renderer.copyFramebufferToTexture(snapshot);
        backdrop.material.uniforms.frameImage.value = snapshot;
        backdrop.visible = true;
      }
    }
    times.push(dt * 1000);
    elapsed += dt;
    if (elapsed >= 1) {
      times.sort((a, b) => a - b);
      stats =
        Math.round(times.length / elapsed) +
        " FPS   P95 " +
        times[Math.ceil(times.length * 0.95) - 1].toFixed(1) +
        " ms   " +
        calls +
        " 次绘制";
      times = [];
      elapsed = 0;
    }
    draw();
    cards.update(race?.time ?? 0);
    renderer.render(hud, eye);
    if (race?.menu === "score")
      board.drawPodium(renderer, race.state.settlement!.order, w, h);
  }
  frame(loop);
  return {
    resize,
    invite(code: string) {
      if (lobby && !race) net.invite(code);
    },
    pause(value: boolean) {
      if (value) thaw();
      d.paused = value;
      audio.pauseMusic(value);
      if (value) audio.stop();
      last = 0;
    },
    tap(x: number, y: number) {
      audio.interact();
      for (const [poly, fn] of zones)
        if (inside(poly, x, y)) {
          zones = [];
          actions = [];
          previous = "";
          fn();
          return;
        }
      for (const [a, b, c, e, fn] of actions)
        if (x >= a && x <= a + c && y >= b && y <= b + e) {
          actions = [];
          zones = [];
          previous = "";
          fn();
          break;
        }
    },
  };
}
