import test from "node:test";
import assert from "node:assert/strict";
import { Race, order } from "../src/race";
import { legal } from "../src/rules/index";
test("3–8 players can play through the UI controller without alliances", () => {
  for (let n = 3; n <= 8; n++) {
    const r = new Race(n);
    for (let i = 0; i < 400 && !r.state.finished; i++) {
      assert.ok(
        legal(r.state).every((a) =>
          ["roll", "ticket", "winner", "loser", "tile"].includes(a.type),
        ),
      );
      r.act({ type: "roll" });
      const version = r.state.version;
      r.act({ type: "roll" });
      assert.equal(r.state.version, version);
      r.tick(0.9);
      for (const c of order) assert.ok(r.pose(c).every(Number.isFinite));
      r.tick(r.duration + 1);
      if (r.menu === "score" && !r.state.finished) r.menu = "main";
    }
    assert.equal(r.menu, "score");
    assert.ok(r.state.winners.length);
  }
});
test("shake precedes movement and ticket pickup locks input", () => {
  const r = new Race(4);
  r.act({ type: "ticket", color: "red" });
  assert.ok(r.moving);
  r.act({ type: "roll" });
  assert.equal(r.state.version, 1);
  r.tick(0.8);
  assert.equal(r.moving, false);
  const prev = order.map((c) => r.pose(c));
  r.act({ type: "roll" });
  r.tick(1);
  assert.deepEqual(
    order.map((c) => r.pose(c)),
    prev,
  );
  assert.ok(r.before.dice.includes(r.state.lastMove!.die));
  r.tick(r.duration + 1);
  assert.equal(r.moving, false);
});
import { table, inside } from "../src/table";
test("track only activates legal cells and reselection is free", () => {
  const r = new Race(3);
  r.menu = "tile";
  const ctx = new Proxy(
    {},
    { get: () => () => {} },
  ) as CanvasRenderingContext2D;
  const taps: Array<() => void> = [];
  const buttons: Record<string, () => void> = {};
  const draw = () => {
    taps.length = 0;
    table(
      r,
      ctx,
      960,
      540,
      () => {},
      (name, x, y, w, fn) => (buttons[name] = fn),
      (_, fn) => taps.push(fn),
      (i) => [i, 0],
    );
  };
  draw();
  assert.equal(
    taps.length,
    legal(r.state).filter((a) => a.type === "tile").length / 2,
  );
  taps[0]();
  draw();
  buttons["重新选格"]();
  assert.equal(r.state.version, 0);
  draw();
  taps[1]();
  draw();
  taps[1]();
  assert.equal(r.state.tiles[0].step, -1);
  assert.equal(r.state.version, 1);
  assert.ok(
    inside(
      [
        [0, 0],
        [8, 0],
        [6, 6],
        [0, 6],
      ],
      3,
      3,
    ),
  );
  assert.ok(
    !inside(
      [
        [0, 0],
        [8, 0],
        [6, 6],
        [0, 6],
      ],
      8,
      5,
    ),
  );
});
import { placement } from "../src/cards";
test("each physical ticket keeps its own offset and angle", () => {
  const piles = Array.from({ length: 5 }, (_, i) =>
    [0, 1, 2, 3].map((j) => placement(i, j)),
  );
  for (const [i, p] of piles.entries()) {
    assert.deepEqual(
      p.slice(1),
      [1, 2, 3].map((j) => placement(i, j)),
    );
    assert.equal(new Set(p.map((v) => v.angle)).size, 4);
  }
});
test("sealed handoff hides the selected camel and locks the next action", () => {
  const r = new Race(4);
  r.act({ type: "loser", color: "purple" });
  assert.equal(r.sealing, "loser");
  assert.ok(!r.message.includes("紫"));
  r.act({ type: "roll" });
  assert.equal(r.state.version, 1);
  r.tick(0.72);
  assert.equal(r.sealing, undefined);
  assert.equal(r.moving, false);
});

