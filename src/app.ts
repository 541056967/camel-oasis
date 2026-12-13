import { companion } from "./ai";
import { companionPanel } from "./ai/panel";
import { Guide } from "./guide";
import { tapFeedback } from "./tap-feedback";
import {drawLobby, type LobbyPage} from "./lobby";
import { CardLayer, showingCards } from "./card-layer";
import { drawCornerButton, drawPaperButton } from "./prompts";
import type { Profile, ProfileStore } from "./players";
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
  tutorial?: RecoveryStore,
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
  const feedback = tapFeedback(surface, hud);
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
  let guide: Guide | undefined;
  let learned = false;
  try { learned = tutorial?.read() === "1"; } catch {}
  let configuring=false,level=1,fast=false;
  const bots=new Set<number>();
  function profiles(){
    let id=0;
    return Array.from({length:seats},(_,i)=>bots.has(i)?companion(id++):{avatar:i});
  }
  let confirmingExit=false;
  let page:LobbyPage="home";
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
    right = 0,
    topRight = 0,
    bottomInset = 0;
  let zones: Array<[number[][], () => void]> = [];
  let actions: Array<[number, number, number, number, () => void]> = [];
  const net = online(
    connect,
    (next) => {
      page="home";
      guide = undefined;
      race = next;
      lobby = !next;
      previous = "";
      actions = [];
      zones = [];
      cards.reset();
      board.clearEffects();
    },
    share,
    editName,
    profileStore,
    recovery,
  );
  function resize(
    width: number,
    height: number,
    dpr: number,
    l = 0,
    r = 0,
    tr = r,
    b = 0,
  ) {
    feedback.clear();
    cards.reset();
    board.clearEffects();
    w = width;
    h = height;
    ratio = dpr;
    left = l;
    right = r;
    topRight = Math.max(r, tr);
    bottomInset = Math.max(0, b);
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
    const wallet = race ? coinDisplaySeat(race) : undefined;
    const key = [
      guide?.page, guide?.choice, learned, confirmingExit, net.reconnecting,net.pendingExit,net.status,
      page,configuring,level,fast,...bots,
      seats,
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
      R = W - 24 - right / scale,
      TR = W - 24 - topRight / scale,
      B = Math.min(28, bottomInset / scale);
    g.setTransform(ui.width / W, 0, 0, ui.height / H, 0, 0);
    g.clearRect(0, 0, W, H);
    function label(
      text: string,
      x: number,
      y: number,
      size: number,
      color: string,
      center = false,
      maxWidth?: number,
    ) {
      g.font = "bold " + size + "px sans-serif";
      g.textAlign = center ? "center" : "left";
      g.textBaseline = "middle";
      g.fillStyle = color;
      if (maxWidth) g.fillText(text, x, y, maxWidth);
      else g.fillText(text, x, y);
    }
    function pill(
      text: string,
      x: number,
      y: number,
      width: number,
      fn: () => void,
      main = false,
    ) {
      drawPaperButton(g, text, x, y, width, main, fibre);
      // Extend the touch area vertically without moving adjacent controls.
      actions.push([x * scale, (y - 5) * scale, width * scale, 52 * scale, fn]);
    }
    const fibre = stock?.map.image as CanvasImageSource | undefined;
    const hitPoly = (points: number[][], fn: () => void) =>
      zones.push([points.map(([px, py]) => [px * scale, py * scale]), fn]);
    if(confirmingExit && !net.savedRoom)confirmingExit=false;
    if(confirmingExit || net.reconnecting){
      const cx=(L+R)/2,cy=H/2;
      g.fillStyle="#25150fc4";g.fillRect(0,0,W,H);
      g.fillStyle="#815631";g.fillRect(cx-222,cy-94,448,201);
      g.fillStyle="#fff0cc";g.fillRect(cx-224,cy-99,448,201);
      if(fibre){g.globalAlpha=.15;g.drawImage(fibre,cx-224,cy-99,448,201);g.globalAlpha=1;}
      g.strokeStyle="#bd8b55";g.strokeRect(cx-217,cy-92,434,187);
      label(confirmingExit?"退出对局？":"正在重连房间 "+(net.savedRoom??""),cx,cy-56,20,"#813920",true);
      label(confirmingExit?"退出后无法重连，已开局的座位由 AI 接管。":"暂时断线，你的座位仍然保留。",cx,cy-9,16,"#4d311e",true);
      if(confirmingExit){
        pill("取消",cx-148,cy+32,132,()=>{confirmingExit=false;});
        pill("确认退出",cx+16,cy+32,132,()=>{confirmingExit=false;net.abandon();d.reset();},true);
      }else pill("退出对局",cx-70,cy+32,140,()=>{confirmingExit=true;});
      map.needsUpdate=true;return;
    }
    if (guide && race && (race.menu !== "main" || race.moving)) guide = undefined;
    if (guide) {
      guide.draw(g,W,H,(L+R)/2,label,pill,(done)=>{
        guide = undefined;
        if (done) {
          learned = true;
          try { tutorial?.write("1"); } catch {}
        }
      },hitPoly,fibre,race?.remote ? "联机计时继续中  " + (race.secondsLeft ?? "…") + " 秒" : undefined);
      map.needsUpdate = true;
      return;
    }
    if (lobby && !net.active && page === "home") {
      if(net.savedRoom)pill("退出对局",L,74,118,()=>{confirmingExit=true;});
      if(net.pendingExit)label("正在同步退出请求",L,net.savedRoom?209:86,14,"#803820");
      pill(learned ? "规则手册" : "新手教学", L, net.savedRoom ? 130 : 17, 115, () => {guide = new Guide();}, !learned);
    } else if (race && !race.entrance && !race.moving && race.menu === "main") {
      const exitX=TR-404;
      const fits=exitX>=L+294;
      hitPoly(drawCornerButton(g,fits?exitX:TR-110,fits?17:68,110,38,"退出对局","close",{fibre,angle:-.01}),()=>{
        if(race?.remote)confirmingExit=true;
        else if(race)race.menu="quit";
      });
      hitPoly(drawCornerButton(g, TR - 284, 17, 84, 38, "规则", "book", { angle: 0.015, fibre }), () => { guide = new Guide(); });
    }
    if(lobby && configuring && !net.active){
      g.fillStyle="#2d190da6";g.fillRect(0,0,W,H);
      companionPanel(g,(L+R)/2,H/2,profiles(),{level,fast},label,pill,m=>{
        if(m.cmd==="add")for(let i=1;i<seats;i++)bots.add(i);
        if(m.cmd==="target")bots.clear();
        if(m.cmd==="level")level=m.value;
        if(m.cmd==="fast")fast=m.value;
      },()=>{configuring=false;},fibre,i=>{if(bots.has(i))bots.delete(i);else bots.add(i);});
      map.needsUpdate=true;return;
    }
    if (lobby || !race || (race.menu === "main" && !race.moving)) {
      const musicW = 96;
      const musicX = race ? TR - 190 : TR - musicW;
      hitPoly(
        drawCornerButton(
          g,
          musicX,
          17,
          musicW,
          38,
          audio.musicEnabled ? "音乐 开" : "音乐 关",
          audio.musicEnabled ? "music-on" : "music-off",
          {
            angle: -0.022,
            muted: !audio.musicEnabled,
            fibre,
          },
        ),
        audio.toggleMusic,
      );
    }
    if (lobby && net.active) {
      net.draw(g, (L + R) / 2, H / 2, label, hitPoly, fibre);
      map.needsUpdate = true;
      return;
    }
    if (lobby) {
      drawLobby(g,L,R,H,label,pill,hitPoly,fibre,page,
        next=>{page=next;},seats,n=>{
          const solo=bots.size===seats-1;
          seats=n;
          for(const i of bots)if(i>=n)bots.delete(i);
          if(solo)for(let i=1;i<n;i++)bots.add(i);
        },
        ()=>{
          page="home";
          lobby=false;
          race=new Race(seats);
          race.profiles=profiles();race.level=level;race.fast=fast;
          race.startEntrance();
        },net.show,net.savedRoom,net.restore,B,bots.size,()=>{configuring=true;});
      map.needsUpdate=true;
      return;
    }
    // 测试用调试按钮（自动跟拍 / 高清 / 性能）暂行隐藏，保留内部状态变量以便后续调试开启
    if (race) {
      if (race.bot===undefined && !race.moving && race.menu === "main" && (!race.remote || race.remote.seat === race.state.turn)) {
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
          cards.reset();
          board.clearEffects();
        },
        (i, side) => board.project(i, W, H, side),
        (points, fn) =>
          zones.push([points.map(([x, y]) => [x * scale, y * scale]), fn]),
        stock?.map.image as CanvasImageSource,
        cards,
        TR,
        B,
      );
      if (net.status) label(net.status, W / 2, 85, 18, "#962e21", true);
      map.needsUpdate = true;
      return;
    }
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
    if(!guide)race?.tickAI(dt);
    if (race?.moving) {
      race.tick(dt, audio.play);
    }
    follow = T.MathUtils.damp(follow, lock ? 0 : 1, 6, dt);
    const freeze = showingCards(race);
    if (!freeze && snapshot) thaw();
    if (!snapshot) {
      const zoom = board.update(d, w / h, follow, race, dt, low);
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
    feedback.update(now, w, h);
    renderer.render(hud, eye);
    if (!confirmingExit && !net.reconnecting && race?.menu === "score")
      board.drawPodium(renderer, race.state.settlement!.order, w, h);
  }
  frame(loop);
  return {
    resize,
    redraw() {
      previous = "";
    },
    syncProfile(profile: Profile) {
      net.syncProfile(profile);
      previous = "";
    },
    invite(code: string) {
      if (lobby && !race) { guide = undefined; configuring=false; previous = ""; net.invite(code); }
    },
    pause(value: boolean) {
      if (value) {
        thaw();
        cards.reset();
        board.clearEffects();
      }
      d.paused = value;
      audio.pauseMusic(value);
      if (value) { feedback.clear(); audio.stop(); }
      last = 0;
    },
    tap(x: number, y: number) {
      if (d.paused || !w || !h) return;
      audio.interact();
      const zone = zones.find(([poly]) => inside(poly, x, y));
      const fn = zone?.[1] ?? actions.find(([a, b, width, height]) =>
        x >= a && x <= a + width && y >= b && y <= b + height
      )?.[4];
      if (!fn) return;
      actions = [];
      zones = [];
      previous = "";
      feedback.show(x, y, w, h);
      audio.play("tap");
      fn();
    },
  };
}
