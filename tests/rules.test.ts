import test from "node:test";
import assert from "node:assert/strict";
import { createGame, play, rank, view, legal, Game } from "../src/rules/index";
const zero = () => 0;
function setup(n = 3) {
  const s = createGame(n, zero);
  s.track = {
    1: ["red", "blue"],
    2: ["green"],
    3: ["yellow"],
    4: ["purple"],
    14: ["black"],
    16: ["white"],
  };
  return s;
}
function roll(s: Game) {
  return play(s, s.turn, { type: "roll" }, zero);
}
test("stack, cheer, boo and immutability", () => {
  const s = setup();
  s.track[2] = ["green"];
  s.track[1] = ["red", "blue"];
  const a = roll(s);
  assert.deepEqual(a.track[2], ["green", "red", "blue"]);
  assert.equal(s.track[1].length, 2);
  s.track[5] = s.track[2];
  delete s.track[2];
  s.tiles = [{ owner: 1, space: 2, step: -1 }];
  assert.deepEqual(roll(s).track[1], ["red", "blue"]);
  s.tiles[0].step = 1;
  const b = roll(s);
  assert.deepEqual(b.track[3], ["yellow", "red", "blue"]);
  assert.equal(b.players[1].coins, 4);
});
test("grey die carries riders across start backwards", () => {
  const s = setup();
  s.dice = ["grey", "blue"];
  s.track[1].unshift("white");
  delete s.track[16];
  const a = roll(s);
  assert.ok(a.finished);
  assert.equal(rank(a).at(-1), "red");
  assert.throws(() => roll(a));
});
test("six seats have no partnership and score individually", () => {
  let s = setup(6);
  assert.ok(!legal(s).some((a) => String(a.type) === "partner"));
  s.turn = 1;
  s = play(s, 1, { type: "ticket", color: "purple" });
  s.track[12] = s.track[4];
  delete s.track[4];
  for (let i = 0; i < 5; i++) s = roll(s);
  assert.equal(s.leg, 2);
  assert.equal(s.players[0].coins, 4);
  assert.equal(s.players[1].coins, 8);
  assert.equal(s.dice.length, 6);
});
test("hidden bets, early end and shared card supply", () => {
  let s = setup();
  s.track[16].push("red");
  s.track[1].shift();
  s = play(s, 0, { type: "winner", color: "red" });
  assert.equal(view(s, 1).bets[0].color, undefined);
  assert.equal(view(s, 0).bets[0].color, "red");
  assert.throws(() => play(s, 0, { type: "roll" }));
  s = play(s, 1, { type: "winner", color: "red" });
  s = roll(s);
  assert.deepEqual(
    s.players.map((p) => p.coins),
    [11, 8, 4],
  );
  assert.deepEqual(s.winners, [0]);
});
test("seeded full games preserve pieces and money", () => {
  let seed = 21;
  const rng = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let n = 3; n <= 8; n++)
    for (let i = 0; i < 10; i++) {
      let s = createGame(n, rng);
      for (let t = 0; t < 600 && !s.finished; t++) {
        const actions = legal(s);
        s = play(
          s,
          s.turn,
          rng() < 0.48
            ? { type: "roll" }
            : actions[Math.floor(rng() * actions.length)],
          rng,
        );
        const all = Object.values(s.track).flat();
        assert.equal(all.length, 7);
        assert.equal(new Set(all).size, 7);
        assert.ok(s.players.every((p) => p.coins >= 0));
      }
      assert.ok(s.finished);
      assert.ok(s.winners.length);
    }
});
test("adjacent crazy pair moves upper camel and boo inserts underneath", () => {
  const s = setup();
  s.dice = ["grey", "red"];
  delete s.track[16];
  s.track[14].push("white");
  s.tiles = [{ owner: 2, space: 13, step: -1 }];
  const a = roll(s);
  assert.deepEqual(a.track[14], ["white", "black"]);
  assert.equal(a.players[2].coins, 4);
});
test("ticket order, spectator restrictions and spent finish cards", () => {
  let s = setup();
  for (const value of [5, 3, 2, 2]) {
    const seat = s.turn;
    s = play(s, seat, { type: "ticket", color: "red" });
    assert.equal(s.players[seat].tickets.at(-1)?.value, value);
  }
  assert.throws(() => play(s, s.turn, { type: "ticket", color: "red" }));
  s = play(s, s.turn, { type: "tile", space: 8, step: 1 });
  for (const space of [1, 3, 7, 8, 9, 17])
    assert.throws(() => play(s, s.turn, { type: "tile", space, step: -1 }));
  s = play(s, s.turn, { type: "loser", color: "green" });
  s = roll(roll(s));
  assert.throws(() => play(s, s.turn, { type: "winner", color: "green" }));
});
test("last leg scores once, winners share first place and losses stop at zero", () => {
  const s = setup();
  s.track[16].push("red");
  s.track[1].shift();
  s.players[1].coins = 4;
  s.players[2].coins = 0;
  s.bets = [{ owner: 2, type: "loser", color: "red" }];
  const a = roll(s);
  assert.deepEqual(a.winners, [0, 1]);
  assert.equal(a.players[2].coins, 0);
});
test("settlement preserves every ticket by seat before cleanup", () => {
  let s = setup();
  for (const color of ["blue", "green", "blue", "blue"] as const)
    s = play(s, s.turn, { type: "ticket", color });
  for (let i = 0; i < 5; i++) s = roll(s);
  assert.deepEqual(s.settlement?.tickets[0], [
    { color: "blue", value: 5 },
    { color: "blue", value: 2 },
  ]);
  assert.equal(s.players[0].tickets.length, 0);
  assert.equal(play(s, s.turn, { type: "roll" }, zero).settlement, undefined);
});
