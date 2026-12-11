import * as T from "three";
import { makeProceduralFibre } from "../vendor/pt/materials.js";
// Unpack the reference's tangent normals separately so the alpha channel
// contributes pulp mottling instead of material opacity.
export function paperMaps(size = 384) {
  const normal = makeProceduralFibre(size, 2);
  const data = normal.image.data as Uint8Array;
  const ink = new Uint8Array(data.length);
  for (let i = 0; i < data.length; i += 4) {
    const tone = Math.min(
      255,
      Math.max(
        0,
        233 + (data[i + 2] - 128) * 0.37 + (data[i + 3] - 128) * 0.21,
      ),
    );
    ink.fill(tone, i, i + 3);
    ink[i + 3] = 255;
    data[i + 2] = 255;
    data[i + 3] = 255;
  }
  const map = new T.DataTexture(ink, size, size);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.generateMipmaps = true;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.magFilter = T.LinearFilter;
  map.needsUpdate = true;
  return { map, normal };
}
export async function originals(create: () => HTMLImageElement) {
  const images = await Promise.all(
    [
      "card_albedo.png",
      "card_normal.jpg",
      "stock/page_albedo.png",
      "stock/page_normal.jpg",
    ].map(
      (path) =>
        new Promise<T.Texture>((resolve, reject) => {
          const img = create();
          img.onload = () => {
            const t = new T.Texture(img);
            t.wrapS = t.wrapT = T.RepeatWrapping;
            t.anisotropy = 2;
            t.needsUpdate = true;
            resolve(t);
          };
          img.onerror = () => reject(Error("贴图读取失败 " + path));
          img.src = path;
        }),
    ),
  );
  const [map, normal, page, pageNormal] = images;
  map.repeat.setScalar(0.46);
  normal.repeat.copy(map.repeat);
  pageNormal.repeat.set(4, 3);
  return { map, normal, page, pageNormal };
}
export type Stock = Awaited<ReturnType<typeof originals>>;
