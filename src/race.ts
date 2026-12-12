import { CardLayer, cardDuration } from "./card-layer";
import { drawCornerButton, drawHintRibbon, drawTitleBanner } from "./prompts";
import { drawScoreSlip } from "./score-slip";
import { drawCoinTray } from "./coin-tray";
import { drawActionCards } from "./action-cards";
import { Entrance, entranceDuration } from "./entrance";
import type { Cue } from "./audio";
import { footContact } from "./walk";
import { springLift, trapPhase } from "./traps";
import { camelInks as inks, camelNames as names } from "./theme";
import { table, Hit } from "./table";
import { drawTicketThumb } from "./cards";
import {
  Game,
  Action,
  createGame,
  play,
  Camel,
} from "./rules/index";
import { smooth } from "./demo";
import { avatar, publicEntry, type Profile, type HistoryEntry } from "./players";
export { names };
export const order: Camel[] = [
  "blue",
  "red",
  "green",
  "yellow",
  "purple",
  "black",
  "white",
];
export class Race {
  remote?: { seat: number; submit: (a: Action) => void };
  profiles: Partial<Profile>[] = [];
  history: HistoryEntry[] = [];
  historyReturn = "players";
  deadline?: number;
  displayName(i: number) { return this.profiles[i]?.nickname || "玩家 " + (i+1); }
  get secondsLeft() { return this.deadline === undefined ? undefined : Math.max(0, Math.ceil((this.deadline-Date.now())/1000)); }
  state: Game;
  before: Game;
  time = 2;
  menu = "main";
  space = 0;
  page = 0;
  entrance?: Entrance;
  startEntrance() { this.entrance = new Entrance(this.state.track); }
  rematch() {
    if (!this.state.finished || this.moving) return;
    Object.assign(this, new Race(this.state.players.length));
    this.startEntrance();
  }
  placing?: Game["tiles"][number];
  sealing?: "winner" | "loser";
  pickup?: import("./rules/index").Color;
  message = "选择本回合行动";
  constructor(n: number) {
    this.state = this.before = createGame(n);
  }
  celebrate = -1;
  get duration() {
    const m = this.state.lastMove;
    const dist = m ? Math.abs(m.landing - m.from) : 0;
    const base = m ? 0.72 + 0.74 * (dist + Number(!!m.tile)) : 1.65;
    return base + (this.state.finished && m ? 2.5 : 0);
  }
  get walkDuration() {
    const m = this.state.lastMove;
    const dist = m ? Math.abs(m.landing - m.from) : 0;
    return m ? 0.72 + 0.74 * (dist + Number(!!m.tile)) : 1.65;
  }
  get progress() {
    const u = Math.max(
      0,
      Math.min(1, (this.time - 0.22) / (this.walkDuration - 0.47)),
    );
    // Short acceleration and braking ramps leave time for each planted step.
    return (
      (u < 0.15
        ? (u * u) / 0.3
        : u > 0.85
          ? 0.85 - (1 - u) ** 2 / 0.3
          : u - 0.075) / 0.85
    );
  }
  get moving() {
    if (this.entrance) return true;
    return this.pickup || this.sealing || this.placing
      ? this.time < cardDuration
      : this.time < this.duration;
  }
  get hudAnimating() {
    if (!this.moving || this.entrance) return false;
    return Boolean(
      (this.time < 0 && this.state.lastMove) || this.pickup || this.sealing,
    );
  }
  act(action: Action) {
    if (this.moving || this.menu === "score") return;
    if (this.remote) {
      if (this.remote.seat === this.state.turn) this.remote.submit(action);
      return;
    }
    this.receive(action, play(this.state, this.state.turn, action));
  }
  receive(action: Action, next: Game) {
    this.entrance = undefined;
    this.placing = undefined;
    this.pickup = this.sealing = undefined;
    this.time = 10;
    const s = this.state;
    this.history.push(publicEntry(s,next,action));
    this.before = s;
    this.state = next;
    const m = this.state.lastMove;
    this.menu = "main";
    this.message =
      this.displayName(s.turn) +
      " · " +
      (m
        ? names[m.unit[0]] +
          "骆驼 " +
          m.steps +
          " 步" +
          (m.tile ? " · 观众牌 " + (m.tile.step === 1 ? "+1" : "−1") : "")
        : action.type === "ticket"
          ? "领取" + names[action.color] + "色票"
          : action.type === "tile"
            ? "放置观众牌"
            : "已密封最终预测");
    if (action.type === "winner" || action.type === "loser") {
      this.sealing = action.type;
      this.time = 0;
    }
    if (action.type === "tile") {
      this.placing = next.tiles.find(tile => tile.owner === s.turn);
      this.time = 0;
    }
    if (m) this.time = -1.6;
    if (action.type === "ticket") {
      this.pickup = action.color;
      this.time = 0;
    }
  }
  private footContact() {
    const move = this.state.lastMove!;
    const position = this.pose(move.unit[0])[0];
    const reversing = move.tile?.step === -1 && this.progress * (move.steps + 1) > move.steps;
    const origin = reversing ? move.landing : move.from;
    return footContact(origin - 1, position);
  }
  tick(dt: number, sound?: (cue: Cue) => void) {
    if (this.entrance) {
      const before = this.entrance.time;
      this.entrance.time += dt;
      const now = this.entrance.time;
      // After a stalled frame, only play a call still close to its visual cue.
      const crossed = (cue: number) => before < cue && now >= cue && now - cue < 0.24;
      if (crossed(0.40)) sound?.("camel-call");
      if (crossed(2.48)) sound?.("camel-reply");
      if (this.entrance.time >= entranceDuration) this.entrance = undefined;
      return;
    }
    if (this.moving) {
      const prior = this.time;
      const walking = !!(sound && this.state.lastMove && prior >= 0 && this.before !== this.state);
      const contact = walking ? this.footContact() : 0;
      this.time += dt;
      if (sound) {
        const crossed = (time: number) => prior <= time && this.time > time;
        if ((this.pickup || this.sealing) && crossed(0)) sound("card");
        if (this.state.lastMove && prior < 0) {
          if (crossed(-0.45)) sound("die");
          else if (crossed(-1.6) || crossed(-1.28)) sound("shake");
        } else if (walking) {
          const next = this.footContact();
          if (next !== contact) sound(next % 2 ? "step-a" : "step-b");
        }
      }
      if ((this.pickup || this.sealing || this.placing) && this.time >= cardDuration) {
        this.placing = undefined;
        this.sealing = undefined;
        this.pickup = undefined;
        this.time = 2;
      }
      if (this.state.finished && this.time >= this.walkDuration && this.celebrate < 0) {
        this.celebrate = Math.max(0, this.time - this.walkDuration);
      } else if (this.state.finished && this.celebrate >= 0) {
        this.celebrate += dt;
      }
      if (!this.moving && this.state.settlement) this.menu = "score";
    } else if (this.state.finished && this.celebrate >= 0) {
      this.celebrate += dt;
    }
  }
  pose(c: Camel) {
    const find = (s: Game) => {
      const [key, row] = Object.entries(s.track).find(([, v]) =>
        v.includes(c),
      )!;
      const i = row.indexOf(c);
      return [+key - 1, i, Number(i > 0), Number(i < row.length - 1)];
    };
    const end = find(this.state),
      m = this.state.lastMove;
    if (!this.moving || !m) return [...end, 0];
    const start = find(this.before),
      t = this.progress;
    const tier = m.unit.indexOf(c);
    const depart = smooth(t / 0.35),
      arrive = smooth((t - 0.65) / 0.35);
    const result = start.map(
      (v, i) => v + (end[i] - v) * (m.to === start[0] + 1 ? arrive : depart),
    );
    if (tier < 0) return [...result, 0];
    result[1] =
      tier + (start[1] - tier) * (1 - depart) + (end[1] - tier) * arrive;
    result[2] = tier > 0 ? 1 : start[2] * (1 - depart) + end[2] * arrive;
    const distance = Math.abs(m.from - m.landing),
      total = distance + Number(!!m.tile);
    const travelled = t * total;
    result[0] =
      m.from -
      1 +
      Math.sign(m.landing - m.from) * Math.min(distance, travelled) +
      (m.to - m.landing) * smooth((travelled - distance - 0.14) / 0.86);
    return [
      ...result,
      (m.tile?.step === 1 ? springLift(trapPhase(t, m.steps)) : 0) +
      0.13 *
        ((start[1] > tier ? Math.sin(Math.PI * depart) : 0) +
          (end[1] > tier ? Math.sin(Math.PI * arrive) : 0)),
    ];
  }
}
export type Button = (
  text: string,
  x: number,
  y: number,
  width: number,
  fn: () => void,
  main?: boolean,
) => void;
export type Label = (
  text: string,
  x: number,
  y: number,
  size: number,
  color: string,
  center?: boolean,
) => void;
export function raceUI(
  r: Race,
  g: CanvasRenderingContext2D,
  W: number,
  H: number,
  L: number,
  R: number,
  pill: Button,
  label: Label,
  exit: () => void,
  project: (i: number, side?: number) => number[],
  hit: Hit,
  fibre?: CanvasImageSource,
  layer?: CardLayer,
  TR = R,
) {
  if (r.entrance) {
    label("骆驼入场", L + 12, 36, 23, "#492b1e");
    pill("跳过入场", TR - 118, 19, 118, () => { r.entrance = undefined; });
    return;
  }
  if (table(r, g, W, H, label, pill, hit, project, fibre, layer)) return;
  const s = r.state,
    mid = W / 2,
    ink = "#492b1e",
    cream = "#fff0ce";
  const go = (menu: string) => () => {
    r.menu = menu;
  };
  const rect = (x: number, y: number, w: number, h: number, color: string) => {
    g.fillStyle = color;
    g.fillRect(x, y, w, h);
  };
  const panel = (title: string) => {
    rect(0, 0, W, H, "#27160f88");
    rect(mid - 304, H / 2 - 173, 608, 346, cream);
    label(title, mid, H / 2 - 136, 23, ink, true);
    if (r.menu !== "score")
      pill("返回", mid - 50, H / 2 + 110, 100, go(r.menu === "history" ? r.historyReturn : "main"));
  };
  const y = H / 2;
  if (r.menu === "score") {
    const a = s.settlement!;
    rect(0, 0, W, H, "#23160999");
    rect(mid - 356, y - 221, 712, 442, cream);
    g.strokeStyle = "#c69b64";
    g.lineWidth = 1.3;
    g.strokeRect(mid - 349, y - 214, 698, 428);
    const center = (t: string, x: number, b: number, size = 15, c = ink) =>
      label(t, mid + x, y + b, size, c, true);
    center(
      s.finished
        ? "终局 · " + s.winners.map((i) => r.displayName(i)).join("、") + " 获胜"
        : "第 " + a.leg + " 赛段结算",
      0,
      -189,
      23,
    );
    a.order.forEach((c, j) => {
      const x = (j - 2) * 119;
      rect(mid + x - 44, y - 121, 88, 20, j === 0 ? "#a64927" : "#e8c994");
      center(
        j + 1 + "   " + names[c] + "骆驼",
        x,
        -111,
        13,
        j === 0 ? cream : ink,
      );
    });
    const cols = [
      -301,
      -226,
      s.finished ? -151 : -116,
      ...(s.finished ? [-83] : []),
      -10,
      180,
    ];
    rect(mid - 332, y - 91, 664, 26, "#603e2a");
    [
      "名次",
      "玩家",
      "赛段",
      ...(s.finished ? ["终局"] : []),
      "总金币",
      "本赛段预测牌",
    ].forEach((v, i) => center(v, cols[i], -78, 14, cream));
    const rows = s.players
      .map((p, i) => ({ ...p, i }))
      .sort((a, b) => b.coins - a.coins);
    const spacing = Math.min(42, 224 / rows.length);
    let place = 1;
    rows.forEach(({ coins, i }, j) => {
      if (j && coins !== rows[j - 1].coins) place = j + 1;
      const b = -64 + (j + 0.5) * spacing;
      if (j % 2 === 0)
        rect(mid - 332, y + b - spacing / 2, 664, spacing, "#eed6ab");
      const delta = (v: number) => (v > 0 ? "+" + v : String(v));
      [
        String(place),
        r.displayName(i),
        delta(a.legDelta[i]),
        ...(s.finished ? [delta(a.finalDelta[i])] : []),
        String(coins),
      ].forEach((v, k) =>
        center(
          v,
          cols[k],
          b,
          16,
          v.startsWith("+") ? "#25614a" : v.startsWith("-") ? "#a83c2b" : ink,
        ),
      );
      const cards = a.tickets[i];
      if (!cards.length) center("—", 180, b, 15, "#a28a66");
      cards.forEach(({ color, value }, k) => {
        const h = Math.min(38, spacing - 2),
          cardW = (h * 104) / 153,
          stepX = Math.min(cardW + 6, 260 / Math.max(1, cards.length)),
          x = 180 + (k - (cards.length - 1) / 2) * stepX;
        drawTicketThumb(
          g,
          color,
          value,
          mid + x,
          y + b,
          h,
          (((k + i) % 3) - 1) * 0.055,
          label,
        );
      });
    });
    pill("记录",mid+251,y-215,74,()=>{r.page=0;r.historyReturn="score";r.menu="history";});
    if (s.finished) {
      pill("返回大厅", mid - 256, y + 164, 126, exit);
      if (!r.remote)
        pill("再来一局", mid - 78, y + 164, 156, () => r.rematch(), true);
      pill("预测揭牌", mid + 130, y + 164, 126, () => {
        r.page = 0;
        r.menu = "reveal";
      });
    } else
      pill(
        "下一赛段",
        mid - 78,
        y + 164,
        156,
        () => {
          r.menu = "main";
          r.message = r.displayName(s.turn) + " · 新赛段开始";
        },
        true,
      );
    return;
  }
  if (r.menu === "reveal" && s.finished) {
    const a = s.settlement!,
      all = a.reveals,
      pages = Math.max(1, Math.ceil(all.length / 7));
    rect(0, 0, W, H, "#231609aa");
    rect(mid - 310, y - 194, 620, 388, cream);
    const t = (v: string, x: number, b: number, size = 16, col = ink) =>
      label(v, mid + x, y + b, size, col, true);
    t("最终预测揭牌", 0, -162, 24);
    t(
      "冠军  " +
        names[a.order[0]] +
        "骆驼      ·      垫底  " +
        names[a.order[4]] +
        "骆驼",
      0,
      -126,
    );
    if (!all.length) t("本局无人提交最终预测", 0, 0);
    all.slice(r.page * 7, r.page * 7 + 7).forEach((v, i) => {
      const b = -86 + i * 31;
      rect(mid - 276, y + b - 14, 552, 28, i % 2 ? "#fff0ce" : "#efd6a9");
      t(v.type === "winner" ? "冠军" : "垫底", -226, b);
      t(r.displayName(v.owner), -120, b);
      rect(mid - 52, y + b - 12, 85, 24, inks[v.color]);
      t(names[v.color] + "骆驼", -10, b, 14, cream);
      t(v.correct ? "猜中" : "未中", 94, b);
      t(
        (v.delta > 0 ? "+" : "") + v.delta + " 金币",
        207,
        b,
        16,
        v.correct ? "#26644a" : "#a63724",
      );
    });
    if (r.page > 0) pill("上一页", mid - 270, y + 131, 100, () => r.page--);
    if (r.page + 1 < pages)
      pill("下一页", mid + 170, y + 131, 100, () => r.page++);
    pill("返回排名", mid - 72, y + 131, 144, go("score"), true);
    return;
  }
  if (r.menu === "handoff") {
    rect(0, 0, W, H, "#27160fd4");
    const pw = 548,
      ph = 276,
      px = mid - pw / 2,
      py = y - ph / 2;
    g.save();
    g.shadowColor = "#160a04aa";
    g.shadowBlur = 16;
    g.shadowOffsetY = 6;
    rect(px, py, pw, ph, "#f7e7bf");
    g.restore();
    if (fibre) {
      g.save();
      g.globalAlpha = 0.14;
      g.drawImage(fibre, px, py, pw, ph);
      g.restore();
    }
    g.strokeStyle = "#b88a55";
    g.lineWidth = 2;
    g.strokeRect(px + 6, py + 6, pw - 12, ph - 12);
    g.save();
    g.strokeStyle = "#a7794766";
    g.lineWidth = 1;
    g.setLineDash([4, 4]);
    g.strokeRect(px + 12, py + 12, pw - 24, ph - 24);
    g.restore();
    drawTitleBanner(g, mid, py + 18, "请交接屏幕", {
      emblem: "seal",
      accent: "#59507b",
      badge: r.displayName(s.turn),
      badgeColor: "#9c4123",
      fibre,
    });
    // 顶部密信火漆小插画
    g.save();
    g.translate(mid, y - 48);
    g.fillStyle = "#59507b";
    g.fillRect(-34, -20, 68, 42);
    g.fillStyle = "#7a6d9d";
    g.beginPath();
    g.moveTo(-34, -20);
    g.lineTo(0, 4);
    g.lineTo(34, -20);
    g.closePath();
    g.fill();
    g.strokeStyle = "#f7e2b5aa";
    g.lineWidth = 1.2;
    g.stroke();
    g.beginPath();
    g.arc(0, 3, 11, 0, Math.PI * 2);
    g.fillStyle = "#b83f26";
    g.fill();
    g.strokeStyle = "#efb54d";
    g.lineWidth = 1.2;
    g.stroke();
    label("♛", 0, 3.5, 11, "#ffe39a", true);
    g.restore();
    drawHintRibbon(g, mid, y + 6, "请其他玩家移开视线 · 提交后自动火漆加密", {
      icon: "seal",
      size: 14,
      minWidth: 372,
    });
    pill("返回", mid - 144, y + 58, 104, go("main"));
    pill("查看我的牌", mid - 24, y + 58, 168, go("winner"), true);
    return;
  }
  if (r.menu === "quit") {
    panel("结束本局？");
    label("返回大厅后不会保留本局进度。", mid, y - 40, 17, ink, true);
    pill("结束并返回大厅", mid - 95, y + 10, 190, exit, true);
    return;
  }
  if (r.menu === "history") {
    panel("操作记录");
    const pages = Math.max(1, Math.ceil(r.history.length / 6));
    const start = r.history.length - 1 - r.page * 6;
    for (let k = 0; k < 6 && start-k >= 0; k++) {
      const e = r.history[start-k];
      label("第 " + e.leg + " 赛段 · " + r.displayName(e.seat) + "　" + e.text, mid-281, y-88+k*30, 15, ink);
    }
    if (!r.history.length) label("等待首个行动", mid, y, 17, ink, true);
    if (r.page>0) pill("较新",mid-238,y+110,94,()=>r.page--);
    if (r.page+1<pages) pill("更早",mid+145,y+110,94,()=>r.page++);
    return;
  }
  if (r.menu === "players") {
    panel("玩家资产 · 本赛段");
    pill("操作记录", mid - 285, y + 110, 112, () => { r.page=0; r.historyReturn="players"; r.menu="history"; });
    pill("退出本局", mid + 175, y + 110, 112, go("quit"));
    s.players.forEach((p, i) => {
      avatar(g,mid-256,y-94+i*25,r.profiles[i]?.avatar ?? i,10);
      label(
        r.displayName(i) +
          "     " +
          p.coins +
          " 金币     掷骰 " +
          p.rolls +
          "    " +
          p.tickets.map((t) => names[t.color] + t.value).join(" "),
        mid,
        y - 94 + i * 25,
        15,
        ink,
        true,
      );
    });
    return;
  }
  drawScoreSlip(g, L, r, fibre);
  drawCoinTray(
    g,
    L,
    H,
    r,
    r.moving ? undefined : hit,
    r.moving ? undefined : go("players"),
    fibre,
  );
  // A light ink halo keeps the status legible directly over the dunes.
  g.save();
  g.shadowColor = "#fff1d3"; g.shadowBlur = 4;
  label(r.message, L + 4, H - 78, 14, ink);
  g.restore();
  if (r.moving) return;
  hit(
    drawCornerButton(g, TR - 84, 17, 84, 38, "玩家", "players", {
      angle: 0.018,
      fibre,
    }),
    go("players"),
  );
  if (r.remote && r.remote.seat !== s.turn) {
    label(
      "等待" + r.displayName(s.turn) + "行动",
      R - 230,
      H - 40,
      16,
      ink,
    );
    return;
  }
  const width = Math.min(119, (R - L - 225) / 4);
  drawActionCards(g, R, H, width, label, hit, [
    () => r.act({ type: "roll" }),
    go("ticket"),
    go("tile"),
    go(r.remote ? "winner" : "handoff"),
  ], fibre);
}
