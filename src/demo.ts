import { footContact } from "./walk";
import type { Cue } from "./audio";
export function smooth(x: number) {
  const a = Math.min(1, Math.max(0, x));
  return a * a * (3 - 2 * a);
}
export class Demo {
  t = 0;
  paused = false;
  running = false;
  start() {
    if (!this.running) {
      this.t = 0;
      this.running = true;
    }
  }
  reset() {
    this.t = 0;
    this.running = false;
  }
  tick(dt: number, sound?: (cue: Cue) => void) {
    if (this.running && !this.paused) {
      const previous = this.pose()[0];
      this.t = Math.min(6.6, this.t + dt);
      this.running = this.t < 6.6;
      const at = this.pose()[0];
      const from = at <= 2 ? 0 : 2;
      const next = footContact(from, at);
      if (next !== footContact(from, Math.max(from, previous)))
        sound?.(next % 2 ? "step-a" : "step-b");
    }
  }
  pose() {
    const a = smooth((this.t - 0.9) / 1.7),
      b = smooth((this.t - 3.7) / 1.4);
    return [
      2 * a + b,
      smooth((a - 0.55) / 0.4) * (1 - smooth(b / 0.6)),
      0.12 * Math.sin(Math.PI * smooth((a - 0.58) / 0.42)) +
        0.15 * Math.sin(Math.PI * smooth(b / 0.65)),
    ].map((n) => (Math.abs(n) < 1e-8 ? 0 : n));
  }
}
