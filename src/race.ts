import { drawTrapLabels } from "./trap-labels";
import { drawLedger } from "./ledger";
import { CardLayer, cardDuration, remoteCardDuration } from "./card-layer";
import {
  drawCornerButton,
  drawHintRibbon,
  drawTitleBanner,
  drawWaitTurnSlip,
} from "./prompts";
import { drawScoreSlip } from "./score-slip";
import { drawCoinTray } from "./coin-tray";
import { drawActionCards } from "./action-cards";
import { Entrance, entranceDuration } from "./entrance";
import type { Cue } from "./audio";
import { footContact } from "./walk";
import { springLift, trapPhase } from "./traps";
import { camelInks as inks, camelNames as names, camelOrder as order } from "./theme";
import { table, Hit } from "./table";
import { drawCamelThumb, drawTicketThumb } from "./cards";
import {
  Game,
  Action,
  createGame,
  play,
  Camel,
} from "./rules/index";
import { smooth } from "./demo";
import { avatar, publicEntry, type Profile, type HistoryEntry } from "./players";
export { names, order };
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
  get cardActionDuration() {
    const otherOnline =
      !!this.remote &&
      (this.pickup || this.sealing) &&
      this.before.turn !== this.remote.seat;
    return otherOnline ? remoteCardDuration : cardDuration;
  }
  get moving() {
    if (this.entrance) return true;
    return this.pickup || this.sealing || this.placing
      ? this.time < this.cardActionDuration
      : this.time < this.duration;
  }
  get hudAnimating() {
    if (!this.moving || this.entrance) return false;
    return Boolean(
      (this.state.lastMove && (this.time < 0 || this.before.tiles.length > 0)) || this.pickup || this.sealing,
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
      // 单帧过长（如切后台恢复后首帧抖动）时限制音画补播，避免连串重复音效
      this.time += dt;
      if (sound && dt < 0.35) {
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
      if (
        (this.pickup || this.sealing || this.placing) &&
        this.time >= this.cardActionDuration
      ) {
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
    // 离开堆叠时，原下层鞍背稍微滞后于上层抬起再回弹；沙坑让位时原有驼群在目标到达前抬起让出底层
    const stayingAtStart = tier < 0 && start[0] === m.from - 1;
    const makingRoomAtPit =
      tier < 0 && m.tile?.step === -1 && end[0] === m.to - 1 && end[1] > start[1];
    const stayRate = stayingAtStart
      ? smooth((t - 0.08) / 0.32)
      : m.to === start[0] + 1
        ? arrive
        : depart;
    const result = start.map((v, i) => v + (end[i] - v) * stayRate);
    if (tier < 0) {
      const roomLift = makingRoomAtPit ? 0.14 * Math.sin(Math.PI * arrive) : 0;
      return [...result, roomLift];
    }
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
    const trapLift = m.tile?.step === 1 ? springLift(trapPhase(t, m.steps)) : 0;
    const pitSink =
      m.tile?.step === -1
        ? -0.05 * Math.sin(Math.PI * smooth(trapPhase(t, m.steps) / 0.28))
        : 0;
    const stackLift =
      0.13 *
      ((start[1] > tier ? Math.sin(Math.PI * depart) : 0) +
        (end[1] > tier ? Math.sin(Math.PI * arrive) : 0));
    return [...result, trapLift + pitSink + stackLift];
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
function measureNameOffset(g: CanvasRenderingContext2D, name: string) {
  const full = "请将屏幕交给 " + name;
  g.font = "bold 22px sans-serif";
  const measured = g.measureText?.(full)?.width;
  const w =
    typeof measured === "number" && Number.isFinite(measured) && measured > 0
      ? measured
      : full.length * 20;
  return w / 2 + 4;
}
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
  bottomInset = 0,
) {
  if (r.entrance) {
    label("骆驼入场", L + 12, 36, 23, "#492b1e");
    pill("跳过入场", TR - 118, 19, 118, () => {
      r.entrance = undefined;
    });
    return;
  }
  if (table(r, g, W, H, label, pill, hit, project, fibre, layer, bottomInset)) return;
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
      pill("返回", mid - 50, H / 2 + 110, 100, go("main"));
  };
  const y = H / 2;
  if (r.menu === "score" || (r.menu === "reveal" && s.finished)) {
    const a = s.settlement!,
      reveal = r.menu === "reveal",
      dark = "#40271c",
      paper = "#fff1cf",
      rust = "#a13d26",
      pine = "#195c4c",
      gold = "#d79940",
      edge = reveal ? 318 : 370,
      half = edge + 17,
      top = reveal ? -208 : -220,
      rowTop = reveal ? -85 : -62,
      lines = reveal ? 7 : s.players.length,
      spacing = reveal ? 32 : Math.min(60, (214 + Math.min(36, H - 460) - Math.min(18, bottomInset)) / lines),
      footer = rowTop + spacing * lines + 10,
      bottom = footer + 57;
    const text = (v: string, x: number, b: number, size = 17, color = dark) =>
      label(v, x, b, size, color, true);
    function poly(points: number[][], fill: string) {
      g.beginPath();
      points.forEach(([x,b], i) => i ? g.lineTo(x,b) : g.moveTo(x,b));
      g.closePath();
      g.fillStyle = fill;
      g.fill();
    }
    function tag(x: number, b: number, w: number, h: number, fill: string) {
      const l = x - w / 2, t = b - h / 2;
      poly([[l,t], [l+w-6,t], [l+w,t+6], [l+w,t+h], [l,t+h]], fill);
      poly([[l+w-6,t], [l+w,t+6], [l+w-6,t+6]], "#fff1cf77");
    }
    function player(i: number, x: number, b: number, maxWidth = 112) {
      avatar(
        g,
        x,
        b,
        r.profiles[i]?.avatar ?? i,
        10,
        r.profiles[i]?.avatarUrl,
      );
      const name = r.displayName(i);
      g.font = "bold 17px sans-serif";
      g.textAlign = "left";
      g.textBaseline = "middle";
      g.fillStyle = dark;
      g.fillText(name, x + 17, b, maxWidth);
    }
    function delta(value: number, x: number, b: number) {
      text(value > 0 ? "+" + value : String(value), x, b, 18,
        value > 0 ? pine : value < 0 ? rust : "#735840");
    }
    function heading(columns: [string, number][]) {
      rect(-edge, rowTop-28, edge*2, 28, dark);
      columns.forEach(([name,x]) => text(name, x, rowTop-14, 15, paper));
    }
    function stripe(j: number, first = false) {
      const t = rowTop + spacing*j;
      if (first || !(j % 2))
        rect(-edge, t, edge*2, spacing, first ? "#e7a73e55" : "#c9924a24");
      if (first) rect(-edge, t, 4, spacing, rust);
      rect(-edge, t+spacing-1, edge*2, 1, "#ab733a42");
      return t + spacing/2;
    }
    g.save();
    rect(0, 0, W, H, "#241309ac");
    g.translate(mid, y);
    const outline = [
      [-half+12,top], [half-23,top], [half,top+23], [half,bottom-10],
      [half-10,bottom], [-half+9,bottom], [-half,bottom-9], [-half,top+12],
    ];
    g.save();
    g.shadowColor = "#190c09aa";
    g.shadowBlur = 15;
    g.shadowOffsetY = 6;
    poly(outline.map(([x,b]) => [x+2,b+3]), "#aa7241");
    g.restore();
    poly(outline, paper);
    if (fibre) {
      g.save();
      g.clip();
      g.globalAlpha = 0.15;
      g.drawImage(fibre, -half, top, half*2, bottom-top);
      g.restore();
    }
    g.strokeStyle = "#b47c4077";
    g.lineWidth = 1;
    g.strokeRect(-half+8, top+8, 2*half-16, bottom-top-16);
    poly([[half-23,top], [half,top+23], [half-27,top+27]], "#bc8448");
    poly([[half-23,top], [half,top+23], [half-23,top+22]], "#efc982");

    const title = reveal ? "最终预测揭牌"
      : !s.finished ? "第 " + a.leg + " 赛段结算"
      : s.winners.length === 1 ? "终局 · " + r.displayName(s.winners[0]) + " 获胜"
      : "终局 · " + s.winners.length + " 人并列获胜";
    const ribbon = reveal ? 122 : s.finished ? 178 : 132;
    for (const side of [-1, 1]) {
      g.save();
      g.scale(side, 1);
      g.translate(ribbon, top + 16);
      poly([[-18,0], [29,0], [18,14], [29,29], [-18,29]], dark);
      poly([[-18,29], [0,26], [-18,13]], "#7f5330");
      g.restore();
    }
    rect(-ribbon, top+5, ribbon*2, 36, reveal ? pine : rust);
    rect(-ribbon, top+39, ribbon*2, 2, gold);
    text(title, 0, top+23, 22, paper);

    if (reveal) {
      const pages = Math.max(1, Math.ceil(a.reveals.length / 7));
      text((r.page+1) + " / " + pages, -249, top+25, 17, pine);
      [a.order[0], a.order[4]].forEach((c, j) => {
        const x = j ? 127 : -127;
        drawCamelThumb(g, c, x-60, -136, 0.72);
        text((j ? "垫底" : "冠军") + " · " + names[c] + "骆驼", x+26, -137, 18);
      });
      heading([["预测", -265], ["玩家", -130], ["所选骆驼", 25], ["结果", 139], ["金币变化", 251]]);
      if (!a.reveals.length) {
        rect(-36,-27,72,44, "#d9a459");
        poly([[-36,-27], [0,1], [36,-27]], "#f3cb89");
        tag(0, 0, 16, 16, rust);
        text("本局无人提交最终预测", 0, 48, 19);
      }
      a.reveals.slice(r.page * 7, r.page * 7 + 7).forEach((v, j) => {
        const b = stripe(j);
        text(v.type === "winner" ? "冠军" : "垫底", -265, b);
        player(v.owner, -193, b, 132);
        drawCamelThumb(g, v.color, -6, b+1, 0.44);
        text(names[v.color] + "骆驼", 47, b);
        text(v.correct ? "猜中" : "未中", 139, b, 17, v.correct ? pine : rust);
        delta(v.delta, 251, b);
      });
      g.restore();
      if (r.page > 0) pill("上一页", mid - 270, y + footer, 100, () => r.page--);
      if (r.page + 1 < pages)
        pill("下一页", mid + 170, y + footer, 100, () => r.page++);
      pill("返回排名", mid - 72, y + footer, 144, go("score"), true);
      return;
    }

    // Align the paper steps with world.drawPodium's five WebGL models.
    a.order.forEach((c, j) => {
      const x = (j - 2) * 119;
      poly([[x-49,-119],[x-32,-130],[x+33,-130],[x+49,-119]], j ? "#e5bc80" : gold);
      tag(x,-107,98,24,j ? "#efcf99" : rust);
      text((j+1) + "  " + names[c] + "骆驼",x,-107,15,j ? dark : paper);
    });
    const leg = s.finished ? -137 : -106;
    heading([["名次",-343], ["玩家",-238], ["赛段",leg], ["总金币",-8], ["本赛段预测牌",199]]);
    if (s.finished) text("终局", -75, rowTop-14, 15, paper);
    const rows = s.players.map((p, i) => ({ coins: p.coins, i })).sort((a,b) => b.coins - a.coins);
    let place = 1;
    rows.forEach(({ coins, i }, j) => {
      if (j && coins !== rows[j-1].coins) place = j+1;
      const b = stripe(j, place === 1);
      if (place === 1) tag(-343,b,28,22,rust);
      text(String(place), -343, b, 17, place === 1 ? paper : dark);
      player(i, -303, b, s.finished ? 112 : 140);
      delta(a.legDelta[i],leg,b);
      if (s.finished) delta(a.finalDelta[i],-75,b);
      text(String(coins),-8,b,20,place === 1 ? rust : dark);

      // 展示真实的赛段预测牌缩略样式（与之前版本一致）
      const cards = a.tickets[i];
      if (!cards.length) text("—", 199, b, 16, "#896440");
      cards.forEach(({ color, value }, k) => {
        const h = Math.min(38, Math.max(24, spacing - 2)),
          cardW = (h * 106) / 158,
          stepX = Math.min(cardW + 6, 300 / Math.max(1, cards.length)),
          cx = 199 + (k - (cards.length - 1) / 2) * stepX;
        drawTicketThumb(
          g,
          color,
          value,
          cx,
          b,
          h,
          (((k + i) % 3) - 1) * 0.055,
          label,
        );
      });
    });
    g.restore();
    pill("记录", mid-355, y-216, 96, () => {
      r.page = 0;
      r.historyReturn = "score";
      r.menu = "history";
    });
    if (s.finished) {
      pill("返回大厅", mid - 256, y + footer, 126, exit);
      if (!r.remote)
        pill("再来一局", mid - 78, y + footer, 156, () => r.rematch(), true);
      pill("预测揭牌", mid + 130, y + footer, 126, () => {
        r.page = 0;
        r.menu = "reveal";
      });
    } else {
      pill("下一赛段", mid - 78, y + footer, 156, () => {
        r.menu = "main";
        r.message = r.displayName(s.turn) + " · 新赛段开始";
      }, true);
    }
    return;
  }
  if (r.menu === "handoff") {
    const dark = "#40271c",
      paper = "#fff1cf",
      rust = "#a13d26",
      gold = "#d79940";
    const poly = (pts: number[][], fill: string) => {
      g.beginPath();
      pts.forEach(([px, py], i) => (i ? g.lineTo(px, py) : g.moveTo(px, py)));
      g.closePath();
      g.fillStyle = fill;
      g.fill();
    };
    rect(0, 0, W, H, "#241309c8");
    const hw = 278,
      hh = 148,
      fold = 22;
    const outline = [
      [-hw + 12, -hh],
      [hw - fold, -hh],
      [hw, -hh + fold],
      [hw, hh - 10],
      [hw - 10, hh],
      [-hw + 10, hh],
      [-hw, hh - 10],
      [-hw, -hh + 12],
    ];
    g.save();
    g.translate(mid, y);
    // 底层微倾信纸叠影
    g.save();
    g.translate(0, 5);
    g.rotate(-0.014);
    g.shadowColor = "#160a04aa";
    g.shadowBlur = 16;
    g.shadowOffsetY = 6;
    poly(outline, "#b27c47");
    g.restore();
    // 主折角信封底纸
    poly(outline, paper);
    if (fibre) {
      g.save();
      g.clip();
      g.globalAlpha = 0.14;
      g.drawImage(fibre, -hw, -hh, hw * 2, hh * 2);
      g.restore();
    }
    // 信封折痕（V 形封盖与底部交叠三角）
    g.save();
    g.beginPath();
    outline.forEach(([px, py], i) => (i ? g.lineTo(px, py) : g.moveTo(px, py)));
    g.closePath();
    g.clip();
    poly([[-hw, hh], [0, 8], [hw, hh]], "#e8cb9244");
    poly([[-hw, -hh], [0, -14], [hw, -hh]], "#9f6b3a30");
    poly([[-hw, -hh], [0, -19], [hw, -hh]], "#f9e3b3");
    g.strokeStyle = "#b47c4077";
    g.lineWidth = 1.4;
    g.beginPath();
    g.moveTo(-hw + 10, -hh + 10);
    g.lineTo(0, -19);
    g.lineTo(hw - 16, -hh + 10);
    g.stroke();
    g.restore();
    // 外压线与右上折角
    g.strokeStyle = "#b47c4077";
    g.lineWidth = 1;
    g.strokeRect(-hw + 8, -hh + 8, hw * 2 - 16, hh * 2 - 16);
    poly([[hw - fold, -hh], [hw, -hh + fold], [hw - fold - 4, -hh + fold + 4]], "#bc8448");
    poly([[hw - fold, -hh], [hw, -hh + fold], [hw - fold, -hh + fold]], "#efc982");

    // 封口几何火漆印（朱砂蜡印 + 哑金内环 + 几何王冠）
    const sy = -22;
    g.save();
    g.shadowColor = "#3a160c66";
    g.shadowBlur = 8;
    g.shadowOffsetY = 3;
    g.beginPath();
    g.arc(0, sy, 25, 0, Math.PI * 2);
    g.fillStyle = rust;
    g.fill();
    g.restore();
    g.beginPath();
    g.arc(0, sy, 20.5, 0, Math.PI * 2);
    g.strokeStyle = gold;
    g.lineWidth = 1.6;
    g.stroke();
    g.beginPath();
    g.arc(0, sy, 17, 0, Math.PI * 2);
    g.fillStyle = "#8a2f1c";
    g.fill();
    // 几何皇冠图形（不依赖特殊字形，避免缺字）
    poly(
      [
        [-9, sy + 6],
        [-11, sy - 5],
        [-4.5, sy + 0.5],
        [0, sy - 8],
        [4.5, sy + 0.5],
        [11, sy - 5],
        [9, sy + 6],
      ],
      paper,
    );
    poly([[-9, sy + 7.5], [9, sy + 7.5], [8, sy + 10], [-8, sy + 10]], gold);

    // 接手玩家名牌（头像 + 醒目昵称）
    const targetName = r.displayName(s.turn);
    avatar(
      g,
      -measureNameOffset(g, targetName),
      28,
      r.profiles[s.turn]?.avatar ?? s.turn,
      11,
      r.profiles[s.turn]?.avatarUrl,
    );
    label("请将屏幕交给 " + targetName, 14, 28, 22, dark, true);
    g.restore();

    drawTitleBanner(g, mid, y - hh + 6, "最终预测 · 交接屏幕", {
      emblem: "seal",
      accent: rust,
      light: true,
      badge: targetName,
      badgeColor: rust,
      fibre,
    });
    drawHintRibbon(g, mid, y + 66, "其他玩家请移开视线 · 提交后密封", {
      icon: "seal",
      textColor: paper,
      size: 15,
      minWidth: 332,
    });
    pill("返回", mid - 144, y + 96, 104, go("main"));
    pill("查看我的牌", mid - 24, y + 96, 168, go("winner"), true);
    return;
  }
  if (r.menu === "quit") {
    const dark = "#40271c",
      paper = "#fff1cf",
      rust = "#a13d26";
    const poly = (pts: number[][], fill: string) => {
      g.beginPath();
      pts.forEach(([px, py], i) => (i ? g.lineTo(px, py) : g.moveTo(px, py)));
      g.closePath();
      g.fillStyle = fill;
      g.fill();
    };
    rect(0, 0, W, H, "#241309c2");
    const hw = 240,
      hh = 114,
      fold = 18;
    const outline = [
      [-hw + 10, -hh],
      [hw - fold, -hh],
      [hw, -hh + fold],
      [hw, hh - 10],
      [hw - 10, hh],
      [-hw + 10, hh],
      [-hw, hh - 10],
      [-hw, -hh + 10],
    ];
    g.save();
    g.translate(mid, y);
    g.save();
    g.shadowColor = "#160a04aa";
    g.shadowBlur = 14;
    g.shadowOffsetY = 5;
    poly(outline.map(([a, b]) => [a + 2, b + 3]), "#aa7241");
    g.restore();
    poly(outline, paper);
    if (fibre) {
      g.save();
      g.clip();
      g.globalAlpha = 0.14;
      g.drawImage(fibre, -hw, -hh, hw * 2, hh * 2);
      g.restore();
    }
    g.strokeStyle = "#b47c4077";
    g.lineWidth = 1;
    g.strokeRect(-hw + 8, -hh + 8, hw * 2 - 16, hh * 2 - 16);
    poly([[hw - fold, -hh], [hw, -hh + fold], [hw - fold - 4, -hh + fold + 4]], "#bc8448");
    poly([[hw - fold, -hh], [hw, -hh + fold], [hw - fold, -hh + fold]], "#efc982");
    label("返回大厅后不会保留本局进度", 0, -14, 18, dark, true);
    g.restore();
    drawTitleBanner(g, mid, y - hh + 6, "结束本局？", {
      accent: rust,
      light: true,
      fibre,
    });
    pill("取消", mid - 150, y + 36, 108, go("main"));
    pill("结束并返回大厅", mid - 24, y + 36, 174, exit, true);
    return;
  }
  if (r.menu === "history" || r.menu === "players") {
    drawLedger(g, r, W, H, label, hit, fibre);
    return;
  }
  drawTrapLabels(g, r, project, L, R, H - bottomInset);
  drawScoreSlip(g, L, r, fibre);
  drawCoinTray(
    g,
    L,
    H - bottomInset,
    r,
    r.moving ? undefined : hit,
    r.moving ? undefined : go("players"),
    fibre,
  );
  // A light ink halo keeps the status legible directly over the dunes.
  g.save();
  g.shadowColor = "#fff1d3"; g.shadowBlur = 4;
  label(r.message, L + 4, H - bottomInset - 78, 14, ink);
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
    drawWaitTurnSlip(
      g,
      R,
      H - bottomInset,
      r.displayName(s.turn),
      (ax, ay, rad) =>
        avatar(
          g,
          ax,
          ay,
          r.profiles[s.turn]?.avatar ?? s.turn,
          rad,
          r.profiles[s.turn]?.avatarUrl,
        ),
      { seconds: r.secondsLeft, fibre },
    );
    return;
  }
  const width = Math.min(119, (R - L - 225) / 4);
  drawActionCards(g, R, H - bottomInset, width, label, hit, [
    () => r.act({ type: "roll" }),
    go("ticket"),
    go("tile"),
    go(r.remote ? "winner" : "handoff"),
  ], fibre);
}
