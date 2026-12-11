// Adapted from xikhar/papertrails src/render/materials.js (MIT, see PaperTrails-LICENSE)
import * as THREE from 'three'
function mulberry32(a){return ()=>{let t=a+=0x6D2B79F5;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296}}
// ---------------------------------------------------------------------------------------------
function smooth(t) { return t * t * (3 - 2 * t); }

function addValueNoise(out, N, cells, amp, rng) {
  const g = new Float32Array(cells * cells);
  for (let i = 0; i < g.length; i++) g[i] = rng() - 0.5;
  for (let y = 0; y < N; y++) {
    const fy = (y / N) * cells;
    const iy = Math.floor(fy);
    const ty = smooth(fy - iy);
    const y0 = (iy % cells) * cells;
    const y1 = ((iy + 1) % cells) * cells;
    for (let x = 0; x < N; x++) {
      const fx = (x / N) * cells;
      const ix = Math.floor(fx);
      const tx = smooth(fx - ix);
      const x0 = ix % cells;
      const x1 = (ix + 1) % cells;
      const a = g[y0 + x0] + (g[y0 + x1] - g[y0 + x0]) * tx;
      const b = g[y1 + x0] + (g[y1 + x1] - g[y1 + x0]) * tx;
      out[y * N + x] += amp * (a + (b - a) * ty);
    }
  }
}

/** Tileable Worley F1 "pebbles": the embossed tooth of heavy handmade paper. */
function addPebbles(out, N, cells, amp, rng) {
  const px = new Float32Array(cells * cells);
  const py = new Float32Array(cells * cells);
  const ph = new Float32Array(cells * cells);
  for (let i = 0; i < px.length; i++) { px[i] = rng(); py[i] = rng(); ph[i] = 0.6 + rng() * 0.4; }
  for (let y = 0; y < N; y++) {
    const fy = (y / N) * cells;
    const cy = Math.floor(fy);
    for (let x = 0; x < N; x++) {
      const fx = (x / N) * cells;
      const cx = Math.floor(fx);
      let best = 9;
      let bh = 1;
      for (let j = -1; j <= 1; j++) {
        const yy = (cy + j + cells) % cells;
        for (let i = -1; i <= 1; i++) {
          const xx = (cx + i + cells) % cells;
          const k = yy * cells + xx;
          const dx = cx + i + px[k] - fx;
          const dy = cy + j + py[k] - fy;
          const d = dx * dx + dy * dy;
          if (d < best) { best = d; bh = ph[k]; }
        }
      }
      const d = Math.min(1, Math.sqrt(best) / 0.75);
      out[y * N + x] += amp * ((1 - d * d) * bh - 0.45);
    }
  }
}

function addFibres(out, N, count, amp, rng) {
  for (let f = 0; f < count; f++) {
    let x = rng() * N;
    let y = rng() * N;
    let a = rng() * Math.PI * 2;
    const len = 10 + rng() * 46;
    const curve = (rng() - 0.5) * 0.12;
    const s = (rng() < 0.72 ? 1 : -0.8) * amp * (0.5 + rng() * 0.7);
    for (let i = 0; i < len; i++) {
      const t = i / len;
      const w = s * Math.sin(Math.PI * t);
      const ix = Math.floor(x);
      const iy = Math.floor(y);
      const fx = x - ix;
      const fy = y - iy;
      const x0 = ((ix % N) + N) % N;
      const y0 = ((iy % N) + N) % N;
      const x1 = (x0 + 1) % N;
      const y1 = (y0 + 1) % N;
      out[y0 * N + x0] += w * (1 - fx) * (1 - fy);
      out[y0 * N + x1] += w * fx * (1 - fy);
      out[y1 * N + x0] += w * (1 - fx) * fy;
      out[y1 * N + x1] += w * fx * fy;
      x += Math.cos(a);
      y += Math.sin(a);
      a += curve;
    }
  }
}

function normalise(a) {
  let m = 0;
  for (let i = 0; i < a.length; i++) m += a[i];
  m /= a.length;
  let v = 0;
  for (let i = 0; i < a.length; i++) { a[i] -= m; v += a[i] * a[i]; }
  const s = 1 / Math.sqrt(v / a.length + 1e-12);
  for (let i = 0; i < a.length; i++) a[i] *= s;
  return a;
}

function makeCloud(N, rng) {
  const c = new Float32Array(N * N);
  addValueNoise(c, N, 9, 1.0, rng);
  addValueNoise(c, N, 17, 0.7, rng);
  addValueNoise(c, N, 36, 0.35, rng);
  return normalise(c);
}

function packToTexture(N, height, tooth, cloud, normalStrength, anisotropy) {
  const data = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++) {
    const yu = ((y + N - 1) % N) * N;
    const yd = ((y + 1) % N) * N;
    for (let x = 0; x < N; x++) {
      const i = y * N + x;
      const dx = (height[y * N + ((x + 1) % N)] - height[y * N + ((x + N - 1) % N)]) * normalStrength;
      const dy = (height[yd + x] - height[yu + x]) * normalStrength;
      const il = 1 / Math.sqrt(dx * dx + dy * dy + 1);
      data[i * 4] = Math.max(0, Math.min(255, Math.round((-dx * il * 0.5 + 0.5) * 255)));
      data[i * 4 + 1] = Math.max(0, Math.min(255, Math.round((-dy * il * 0.5 + 0.5) * 255)));
      data[i * 4 + 2] = Math.max(0, Math.min(255, Math.round((0.5 + tooth[i] * 0.16) * 255)));
      data[i * 4 + 3] = Math.max(0, Math.min(255, Math.round((0.5 + cloud[i] * 0.16) * 255)));
    }
  }
  return finishTexture(new THREE.DataTexture(data, N, N, THREE.RGBAFormat, THREE.UnsignedByteType), anisotropy);
}

function finishTexture(tex, anisotropy) {
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = anisotropy;
  tex.colorSpace = THREE.NoColorSpace;
  tex.flipY = false;
  tex.name = 'paper-fibre-packed';
  tex.needsUpdate = true;
  return tex;
}

export function makeProceduralFibre(N, anisotropy) {
  const rng = mulberry32(0x51f1b2e);
  const h = new Float32Array(N * N);
  addPebbles(h, N, 96, 0.8, rng);
  addPebbles(h, N, 190, 0.5, rng);
  addValueNoise(h, N, 170, 0.5, rng);
  addValueNoise(h, N, 256, 0.4, rng);
  addFibres(h, N, 2600, 0.7, rng);
  normalise(h);
  const cloud = makeCloud(N, rng);
  return packToTexture(N, h, h, cloud, 0.24, anisotropy);
}

