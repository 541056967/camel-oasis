import type { Scene, Camera, Vector3, WebGLRenderer } from "three";
export function createPost(o: {
  renderer: WebGLRenderer;
  scene: Scene;
  camera: Camera;
  quality: string;
}): {
  setFocus(point: Vector3): void;
  render(dt: number): void;
  dispose(): void;
};
