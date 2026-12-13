import test from "node:test";
import assert from "node:assert/strict";
import { companion, decide } from "../src/ai";
import { createGame, play } from "../src/rules/index";
import { Race } from "../src/race";
function rng(seed: number) {
  return () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}
test("AI cannot distinguish hidden cards, mutate the game or consume the live dice", () => {
  const s = play(createGame(4, rng(3)), 0, { type: "winner", color: "red" });
  const saved = JSON.stringify(s);
  const a = decide(s, 1, 1, rng(8));
  assert.equal(JSON.stringify(s), saved);
  s.bets[0].color = "green";
  assert.deepEqual(decide(s, 1, 1, rng(8)), a);
});
test("3–8 seats complete simulated games with legal AI choices", () => {
  for (let n = 3; n <= 8; n++) {
    const dice = rng(n),
      policy = rng(123 + n);
    let s = createGame(n, dice);
    while (!s.finished && s.version < 350)
      s = play(s, s.turn, decide(s, s.turn % 7, n % 3, policy), dice);
    assert.ok(s.finished && s.winners.length);
  }
});
test("local AI respects turn, overlays and rematch", () => {
  const r = new Race(3);
  r.profiles = [{}, companion(0), companion(1)];
  r.act({ type: "ticket", color: "green" });
  r.tick(3);
  r.act({ type: "roll" });
  assert.equal(r.state.version, 1);
  r.menu = "players";
  r.tickAI(4);
  assert.equal(r.state.version, 1);
  r.menu = "main";
  r.tickAI(2);
  assert.equal(r.state.version, 2);
  r.tick(10);
  r.state.finished = true;
  r.rematch();
  assert.equal(r.profiles[1].bot, 0);
});
