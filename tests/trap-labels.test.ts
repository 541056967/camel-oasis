import test from "node:test";
import assert from "node:assert/strict";
import { Race } from "../src/race";
import { drawTrapLabels } from "../src/trap-labels";

function draw(r: Race, left = 24, right = 836, zoom = 1, pan = 0) {
  const labels: number[][] = [],
    text: string[] = [],
    leaders: number[][] = [];
  const g = {
    save() {},
    restore() {},
    beginPath() {},
    moveTo(x: number, y: number) {
      leaders.push([x, y]);
    },
    lineTo(x: number, y: number) {
      leaders[leaders.length - 1].push(x, y);
    },
    stroke() {},
    measureText: (s: string) => ({ width: s.length * 14 }),
    fillText: (s: string) => text.push(s),
    fillRect(x: number, y: number, w: number, h: number) {
      if (h === 23 && this.fillStyle !== "#5d39277a")
        labels.push([x, y, x + w, y + h]);
    },
    fillStyle: "",
  };
  const project = (i: number, side = 0) => [
    430 +
      pan +
      zoom * (6.35 + 0.85 * side) * 37.793 * Math.sin((i * Math.PI) / 8),
    246.5 + zoom * (3.72 + 0.79 * side) * 27.64 * Math.cos((i * Math.PI) / 8),
  ];
  drawTrapLabels(
    g as unknown as CanvasRenderingContext2D,
    r,
    project,
    left,
    right,
    483.75,
  );
  return { labels, text, leaders };
}

test("space 5 sign clears space 4's tall stack and points outwards", () => {
  const r = new Race(3);
  r.state.track = {
    4: ["blue", "red", "purple", "yellow"],
    6: ["green"],
    14: ["white", "black"],
  };
  r.state.tiles = [{ space: 5, owner: 1, step: 1 }];
  const { labels, text, leaders } = draw(r);
  assert.equal(labels.length, 1);
  assert.ok(labels[0][0] > 712);
  assert.ok(leaders[0][0] > 714, "leader should start beyond the printed 5");
  for (const s of ["5", "玩家 2", "+1"]) assert.ok(text.includes(s));
});

test("eight signs respect safe edges, HUD, duplicate names and one another", () => {
  const r = new Race(8);
  r.state.track = {
    1: ["blue", "yellow"],
    3: ["green"],
    5: ["red"],
    9: ["purple"],
    13: ["black", "white"],
  };
  r.profiles = r.state.players.map(() => ({ nickname: "沙漠旅行小队" }));
  r.state.tiles = r.state.players.map((_, owner) => ({
    owner,
    space: owner * 2 + 2,
    step: -1,
  }));
  for (const [zoom, pan] of [
    [1, 0],
    [1.1, -140],
    [1.1, 140],
  ]) {
    const { labels, text } = draw(r, 56, 804, zoom, pan);
    assert.equal(labels.length, 8);
    for (const [i, [l, t, right, bottom]] of labels.entries()) {
      assert.ok(l >= 56 && right <= 804 && t >= 59 && bottom <= 410);
      assert.ok(l >= 340 || t > 97);
      if (l < 56 + 170) assert.ok(bottom <= 394);
      assert.ok(text.includes("沙漠旅行小队·" + (i + 1)));
      for (const [x, y, u, v] of labels.slice(0, i)) {
        assert.ok(right <= x || l >= u || bottom <= y || t >= v);
      }
    }
  }
});

test("finish tile stays below the track without crossing the board or the action hint", () => {
  const r = new Race(8);
  r.state.track = {
    1: ["red", "blue", "yellow"],
    5: ["green"],
    7: ["purple"],
    15: ["black", "white"],
  };
  r.profiles = [
    { nickname: "沙漠旅行小队" },
    { nickname: "小麦" },
    { nickname: "纸舟" },
  ];
  r.state.tiles = r.state.players.map((_, owner) => ({
    owner,
    space: owner * 2 + 2,
    step: 1,
  }));
  const { labels, leaders } = draw(r);
  const [left, top, right, bottom] = labels[7];
  assert.ok(left > 194 && left < 325 && right > 325);
  assert.ok(top >= 375 && bottom <= 410);
  for (const [x, y, u, v] of leaders) assert.ok(Math.hypot(x - u, y - v) < 48);
});
