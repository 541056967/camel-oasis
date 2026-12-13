import test from "node:test";
import assert from "node:assert/strict";
import {
  cardPhases,
  idleMotion,
  launchAnticipation,
  motionFlags,
  settleCushion,
  stackDamping,
} from "../src/motion";
import { Race, order } from "../src/race";
import { cardDuration, remoteCardDuration } from "../src/card-layer";
import { play, type Game } from "../src/rules/index";
import { soundBank } from "../src/audio";
import { avatarUrl } from "../src/players";

test("idleMotion stays bounded, fades to zero when weight is 0, and respects flag", () => {
  assert.deepEqual(idleMotion(3.2, 0, 0), { breath: 0, headNod: 0, tailWag: 0 });
  let maxNod = 0,
    maxWag = 0,
    maxBreath = 0;
  for (let t = 0; t < 20; t += 0.05) {
    const m = idleMotion(t, 2, 1);
    maxBreath = Math.max(maxBreath, Math.abs(m.breath));
    maxNod = Math.max(maxNod, Math.abs(m.headNod));
    maxWag = Math.max(maxWag, Math.abs(m.tailWag));
  }
  assert.ok(maxBreath > 0.008 && maxBreath <= 0.015);
  assert.ok(maxNod > 0.4 && maxNod <= 1.05);
  assert.ok(maxWag > 0.4 && maxWag <= 1.05);

  motionFlags.idle = false;
  try {
    assert.deepEqual(idleMotion(3.2, 2, 1), { breath: 0, headNod: 0, tailWag: 0 });
  } finally {
    motionFlags.idle = true;
  }
});

test("launch anticipation and settle cushion remain bounded and damped across 7 tiers", () => {
  assert.deepEqual(launchAnticipation(-0.1), { dip: 0, pitch: 0, glow: 0 });
  assert.deepEqual(launchAnticipation(0.25), { dip: 0, pitch: 0, glow: 0 });
  const peak = launchAnticipation(0.11);
  assert.ok(peak.dip < -0.02 && peak.dip > -0.05);
  assert.ok(peak.glow > 0.9);

  // Settle cushion stays within 0.04 scene units and decays strictly as tier grows (7-tier cap).
  const d = 2.2;
  assert.deepEqual(settleCushion(d - 0.3, d, 0), { dy: 0, pitch: 0 });
  assert.deepEqual(settleCushion(d, d, 0), { dy: 0, pitch: 0 });
  const t0 = settleCushion(d - 0.19, d, 0);
  const t6 = settleCushion(d - 0.19, d, 6);
  assert.ok(Math.abs(t0.dy) > 0 && Math.abs(t0.dy) <= 0.04);
  assert.ok(Math.abs(t6.dy) < Math.abs(t0.dy) * 0.3);
  assert.ok(stackDamping(6) < 0.25);
});

test("cardPhases implements 20% lift, mid travel, and 20% settle", () => {
  const start = cardPhases(0);
  const lifted = cardPhases(0.2);
  const mid = cardPhases(0.5);
  const landing = cardPhases(0.9);
  const end = cardPhases(1);
  assert.equal(start.travel, 0);
  assert.ok(lifted.lift > 0.9);
  assert.ok(mid.travel > 0.4 && mid.travel < 0.6);
  assert.ok(landing.settle > 0.5);
  assert.equal(end.travel, 1);
  assert.equal(end.settle, 0);
});

test("pit trap lifts existing target stack smoothly and preserves exact rule order after animation", () => {
  const race = new Race(4);
  const state: Game = {
    players: race.state.players,
    track: {
      2: ["blue", "yellow"],
      4: ["red", "green"],
      8: ["purple"],
      14: ["black"],
      15: ["white"],
    },
    turn: 0,
    leg: 1,
    version: 0,
    dice: ["red"],
    rolled: [],
    tiles: [{ owner: 1, space: 3, step: -1 }],
    bets: [],
    finished: false,
    winners: [],
  };
  race.state = race.before = state;
  // Red is on space 4; let's place a pit at space 5 and roll 1 so red+green land on 5 and bounce back to 4 (or put pit on 5 and target stack on 4).
  state.track = {
    4: ["blue", "yellow"],
    3: ["red", "green"],
    8: ["purple"],
    14: ["black"],
    15: ["white"],
  };
  state.tiles = [{ owner: 1, space: 5, step: -1 }];
  // Pick red die (index 0 of 1) and steps = 2 (pick(3) => 1 => 2 steps): 3 + 2 = 5 (pit) => bounces to 4 underneath blue & yellow.
  const seq = [0, 0.4];
  const next = play(state, 0, { type: "roll" }, () => seq.shift() ?? 0);
  race.receive({ type: "roll" }, next);
  // Advance past dice shake into walking phase near arrival
  race.tick(1.6 + race.walkDuration * 0.82);
  const bluePose = race.pose("blue");
  assert.ok(bluePose[4] > 0.01, "target stack should lift to let pit-bounced stack slide underneath");
  // Finish animation
  race.tick(race.duration + 1);
  assert.equal(race.moving, false);
  // Exact rule order: red (tier 0), green (tier 1), blue (tier 2), yellow (tier 3) on space 4
  assert.deepEqual(race.state.track[4], ["red", "green", "blue", "yellow"]);
  assert.equal(race.pose("red")[1], 0);
  assert.equal(race.pose("green")[1], 1);
  assert.equal(race.pose("blue")[1], 2);
  assert.equal(race.pose("yellow")[1], 3);
  for (const c of order) assert.ok(race.pose(c).every(Number.isFinite));
});

