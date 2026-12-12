import test from "node:test";
import assert from "node:assert/strict";
import { Race, raceUI } from "../src/race";
import { coinDisplaySeat, coinStacks, drawCoinTray } from "../src/coin-tray";
import { inside } from "../src/table";

function mockCtx() {
  return new Proxy(
    {},
    {
      get(_target, prop) {
        if (prop === "measureText") return (s: string) => ({ width: s.length * 10 });
        return () => {};
      },
    },
  ) as CanvasRenderingContext2D;
}

test("coinStacks splits coins into 5 and 1 denominations and caps visual fives", () => {
  assert.deepEqual(coinStacks(-3), { fives: 0, ones: 0, visibleFives: 0 });
  assert.deepEqual(coinStacks(0), { fives: 0, ones: 0, visibleFives: 0 });
  assert.deepEqual(coinStacks(1), { fives: 0, ones: 1, visibleFives: 0 });
  assert.deepEqual(coinStacks(4), { fives: 0, ones: 4, visibleFives: 0 });
  assert.deepEqual(coinStacks(5), { fives: 1, ones: 0, visibleFives: 1 });
  assert.deepEqual(coinStacks(13), { fives: 2, ones: 3, visibleFives: 2 });
  assert.deepEqual(coinStacks(49), { fives: 9, ones: 4, visibleFives: 8 });
});

test("coinDisplaySeat tracks active turn locally and local player online", () => {
  const local = new Race(4);
  local.state.players[0].coins = 7;
  local.state.players[1].coins = 12;
  assert.deepEqual(coinDisplaySeat(local), { seat: 0, coins: 7, mine: false });

  local.act({ type: "ticket", color: "red" });
  assert.equal(local.moving, true);
  // While the move/card animation plays, keep showing the acting player's wallet.
  assert.deepEqual(coinDisplaySeat(local), { seat: 0, coins: 7, mine: false });

  local.tick(1);
  assert.equal(local.moving, false);
  assert.deepEqual(coinDisplaySeat(local), { seat: 1, coins: 12, mine: false });

  const remote = new Race(4);
  remote.remote = { seat: 2, submit: () => {} };
  remote.state.turn = 0;
  remote.state.players[0].coins = 4;
  remote.state.players[2].coins = 18;
  assert.deepEqual(coinDisplaySeat(remote), { seat: 2, coins: 18, mine: true });
});

test("drawCoinTray registers polygon hit zone when idle and opens players panel", () => {
  const r = new Race(3);
  r.state.players[0].coins = 13;
  const zones: Array<[number[][], () => void]> = [];
  raceUI(
    r,
    mockCtx(),
    960,
    540,
    24,
    936,
    () => {},
    () => {},
    () => {},
    (i) => [i, 0],
    (poly, fn) => zones.push([poly, fn]),
  );

  // Tap center of the left-bottom coin tray (left = 24, w = 80 => cx = 104, cy = 540 - 43 = 497)
  const matched = zones.find(([poly]) => inside(poly, 104, 497));
  assert.ok(matched, "coin tray should register a hit polygon at bottom-left");
  matched![1]();
  assert.equal(r.menu, "players");

  // During movement, tray still renders without registering a clickable zone.
  r.menu = "main";
  r.act({ type: "ticket", color: "blue" });
  assert.equal(r.moving, true);
  const movingZones: Array<[number[][], () => void]> = [];
  raceUI(
    r,
    mockCtx(),
    960,
    540,
    24,
    936,
    () => {},
    () => {},
    () => {},
    (i) => [i, 0],
    (poly, fn) => movingZones.push([poly, fn]),
  );
  assert.equal(
    movingZones.some(([poly]) => inside(poly, 104, 497)),
    false,
  );

  // Also ensure 0-coin empty slot rendering executes cleanly without error.
  r.state.players[0].coins = 0;
  drawCoinTray(mockCtx(), 24, 540, r);
});
