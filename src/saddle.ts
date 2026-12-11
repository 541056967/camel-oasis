import { smooth } from "./demo";
export const seatPitch = 0.71;
// The receiving fold opens first and releases after the rider has lifted.
export function foldState(t: number) {
  const held = (inAt: number, outAt: number, d: number) =>
    smooth((t - inAt) / d) * (1 - smooth((t - outAt) / d));
  return [held(2.06, 4.15, 0.42), held(1.92, 4.2, 0.42)];
}
