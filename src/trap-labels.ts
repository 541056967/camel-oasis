import { numberSide } from "./print";
import type { Race } from "./race";

// Half extents in the same logical pixels as the HUD.
type Box = { x: number; y: number; w: number; h: number; fixed?: boolean };
const clamp = (v: number, lo: number, hi: number) =>
  Math.max(lo, Math.min(hi, v));

// Draw after depth of field so every owner stays readable at the far bend.
export function drawTrapLabels(
  g: CanvasRenderingContext2D,
  race: Race,
  project: (i: number, side?: number) => number[],
  left: number,
  right: number,
  height: number,
) {
  const state = race.moving && race.state.lastMove ? race.before : race.state;
  if (!state.tiles.length) return;

  // Sample the projected lane width again as the camera zooms. The silhouette
  // includes the folded neck and the sideways offset of each rider.
  const lane = Math.abs(project(4, 1)[0] - project(4)[0]);
  const blocked: Box[] = [{ x: left + 142, y: 55, w: 143, h: 43, fixed: true }];
  for (const row of Object.values(state.track)) {
    for (const camel of row) {
      const [t, tier, , , lift] = race.pose(camel);
      const [x, y] = project(t);
      const top = y - lane * (1.55 + tier * 0.82 + lift);
      const bottom = y + lane * 0.48;
      blocked.push({
        x: x - tier * lane * 0.18,
        y: (top + bottom) / 2,
        w: lane * 1.1,
        h: (bottom - top) / 2,
      });
    }
  }
  const tagW = lane * 0.35,
    tagH = lane * 0.28;
  for (let i = 0; i < 16; i++) {
    const [x, y] = project(i, numberSide(i));
    blocked.push({ x, y, w: tagW, h: tagH });
  }
  for (const tile of state.tiles) {
    const [x, y] = project(tile.space - 1);
    blocked.push({ x, y, w: lane * 0.8, h: lane * 0.65 });
  }

  g.save();
  g.textBaseline = "middle";
  g.textAlign = "center";
  g.font = "bold 14px sans-serif";
  const messageWidth = Math.max(170, g.measureText(race.message).width + 10);
  blocked.push({
    x: left + messageWidth / 2,
    y: height - 78,
    w: messageWidth / 2,
    h: 10,
    fixed: true,
  });
  for (const tile of state.tiles) {
    const index = tile.space - 1;
    const [cx, cy] = project(index);
    if (cx < left - 12 || cx > right + 12 || cy < 0 || cy > height) continue;
    const name = race.displayName(tile.owner);
    const duplicate = state.players.some(
      (_, i) => i !== tile.owner && race.displayName(i) === name,
    );
    const title = duplicate ? name + "·" + (tile.owner + 1) : name;
    const half =
      (Math.min(101, Math.ceil(g.measureText(title).width)) + 66) / 2;

    // Try short lateral shifts as well as vertical ones before crossing the track.
    let x = 0,
      y = 0,
      edgeX = 0,
      edgeY = 0,
      best = Infinity;
    for (const side of [1, -1]) {
      const [ax, ay] = project(index, side * 0.98);
      const length = Math.hypot(ax - cx, ay - cy) || 1;
      const ux = (ax - cx) / length,
        uy = (ay - cy) / length;
      // The leader starts just beyond the printed number, even on diagonal bends.
      const gap =
        side * numberSide(index) > 0
          ? Math.min(
              (tagW + 3) / Math.abs(ux || 0.0001),
              (tagH + 3) / Math.abs(uy || 0.0001),
            )
          : 0;
      const ox = ax + gap * ux,
        oy = ay + gap * uy;
      const idealX = ox + ux * (half + 7);
      const idealY = oy + uy * 18;
      const x0 = clamp(idealX, left + half, right - half);
      const y0 = clamp(idealY, 71, height - 85);
      const consider = (px: number, py: number) => {
        if (
          px < left + half ||
          px > right - half ||
          py < 71 ||
          py > height - 85
        )
          return;
        let cost =
          Math.abs(px - idealX) + Math.abs(py - idealY) + (side < 0 ? 35 : 0);
        if (cost >= best) return;
        for (const b of blocked) {
          if (
            Math.abs(py - b.y) < b.h + 14 &&
            Math.abs(px - b.x) < half + b.w + 3
          ) {
            cost += b.fixed ? 100_000 : 1_000;
            if (cost >= best) return;
          }
        }
        x = px;
        y = py;
        best = cost;
        edgeX = ox;
        edgeY = oy;
      };
      consider(x0, y0);
      if (best <= 35) break;
      for (const b of blocked) {
        if (Math.abs(y0 - b.y) < b.h + 14) {
          consider(b.x - b.w - half - 4, y0);
          consider(b.x + b.w + half + 4, y0);
        }
        if (Math.abs(x0 - b.x) < half + b.w + 3) {
          consider(x0, b.y - b.h - 15);
          consider(x0, b.y + b.h + 15);
        }
      }
    }
    blocked.push({ x, y, w: half, h: 12, fixed: true });
    const color = tile.step > 0 ? "#175b49" : "#963821";
    const endX = clamp(edgeX, x - half + 4, x + half - 4);
    const endY = clamp(edgeY, y - 10, y + 9);
    // When there is no nearby slot, the printed space number identifies the tile.
    if (Math.hypot(endX - edgeX, endY - edgeY) < 48) {
      g.beginPath();
      g.moveTo(edgeX, edgeY);
      g.lineTo(endX, endY);
      g.strokeStyle = "#fff1cf";
      g.lineWidth = 3;
      g.stroke();
      g.strokeStyle = color;
      g.lineWidth = 1.5;
      g.stroke();
    }
    g.fillStyle = "#5d39277a";
    g.fillRect(x - half + 1, y - 10, half * 2, 23);
    g.fillStyle = color;
    g.fillRect(x - half, y - 12, half * 2, 23);
    g.fillStyle = "#fff1cf";
    g.fillRect(x - half + 24, y - 11, half * 2 - 52, 21);
    g.fillStyle = "#392517";
    g.fillText(title, x - 2, y, half * 2 - 60);
    g.fillStyle = "#fff9e2";
    g.fillText(String(tile.space), x - half + 12, y);
    g.fillText(tile.step > 0 ? "+1" : "−1", x + half - 14, y);
  }
  g.restore();
}
