import type { Race } from "./race";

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
  const placed: { x: number; y: number; half: number }[] = [];
  g.save();
  g.textBaseline = "middle";
  g.textAlign = "center";
  for (const tile of state.tiles) {
    const index = tile.space - 1;
    const [cx, cy] = project(index);
    if (cx < left - 12 || cx > right + 12 || cy < 0 || cy > height) continue;
    const [outerX, outerY] = project(index, 1);
    const name = race.displayName(tile.owner);
    const duplicate = state.players.some(
      (_, i) => i !== tile.owner && race.displayName(i) === name,
    );
    const title = duplicate ? name + "·" + (tile.owner + 1) : name;
    g.font = "bold 14px sans-serif";
    const half =
      (Math.min(101, Math.ceil(g.measureText(title).width)) + 42) / 2;
    const x = Math.max(
      left + half,
      Math.min(right - half, cx + (outerX - cx) * 0.8),
    );
    const minY = x - half < left + 286 ? 111 : 71;
    const maxY = height - 103;
    const preferred =
      cy + (outerY >= cy ? 1 : -1) * Math.max(35, Math.abs(outerY - cy) + 12);
    const candidates = [
      preferred,
      2 * cy - preferred,
      preferred - 27,
      preferred + 27,
    ];
    const y =
      candidates.find(
        (v) =>
          v >= minY &&
          v <= maxY &&
          !placed.some(
            (p) =>
              Math.abs(p.x - x) < half + p.half + 3 && Math.abs(p.y - v) < 26,
          ),
      ) ?? Math.max(minY, Math.min(maxY, preferred));
    placed.push({ x, y, half });
    const color = tile.step > 0 ? "#175b49" : "#963821";
    const dir = Math.sign(y - cy);
    g.beginPath();
    g.moveTo(x - 5, y - dir * 10);
    g.lineTo(cx + (x - cx) * 0.42, y - dir * 18);
    g.lineTo(x + 5, y - dir * 10);
    g.fillStyle = color;
    g.fill();
    g.fillStyle = "#5d39277a";
    g.fillRect(x - half + 1, y - 10, half * 2, 23);
    g.fillStyle = color;
    g.fillRect(x - half, y - 12, half * 2, 23);
    g.fillStyle = "#fff1cf";
    g.fillRect(x - half + 1, y - 11, half * 2 - 29, 21);
    g.fillStyle = "#392517";
    g.fillText(title, x - 14, y, half * 2 - 36);
    g.fillStyle = "#fff9e2";
    g.fillText(tile.step > 0 ? "+1" : "−1", x + half - 14, y);
  }
  g.restore();
}
