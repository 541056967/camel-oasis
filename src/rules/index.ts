export const colors = ["red", "blue", "green", "yellow", "purple"] as const;
export type Color = (typeof colors)[number];
type Crazy = "black" | "white";
export type Camel = Color | Crazy;
type Die = Color | "grey";
type Side = "winner" | "loser";
type Tile = { owner: number; space: number; step: 1 | -1 };
export type Action =
  | { type: "roll" }
  | { type: "tile"; space: number; step: 1 | -1 }
  | { type: "ticket" | Side; color: Color };
type Player = {
  coins: number;
  rolls: number;
  tickets: { color: Color; value: number }[];
};
type Move = {
  die: Die;
  face: Camel;
  steps: number;
  from: number;
  landing: number;
  to: number;
  unit: Camel[];
  tile?: Tile;
};
export type Game = {
  players: Player[];
  track: Record<number, Camel[]>;
  turn: number;
  leg: number;
  version: number;
  dice: Die[];
  rolled: { die: Die; steps: number }[];
  tiles: Tile[];
  bets: { owner: number; type: Side; color: Color }[];
  finished: boolean;
  winners: number[];
  lastMove?: Move;
  settlement?: {
    leg: number;
    order: Color[];
    tickets: Player["tickets"][];
    legDelta: number[];
    finalDelta: number[];
    reveals: (Game["bets"][number] & { delta: number; correct: boolean })[];
  };
};
type Random = () => number;
function pick(n: number, r: Random) {
  const x = r();
  if (!(x >= 0 && x < 1)) throw Error("随机值超出范围");
  return Math.floor(x * n);
}
const dice = (): Die[] => [...colors, "grey"];
const racing = (c: Camel): c is Color => c !== "white" && c !== "black";
export function createGame(n: number, r: Random = Math.random): Game {
  if (!Number.isInteger(n) || n < 3 || n > 8) throw Error("需要 3 至 8 名玩家");
  const s: Game = {
    players: Array.from({ length: n }, () => ({
      coins: 3,
      rolls: 0,
      tickets: [],
    })),
    track: {},
    turn: 0,
    leg: 1,
    version: 0,
    dice: dice(),
    rolled: [],
    tiles: [],
    bets: [],
    finished: false,
    winners: [],
  };
  const add = (i: number, c: Camel) => (s.track[i] ??= []).push(c);
  const pool = [...colors];
  while (pool.length)
    add(1 + pick(3, r), pool.splice(pick(pool.length, r), 1)[0]);
  const first = pick(2, r) ? "white" : "black";
  add(16 - pick(3, r), first);
  add(16 - pick(3, r), first === "black" ? "white" : "black");
  return s;
}
export function rank(s: Game): Color[] {
  return Object.keys(s.track)
    .map(Number)
    .sort((a, b) => b - a)
    .flatMap((i) => [...s.track[i]].reverse())
    .filter(racing);
}
const prices = [5, 3, 2, 2];
function price(s: Game, c: Color) {
  return prices[
    s.players.flatMap((p) => p.tickets).filter((t) => t.color === c).length
  ];
}
export function legal(s: Game): Action[] {
  if (s.finished) return [];
  const a: Action[] = [{ type: "roll" }];
  for (const color of colors) {
    if (price(s, color)) a.push({ type: "ticket", color });
    if (!s.bets.some((b) => b.owner === s.turn && b.color === color))
      a.push({ type: "winner", color }, { type: "loser", color });
  }
  for (let space = 2; space <= 16; space++) {
    if (
      s.track[space]?.length ||
      s.tiles.some(
        (t) =>
          t.space === space ||
          (t.owner !== s.turn && Math.abs(t.space - space) === 1),
      )
    )
      continue;
    a.push({ type: "tile", space, step: 1 }, { type: "tile", space, step: -1 });
  }
  return a;
}
function locate(s: Game, c: Camel) {
  return Number(Object.keys(s.track).find((k) => s.track[+k].includes(c)));
}
function crazy(s: Game, face: Crazy): Crazy {
  const carrying = (c: Crazy) => {
    const stack = s.track[locate(s, c)];
    return stack.slice(stack.indexOf(c) + 1).some(racing);
  };
  const b = locate(s, "black"),
    w = locate(s, "white");
  if (b === w) {
    const stack = s.track[b],
      delta = stack.indexOf("black") - stack.indexOf("white");
    if (Math.abs(delta) === 1) return delta > 0 ? "black" : "white";
  }
  return carrying("black") === carrying("white")
    ? face
    : carrying("black")
      ? "black"
      : "white";
}
function move(s: Game, r: Random) {
  const die = s.dice.splice(pick(s.dice.length, r), 1)[0];
  const steps = 1 + pick(3, r);
  const face = die === "grey" ? (pick(2, r) ? "white" : "black") : die;
  const c = racing(face) ? face : crazy(s, face);
  const from = locate(s, c),
    stack = s.track[from],
    unit = stack.splice(stack.indexOf(c));
  if (!stack.length) delete s.track[from];
  const dir = racing(c) ? 1 : -1;
  const rawLanding = from + dir * steps;
  const landing = rawLanding > 16 ? 17 : rawLanding < 1 ? 0 : rawLanding;
  const tile =
    landing >= 1 && landing <= 16
      ? s.tiles.find((t) => t.space === landing)
      : undefined;
  if (tile) s.players[tile.owner].coins++;
  const rawTo = landing + dir * (tile?.step ?? 0);
  const to = rawTo > 16 ? 17 : rawTo < 1 ? 0 : rawTo;
  const target = (s.track[to] ??= []);
  if (tile?.step === -1) target.unshift(...unit);
  else target.push(...unit);
  s.lastMove = { die, steps, face, from, landing, to, unit, tile };
  (s.rolled ??= []).push({ die, steps });
  s.players[s.turn].rolls++;
  s.finished = to < 1 || to > 16;
}
function settle(s: Game) {
  const order = rank(s);
  const rewards = s.players.map((p) => [
    ...p.tickets.map((t) =>
      t.color === order[0] ? t.value : t.color === order[1] ? 1 : -1,
    ),
    ...Array<number>(p.rolls).fill(1),
  ]);
  const tickets = s.players.map((p) => p.tickets);
  const legDelta = s.players.map((p, i) => {
    const delta = Math.max(
      -p.coins,
      rewards[i].reduce((a, b) => a + b, 0),
    );
    p.coins += delta;
    p.rolls = 0;
    p.tickets = [];
    return delta;
  });
  const finalDelta = s.players.map(() => 0);
  s.settlement = {
    leg: s.leg,
    order,
    tickets,
    legDelta,
    finalDelta,
    reveals: [],
  };
  s.tiles = [];
  if (!s.finished) {
    s.dice = dice();
    s.rolled = [];
    s.leg++;
    return;
  }
  for (const type of ["winner", "loser"] as const) {
    let correct = 0;
    for (const b of s.bets.filter((b) => b.type === type)) {
      const p = s.players[b.owner];
      const delta =
        b.color === order[type === "winner" ? 0 : 4]
          ? ([8, 5, 3, 2][correct++] ?? 1)
          : -Math.min(p.coins, 1);
      s.settlement.reveals.push({
        ...b,
        delta,
        correct: b.color === order[type === "winner" ? 0 : 4],
      });
      p.coins += delta;
      finalDelta[b.owner] += delta;
    }
  }
  const best = Math.max(...s.players.map((p) => p.coins));
  s.winners = s.players.flatMap((p, i) => (p.coins === best ? [i] : []));
}
// Validate before sampling. The next state owns all mutable arrays.
export function play(
  state: Game,
  seat: number,
  action: Action,
  r: Random = Math.random,
): Game {
  if (
    seat !== state.turn ||
    !legal(state).some((a) =>
      Object.entries(a).every(([k, v]) => action[k as keyof Action] === v),
    )
  )
    throw Error("非法操作或不在当前回合");
  const s: Game = JSON.parse(JSON.stringify(state));
  const p = s.players[seat];
  s.version++;
  delete s.lastMove;
  delete s.settlement;
  switch (action.type) {
    case "roll":
      move(s, r);
      if (s.finished || s.dice.length === 1) settle(s);
      break;
    case "ticket":
      p.tickets.push({ color: action.color, value: price(s, action.color) });
      break;
    case "tile":
      s.tiles = s.tiles.filter((t) => t.owner !== seat);
      s.tiles.push({ owner: seat, space: action.space, step: action.step });
      break;
    default:
      s.bets.push({ owner: seat, type: action.type, color: action.color });
  }
  s.turn = (seat + 1) % s.players.length;
  return s;
}
export function view(s: Game, seat: number) {
  return {
    ...s,
    bets: s.bets.map((b) =>
      s.finished || b.owner === seat
        ? { ...b }
        : { type: b.type, owner: undefined, color: undefined },
    ),
  };
}

// Lightweight rollouts use the same movement logic, without scoring or changing the live game.
export function sampleRace(source: Game, random: Random) {
  const s: Game = {
    ...source, track: {}, dice: [...source.dice], rolled: [],
    players: source.players.map(p => ({ ...p })),
  };
  for (const k of Object.keys(source.track)) s.track[+k] = [...source.track[+k]];
  const landed = new Set<number>();
  while (!s.finished && s.dice.length > 1) {
    move(s, random);
    landed.add(s.lastMove!.landing);
  }
  const leg = rank(s);
  s.tiles = [];
  for (let n = 0; !s.finished && n < 60; n++) {
    if (s.dice.length <= 1) s.dice = dice();
    move(s, random);
  }
  return { leg, final: rank(s), landed };
}
