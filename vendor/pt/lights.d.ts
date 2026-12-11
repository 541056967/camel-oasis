import type { Scene, Camera, Vector3 } from "three";
export function createLights(o: { scene: Scene; quality: string }): {
  update(dt: number, traveller: { position: Vector3 }, camera: Camera): void;
};
