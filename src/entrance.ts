import { CatmullRomCurve3, Vector3 } from "three";
import { smooth } from "./demo";
import type { Game, Camel } from "./rules/index";
import { stride } from "./walk";

export const pen = { halfWidth: 3.15, front: 4.98, back: 7.28, gate: 1.05 };
export const entranceDuration = 6.3;
const point = (x: number, z: number) => new Vector3(x, 0, z);

export class Entrance {
  time = 0;
  private routes = new Map<
    Camel,
    {
      curve: CatmullRomCurve3;
      start: number;
      end: number;
      yaw: number;
      mirrored: boolean;
    }
  >();
  constructor(track: Game["track"]) {
    const seats = Object.entries(track)
      .flatMap(([space, row]) =>
        row.map((camel, tier) => ({ camel, tier, space: Number(space) })),
      )
      .sort((a, b) => a.tier - b.tier || a.space - b.space);
    seats.forEach(({ camel, space }, i) => {
      const index = space - 1,
        a = (index * Math.PI) / 8;
      const lane = i % 4,
        row = Math.floor(i / 4);
      const x = (lane - (row ? 1 : 1.5)) * 1.42,
        z = 5.58 + row * 0.94;
      const gateX = x * 0.19;
      const target = point(6.35 * Math.sin(a), 3.72 * Math.cos(a));
      const curve = new CatmullRomCurve3([
        point(x, z),
        point(gateX, pen.front + 0.15),
        point(gateX, 4.67),
        point(target.x * 0.62, 4.29 + (target.z - 3.72) * 0.55),
        target,
      ]);
      this.routes.set(camel, {
        curve,
        start: 0.34 + i * 0.36,
        end: 3.26 + i * 0.46,
        yaw: Math.atan2(2.55 * Math.sin(a), 6.35 * Math.cos(a)),
        mirrored: camel === "white" || camel === "black",
      });
    });
  }
  pose(camel: Camel) {
    const { curve, start, end, yaw, mirrored } = this.routes.get(camel)!;
    const u = smooth((this.time - start) / (end - start));
    const p = curve.getPointAt(u),
      v = curve.getTangentAt(u);
    const facing = Math.atan2(-v.z, v.x) + (mirrored ? Math.PI : 0);
    const settle = smooth((u - 0.77) / 0.23);
    const delta = Math.atan2(Math.sin(yaw - facing), Math.cos(yaw - facing));
    return {
      x: p.x,
      z: p.z,
      yaw: facing + delta * settle,
      settle,
      gait: stride(
        (u * curve.getLength()) / 0.92,
        1,
        Math.min(1, u * 12, (1 - u) * 12),
      ),
    };
  }
}
