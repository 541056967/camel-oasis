import * as T from "three";
import type { Race } from "./race";

export const cardDuration = 0.38;
export const remoteCardDuration = 1.45;
export function cardProgress(time: number, duration = cardDuration) {
  const u = Math.max(0, Math.min(1, time / duration));
  return 1 - (1 - u) ** 2;
}
export function showingCards(r?: Race) {
  return (
    !!r &&
    (["ticket", "tile", "side", "winner", "loser"].includes(r.menu) ||
      !!r.pickup ||
      !!r.sealing)
  );
}

type Pose = { x: number; y: number; angle: number; scale: number };
export class CardLayer {
  private faces = new Map<string, HTMLCanvasElement>();
  private map = new T.Texture();
  private plane = new T.Mesh(
    new T.PlaneGeometry(1, 1),
    new T.MeshBasicMaterial({
      map: this.map,
      transparent: true,
      depthTest: false,
      depthWrite: false,
    }),
  );
  private animate?: (time: number) => void;
  constructor(
    private surface: () => HTMLCanvasElement,
    hud: T.Scene,
  ) {
    this.map.colorSpace = T.SRGBColorSpace;
    this.map.generateMipmaps = false;
    this.map.minFilter = T.LinearFilter;
    this.plane.renderOrder = 1;
    this.plane.visible = false;
    hud.add(this.plane);
  }
  face(
    key: string,
    w: number,
    h: number,
    paint: (ctx: CanvasRenderingContext2D) => void,
  ) {
    const existing = this.faces.get(key);
    if (existing) return existing;
    const canvas = this.surface();
    canvas.width = w * 2;
    canvas.height = h * 2;
    const ctx = canvas.getContext("2d")!;
    ctx.setTransform(2, 0, 0, 2, w, h);
    paint(ctx);
    this.faces.set(key, canvas);
    return canvas;
  }
  fly(
    canvas: HTMLCanvasElement,
    W: number,
    H: number,
    pose: (time: number) => Pose,
  ) {
    if (this.map.image !== canvas) {
      this.map.dispose();
      this.map.image = canvas;
      this.map.needsUpdate = true;
    }
    this.plane.visible = true;
    this.animate = (time) => {
      const { x, y, angle, scale } = pose(time);
      this.plane.position.set((2 * x) / W - 1, 1 - (2 * y) / H, -1);
      // Rotate in screen coordinates before mapping into the HUD's square frustum.
      this.plane.matrixAutoUpdate = false;
      const a = Math.cos(angle) * scale,
        b = Math.sin(angle) * scale;
      this.plane.matrix.set(
        (a * canvas.width) / W,
        (b * canvas.height) / W,
        0,
        this.plane.position.x,
        (-b * canvas.width) / H,
        (a * canvas.height) / H,
        0,
        this.plane.position.y,
        0,
        0,
        1,
        -1,
        0,
        0,
        0,
        1,
      );

      this.plane.matrixWorldNeedsUpdate = true;
    };
  }
  update(time: number) {
    this.animate?.(time);
  }
  reset() {
    this.animate = undefined;
    this.plane.visible = false;
  }
}
