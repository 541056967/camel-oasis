import * as T from "three";
import { createPost } from "../vendor/pt/post.js";
import { CONFIG } from "../vendor/pt/config.js";
// Project the folded heads onto the camera's vertical and depth axes.
// Reserve more room on the left for the score slip. No camera shift on a normal stack.
export function stackFraming(
  positions: readonly T.Vector3[],
  aim: T.Vector3,
  pitch: number,
  half: number,
  follow?: { x: number; z: number; zoom: number },
) {
  const sin = Math.sin(pitch), cos = Math.cos(pitch);
  let extra = 0, depth = 0;
  for (const p of positions) {
    const dy = p.y + 1.5 - aim.y, dz = p.z - aim.z;
    // During a close-up let pieces away from the moving group leave the focal plane.
    const away = follow
      ? Math.max(0, Math.hypot(p.x - follow.x, p.z - follow.z) - 1.5) * follow.zoom
      : 0;
    const left = T.MathUtils.smoothstep((aim.x - p.x) / half, 0.16, 0.4);
    const ceiling = T.MathUtils.lerp(0.87, 0.54, left);
    // Widen as we pan so the near bend stays above the bottom row of actions.
    const over = dy * cos - dz * sin - away - ceiling * half;
    extra = Math.max(extra, over / (ceiling + 0.6));
    depth = Math.max(depth, dy * sin + dz * cos + 0.23 - away);
  }
  return { half: half + extra, pan: 0.6 * extra, depth };
}

export const focusBand = (zoom: number, nearest = 0) =>
  Math.max(T.MathUtils.lerp(3.75, 1.32, zoom), nearest);

export function lens(
  renderer: T.WebGLRenderer,
  board: { scene: T.Scene; camera: T.Camera; focus: T.Vector3; nearest: number },
) {
  let post: ReturnType<typeof createPost> | undefined;
  return {
    resize(low: boolean) {
      if (low) {
        post?.dispose();
        post = undefined;
      }
    },
    draw(dt: number, zoom: number) {
      post ??= createPost({
        renderer,
        scene: board.scene,
        camera: board.camera,
        quality: "med",
      });
      CONFIG.dof.focusBand = focusBand(zoom, board.nearest) * 0.2;
      post.setFocus(board.focus);
      renderer.info.autoReset = false;
      renderer.info.reset();
      try {
        post.render(dt);
        return renderer.info.render.calls;
      } finally {
        renderer.info.autoReset = true;
      }
    },
  };
}