test("large stalled frame after background resume does not replay burst of audio cues", () => {
  const race = new Race(3);
  const cues: string[] = [];
  race.act({ type: "roll" });
  // Simulate returning from background after 1.5s in a single dt
  race.tick(1.5, (cue) => cues.push(cue));
  assert.deepEqual(cues, []);
});

test("soundBank auto-plays music on entry and retries on first interaction if blocked", async () => {
  let plays = 0;
  let stops = 0;
  let rejectOnce = true;
  const bank = soundBank(
    (path, loop) => ({
      play() {
        if (!loop) return;
        plays++;
        if (rejectOnce) {
          rejectOnce = false;
          return Promise.reject(new Error("autoplay blocked"));
        }
        return Promise.resolve();
      },
      stop() {
        if (loop) stops++;
      },
    }),
    { read: () => true, save: () => {} },
  );
  // Attempted immediately on launch
  assert.equal(plays, 1);
  // Let rejection settle so playing resets to false
  await new Promise((r) => setTimeout(r, 0));
  bank.interact();
  assert.equal(plays, 2);
  // Subsequent interaction does not restart already-playing music
  bank.interact();
  assert.equal(plays, 2);
  bank.pauseMusic(true);
  assert.equal(stops, 1);
  bank.pauseMusic(false);
  assert.equal(plays, 3);
});

test("remote observers get extended animation duration for other players' ticket and final bet actions", () => {
  const race = new Race(4);
  race.remote = { seat: 1, submit: () => {} };

  // Seat 0 (another player) takes a leg ticket -> extended duration
  const nextTicket = play(race.state, 0, { type: "ticket", color: "red" });
  race.receive({ type: "ticket", color: "red" }, nextTicket);
  assert.equal(race.cardActionDuration, remoteCardDuration);
  assert.ok(race.cardActionDuration >= 1.2);
  race.tick(0.5);
  assert.equal(race.moving, true);
  race.tick(1.1);
  assert.equal(race.moving, false);

  // Seat 1 (local player themselves) seals a final bet -> snappy local duration
  const nextOwnSeal = play(race.state, 1, { type: "winner", color: "blue" });
  race.receive({ type: "winner", color: "blue" }, nextOwnSeal);
  assert.equal(race.cardActionDuration, cardDuration);
  race.tick(cardDuration + 0.05);
  assert.equal(race.moving, false);

  // Seat 2 (another player) seals a final bet -> extended duration
  const nextOtherSeal = play(race.state, 2, { type: "loser", color: "green" });
  race.receive({ type: "loser", color: "green" }, nextOtherSeal);
  assert.equal(race.cardActionDuration, remoteCardDuration);
  race.tick(0.6);
  assert.equal(race.moving, true);
  race.tick(1.0);
  assert.equal(race.moving, false);
});

test("avatarUrl only allows https WeChat qlogo domains and rejects arbitrary URLs", () => {
  assert.equal(
    avatarUrl("https://thirdwx.qlogo.cn/mmopen/vi_32/abc/132"),
    "https://thirdwx.qlogo.cn/mmopen/vi_32/abc/132",
  );
  assert.equal(
    avatarUrl("https://wx.qlogo.cn/mmhead/xyz/0"),
    "https://wx.qlogo.cn/mmhead/xyz/0",
  );
  assert.equal(avatarUrl("http://thirdwx.qlogo.cn/mmopen/insecure"), undefined);
  assert.equal(avatarUrl("https://evil.example.com/avatar.png"), undefined);
  assert.equal(avatarUrl("javascript:alert(1)"), undefined);
  assert.equal(avatarUrl(""), undefined);
  assert.equal(avatarUrl(null), undefined);
});
