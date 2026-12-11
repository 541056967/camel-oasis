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
  blue: "#197dc2",
  red: "#d94236",
  green: "#229457",
  yellow: "#ed9616",
  purple: "#8751b0",
  black: "#373341",
  white: "#fff6da",
};
