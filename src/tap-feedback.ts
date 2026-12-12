import * as T from "three";
import type { Surface } from "./world";

// One reusable stamp sits above both the HUD and animated card layer.
export function tapFeedback(surface: Surface, hud: T.Scene) {
  const sheet = surface();
  sheet.width = sheet.height = 144;
  const g = sheet.getContext("2d")!;
  g.translate(72, 72);
  for (let i = 0; i < 8; i++) {
    g.rotate(Math.PI / 4);
    const tip = i % 2 ? 52 : 65;
    g.beginPath();
    g.moveTo(29, 0);
    g.lineTo(45, -5);
    g.lineTo(tip, 1);
    g.lineTo(44, 5);
    g.closePath();
    g.fillStyle = "#fff4c8";
    g.strokeStyle = "#83512b";
    g.lineWidth = 2;
    g.stroke();
    g.fill();
    g.beginPath();
    g.moveTo(29, 0);
    g.lineTo(tip, 1);
    g.lineTo(44, 5);
    g.fillStyle = "#e0a049";
    g.fill();
  }
  const map = new T.CanvasTexture(sheet);
  map.colorSpace = T.SRGBColorSpace;
  const stamp = new T.Mesh(
    new T.PlaneGeometry(1, 1),
    new T.MeshBasicMaterial({
      map,
      transparent: true,
      depthTest: false,
      depthWrite: false,
    }),
  );
  stamp.renderOrder = 10;
  stamp.visible = false;
  hud.add(stamp);
  let start = 0;
  return {
    show(x: number, y: number, width: number, height: number) {
      stamp.position.set((2 * x) / width - 1, 1 - (2 * y) / height, -0.5);
      stamp.visible = true;
      start = Date.now();
    },
    update(now: number, width: number, height: number) {
      if (!stamp.visible) return;
      const t = Math.max(0, (now - start) / 230);
      if (t >= 1) {
        stamp.visible = false;
        return;
      }
      const diameter =
        (24 + 42 * (1 - (1 - t) ** 3)) * Math.min(width / 860, height / 460);
      stamp.scale.set((2 * diameter) / width, (2 * diameter) / height, 1);
      stamp.material.opacity = 1 - t * t;
    },
    clear() {
      stamp.visible = false;
    },
  };
}
