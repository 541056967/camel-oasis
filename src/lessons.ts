import { createGame, play } from "./rules/index";

// Isolated, repeatable examples. The real move resolver handles riding and tiles.
export function practice(page: number, choice: number) {
  const s = createGame(3, () => 0);
  s.track = {
    1: ["yellow", "purple"],
    2: ["green"],
    3: ["red", "blue"],
    15: ["white"],
    16: ["black"],
  };
  if (page === 1)
    s.track = {
      1: ["yellow", "purple"],
      2: ["green"],
      5: ["black", "red"],
      6: ["blue"],
      15: ["white"],
    };
  if (page === 2)
    s.track = {
      1: ["yellow", "purple"],
      3: ["red"],
      4: ["green"],
      6: ["blue"],
      15: ["white"],
      16: ["black"],
    };
  if (!choice) return s;
  if (page === 2)
    s.tiles = [{ space: 5, step: choice === 1 ? 1 : -1, owner: 1 }];
  s.dice = [
    page === 1 ? "grey" : page === 0 && choice === 2 ? "blue" : "red",
    "green",
    "yellow",
  ];
  const rolls = [0, 0.5, 0.9]; // First die, two steps, white face on grey.
  return play(s, 0, { type: "roll" }, () => rolls.shift()!);
}
