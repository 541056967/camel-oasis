import type { Texture, MeshLambertMaterial } from "three";
export function createMaterials(o: {
  quality: string;
  surface?: () => HTMLCanvasElement;
}): {
  pcss: boolean;
  paper(o: { color: string; variant: string }): MeshLambertMaterial;
  setTextures(t: { card: Texture; cardNormal: Texture }): void;
  fibreSource: string;
  dispose(): void;
};
export function makeProceduralFibre(
  size: number,
  anisotropy: number,
): import("three").DataTexture;
