import {
  colors,
  legal,
  view,
  sampleRace,
  type Action,
  type Game,
} from "../rules/index";
export const companions = [
  ["阿布", "稳健", "先稳稳攒几枚金币。"],
  ["莎娜", "冒险", "我想赌一把！"],
  ["哈桑", "精算", "让我再算算。"],
  ["米娅", "调皮", "给赛道添点惊喜。"],
  ["奥马尔", "进取", "好机会可不等人。"],
  ["莱拉", "观察", "再看看谁会追上来。"],
  ["纳吉", "均衡", "这局还真有悬念。"],
] as const;
export function companion(bot: number) {
  return { bot, nickname: companions[bot][0], avatar: 8 + bot };
}
export const levels = ["休闲", "标准", "挑战"];
// Deliberately independent of the live game's random stream.
function simulationRandom() {
  let seed = Date.now() >>> 0;
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
export function decide(
  state: Game,
  id: number,
  level = 1,
  random = simulationRandom(),
): Action {
  // The policy sees only public information and its own sealed cards.
  const visible = view(state, state.turn);
  const s: Game = {
    ...visible,
    bets: visible.bets.filter(
      (b): b is Game["bets"][number] => b.owner === state.turn,
    ),
  };
  const actions = legal(s);
  const samples = [32, 80, 160][level] ?? 80;
  const wins = Array(5).fill(0),
    second = Array(5).fill(0),
    first = Array(5).fill(0),
    last = Array(5).fill(0);
  const hits = Array(17).fill(0);
  for (let j = 0; j < samples; j++) {
    const result = sampleRace(s, random);
    wins[colors.indexOf(result.leg[0])]++;
    second[colors.indexOf(result.leg[1])]++;
    first[colors.indexOf(result.final[0])]++;
    last[colors.indexOf(result.final[4])]++;
    for (const space of result.landed) hits[space]++;
  }
  let best: Action = { type: "roll" },
    score = 1 + (id === 0 ? 0.32 : id === 5 ? 0.16 : 0);
  const own = s.players[s.turn];
  for (const a of actions) {
    let value = 0;
    if (a.type === "roll") continue;
    if (a.type === "tile") {
      if (s.tiles.some((t) => t.owner === s.turn)) continue;
      const fav = s.track[a.space - 1]?.some((c) =>
        own.tickets.some((t) => t.color === c),
      );
      value =
        (hits[a.space] / samples) * (id === 3 ? 2.7 : 1.3) +
        (fav && a.step === 1 ? 0.25 : 0);
    } else {
      const i = colors.indexOf(a.color);
      if (a.type === "ticket") {
        const used = s.players.reduce(
          (n, p) => n + p.tickets.filter((t) => t.color === a.color).length,
          0,
        );
        value =
          ((([5, 3, 2, 2][used] + 1) * wins[i] + 2 * second[i]) / samples - 1) *
          (id === 4 ? 1.4 : 1);
      } else {
        const prior = visible.bets.filter((b) => b.type === a.type).length;
        const prob = (a.type === "winner" ? first : last)[i] / samples;
        value =
          (prob * (1 + ([8, 5, 3, 2][prior] ?? 1)) - 1) *
          (id === 1 ? 1.35 : id === 5 ? 0.46 : 0.78);
      }
    }
    value +=
      (random() - 0.5) * [1.25, 0.42, 0.12][level] * (id === 2 ? 0.3 : 1);
    if (value > score) {
      score = value;
      best = a;
    }
  }
  return best;
}
