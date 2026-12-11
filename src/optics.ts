import * as T from "three";
// World-space distance from the orthographic target, including the tallest stack.
export const focusBand = (zoom: number) => T.MathUtils.lerp(3.75, 1.32, zoom);
import { createPost } from "../vendor/pt/post.js";
import { CONFIG } from "../vendor/pt/config.js";
export function lens(
  renderer: T.WebGLRenderer,
  board: { scene: T.Scene; camera: T.Camera; focus: T.Vector3 },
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
      CONFIG.dof.focusBand = focusBand(zoom) * 0.2;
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
