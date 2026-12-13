import type { Camel, Color } from "./rules/index";

export const camelNames: Record<Camel | "grey", string> = {
  red: "红",
  blue: "蓝",
  green: "绿",
  yellow: "黄",
  purple: "紫",
  black: "黑",
  white: "白",
  grey: "灰",
};

export const camelInks: Record<Color | "grey", string> = {
  red: "#aa402c",
  blue: "#266383",
  green: "#256150",
  yellow: "#b47117",
  purple: "#764b80",
  grey: "#65606a",
};

export const camelMeshColors: Record<Camel, string> = {
  blue: "#1685dc",
  red: "#e53832",
  green: "#139962",
  yellow: "#ffce13",
  purple: "#9553c9",
  black: "#403c51",
  white: "#f1f7ff",
};

// Mesh IDs, unlike the race standings, also include the two reverse camels.
export const camelOrder: Camel[] = [
  "blue", "red", "green", "yellow", "purple", "black", "white",
];

// Paper cutouts in saddle coordinates, y pointing up. Each shape is symmetric
// and can be triangulated from its centre on either side of the animal.
export const saddleMarks: Record<Camel, [number, number][]> = {
  blue: [[0, 1], [1, -0.8], [-1, -0.8]],
  red: [[0, 1], [1, 0], [0, -1], [-1, 0]],
  green: [
    [-0.36, 1], [0.36, 1], [0.36, 0.36], [1, 0.36], [1, -0.36], [0.36, -0.36],
    [0.36, -1], [-0.36, -1], [-0.36, -0.36], [-1, -0.36], [-1, 0.36], [-0.36, 0.36],
  ],
  yellow: [
    [-0.4, 1], [0.4, 1], [1, 0.4], [1, -0.4], [0.4, -1], [-0.4, -1],
    [-1, -0.4], [-1, 0.4],
  ],
  purple: [[-1, 1], [1, 1], [0.25, 0], [1, -1], [-1, -1], [-0.25, 0]],
  black: [[-1, 0.8], [1, 0.8], [0, -1]],
  white: [[-1, 0.8], [1, 0.8], [0, -1]],
};