test("confirmed animations produce ordered dice, foot and card sounds", () => {
  const race = new Race(3);
  const cues: string[] = [];
  const animate = () => {
    while (race.moving) race.tick(1 / 60, (cue) => cues.push(cue));
  };
  race.act({ type: "ticket", color: "blue" });
  animate();
  assert.deepEqual(cues.splice(0), ["card"]);
  race.act({ type: "roll" });
  animate();
  assert.deepEqual(cues.slice(0, 3), ["shake", "shake", "die"]);
  assert.ok(cues.length > 3 && cues.slice(3).every((cue) => cue.startsWith("step-")));
});

test("spectator traps engage at the landing cell and carry the whole stack", async () => {
  const { play } = await import("../src/rules/index");
  for (const [step, space] of [[1, 3], [-1, 3], [1, 2]] as const) {
    const race = new Race(3);
    const state = race.state;
    state.track = {1:["red","blue"],5:["green","yellow","purple"],14:["white","black"]};
    state.dice = ["red","blue","green"];
    state.tiles = [{owner:1, space, step}];
    const rolls = [0, .5];
    race.receive({type:"roll"}, play(state, state.turn, {type:"roll"}, () => rolls.shift()!));
    const triggered = space === 3;
    assert.equal(!!race.state.lastMove?.tile, triggered);
    let lifted = false;
    while (race.moving) {
      race.tick(.012);
      const base = race.pose("red"), rider = race.pose("blue");
      assert.equal(base[0], rider[0]);
      assert.equal(base[4], rider[4]);
      if (base[4] > .1) {
        assert.ok(race.progress > 2/3);
        lifted = true;
      }
    }
    assert.equal(lifted, triggered && step === 1);
    assert.equal(race.pose("red")[0], 2 + (triggered ? step : 0));
  }
});

test("entrance uses the drawn grid and unlocks the same first turn", () => {
  const race = new Race(4);
  const initial = structuredClone(race.state);
  race.startEntrance();
  race.act({type:"roll"});
  assert.deepEqual(race.state,initial);
  race.tick(6.2);
  for(const [cell,stack] of Object.entries(initial.track)) {
    for(const camel of stack) {
      const p=race.entrance!.pose(camel);
      const a=(Number(cell)-1)*Math.PI/8;
      assert.ok(Math.abs(p.x-6.35*Math.sin(a))<1e-6);
      assert.ok(Math.abs(p.z-3.72*Math.cos(a))<1e-6);
      assert.equal(p.settle,1);
    }
  }
  race.tick(.2);
  assert.equal(race.moving,false);
  assert.deepEqual(race.state,initial);
});

test("camels call and answer once during entrance, without catching up skipped cues", () => {
  const race = new Race(3);
  const sounds: string[] = [];
  race.startEntrance();
  for (let frame = 0; frame < 390; frame++) race.tick(1/60, cue => sounds.push(cue));
  assert.deepEqual(sounds, ["camel-call", "camel-reply"]);
  race.startEntrance();
  race.tick(6.4, cue => sounds.push(cue));
  assert.equal(sounds.length, 2);
});

test("hudAnimating is only true during 2D HUD animations, not 3D walking or entrance", () => {
  const race = new Race(3);
  race.startEntrance();
  assert.equal(race.moving, true);
  assert.equal(race.hudAnimating, false);
  race.tick(6.4);
  assert.equal(race.moving, false);
  assert.equal(race.hudAnimating, false);

  race.act({ type: "roll" });
  assert.equal(race.moving, true);
  assert.equal(race.hudAnimating, true);
  race.tick(1.65);
  assert.equal(race.moving, true);
  assert.equal(race.hudAnimating, false);
  race.tick(6);
  assert.equal(race.moving, false);
  assert.equal(race.hudAnimating, false);

  race.act({ type: "ticket", color: "red" });
  assert.equal(race.moving, true);
  assert.equal(race.hudAnimating, true);
  race.tick(0.7);
  assert.equal(race.moving, false);
  assert.equal(race.hudAnimating, false);
});
