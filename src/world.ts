import { cardDuration } from "./card-layer";
import { createWildlife } from "./wildlife";
import { Entrance, pen, entranceDuration } from "./entrance";
import { trapModels, trapPhase } from "./traps";
import { footContact, walk } from "./walk";
import { Race, order } from "./race";
import {
  idleMotion,
  launchAnticipation,
  motionFlags,
  settleCushion,
  stackDamping,
} from "./motion";
import { camelMeshColors } from "./theme";
import { addPrints, palms, numberSide } from "./print";
import { stackFraming } from "./optics";
import type { Stock } from "./paper";
import { foldState, seatPitch } from "./saddle";
import { createMaterials } from "../vendor/pt/materials.js";
import { createLights } from "../vendor/pt/lights.js";
import {
  Paper,
  camel,
  camelEyeBase,
  palm,
  pyramid,
  dune,
  cactus,
  agave,
} from "./folds";

import * as T from "three";
import { Demo, smooth } from "./demo";
export type Surface = () => HTMLCanvasElement;
export function texture(c: HTMLCanvasElement) {
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.generateMipmaps = false;
  t.minFilter = T.LinearFilter;
  return t;
}
const angle = Math.PI / 8;
// The ground print, moving inlay and hit-test projection share the same ellipse.
const place = (i: number, side = 0): [number, number] => [
  (6.35 + 0.85 * side) * Math.sin(i * angle),
  (3.72 + 0.79 * side) * Math.cos(i * angle),
];

function printTrack(ctx: CanvasRenderingContext2D) {
  // A dark cut edge under the ivory stock. Leave the inner sand unpainted.
  function band(outer: number, inner: number, color: string, drop = 0) {
    ctx.beginPath();
    for (const side of [outer, inner]) {
      for (let k = 0; k <= 256; k++) {
        const [x, z] = place((side === outer ? k : -k) / 16, side);
        ctx.lineTo(x, z + drop);
      }
    }
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  }
  band(1.15, -1.1, "#a96442", 0.105);
  band(1.135, -1.08, "#ffeac1");
  ctx.lineJoin = "round";
  for (let i = 0; i < 16; i++) {
    ctx.beginPath();
    for (const side of [1, -1])
      for (let j = -8; j <= 8; j++)
        ctx.lineTo(...place(i + 0.059 * j * side, side));
    ctx.closePath();
    ctx.fillStyle = i === 15 ? "#bc4e35" : i % 2 ? "#d89862" : "#e5b77d";
    ctx.fill();
    ctx.strokeStyle = "#fff4d6";
    ctx.lineWidth = 0.035;
    ctx.stroke();

    // Paired stamped chevrons show the racing direction on all four bends.
    if (i % 4 === 1) {
      ctx.save();
      ctx.translate(...place(i));
      ctx.rotate(Math.atan2(-3.72 * Math.sin(i * angle), 6.35 * Math.cos(i * angle)));
      ctx.fillStyle = "#fff0c9";
      for (const a of [-0.22, 0.02]) {
        ctx.beginPath();
        ctx.moveTo(a, -0.2);
        ctx.lineTo(a + 0.25, 0);
        ctx.lineTo(a, 0.2);
        ctx.lineTo(a + 0.09, 0);
        ctx.fill();
      }
      ctx.restore();
    }
  }
  for (const side of [-0.82, 0.84]) {
    ctx.strokeStyle = "#fff0cc";
    ctx.lineWidth = 0.028;
    for (let j = 0; j < 128; j++) {
      ctx.beginPath();
      ctx.moveTo(...place(j / 8, side));
      ctx.lineTo(...place(j / 8 + 0.061, side));
      ctx.stroke();
    }
  }
  // A chequered strip on the seam between 16 and 1. Nothing raised in the lane.
  for (let row = 0; row < 10; row++) {
    const side = row * 0.2 - 1;
    for (let col = 0; col < 2; col++) {
      const t = -0.5 + (col - 1) * 0.065;
      ctx.beginPath();
      ctx.moveTo(...place(t, side));
      ctx.lineTo(...place(t + 0.065, side));
      ctx.lineTo(...place(t + 0.065, side + 0.2));
      ctx.lineTo(...place(t, side + 0.2));
      ctx.fillStyle = (col + row) % 2 ? "#44312a" : "#fff7db";
      ctx.fill();
    }
  }

  // Number tabs sit on the visible seam, clear of the centre of each tile.
  // Stretch vertically to compensate for the oblique view of the ground.
  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "bold 34px sans-serif";
  for (let i = 0; i < 16; i++) {
    ctx.save();
    ctx.translate(...place(i, numberSide(i)));
    ctx.scale(0.01, 0.0136);
    const w = i < 9 ? 23 : 29;
    ctx.beginPath();
    ctx.moveTo(-w, -15);
    ctx.lineTo(-w + 8, -23);
    ctx.lineTo(w - 8, -23);
    ctx.lineTo(w, -15);
    ctx.lineTo(w, 15);
    ctx.lineTo(w - 8, 23);
    ctx.lineTo(-w + 8, 23);
    ctx.lineTo(-w, 15);
    ctx.closePath();
    const milestone = i % 4 === 3;
    ctx.strokeStyle = "#ad6c43";
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.fillStyle = i === 15 ? "#9f3524" : milestone ? "#76462f" : "#ffedc3";
    ctx.fill();
    ctx.fillStyle = milestone ? "#fff8da" : "#542c22";
    ctx.fillText(String(i + 1), 0, 2);
    ctx.restore();
  }
  ctx.restore();
}

// Pre-bake all sixteen highlights into a single draw range, with no per-frame uploads.
function trackHighlight() {
  const points: number[] = [];
  const steps = 16;
  for (let i = 0; i < 16; i++) {
    for (let j = 0; j <= steps; j++) {
      const a = i + (j / steps - 0.5) * 0.94;
      for (const side of [-0.98, 0.98]) {
        const [x, z] = place(a, side);
        points.push(x, 0.014, z);
      }
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  const indices: number[] = [];
  for (let i = 0; i < 16; i++)
    for (let j = 0; j < steps; j++) {
      const k = 2 * (i * (steps + 1) + j);
      indices.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
    }
  geometry.setIndex(indices);
  const material = new T.MeshBasicMaterial({
    color: "#fff0a1", transparent: true, depthWrite: false, side: T.DoubleSide,
  });
  material.forceSinglePass = true;
  const mesh = new T.Mesh(geometry, material);
  mesh.visible = false;
  const count = steps * 6;
  return {
    mesh,
    update(t: number, strength: number) {
      mesh.visible = strength > 0;
      if (!mesh.visible) return;
      geometry.setDrawRange(((Math.round(t) + 16) % 16) * count, count);
      material.opacity = 0.4 * strength;
    },
  };
}
export function world(surface: Surface, stock?: Stock) {
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera();
  const materials = createMaterials({ quality: "med", surface });
  if (stock) {
    stock.map.userData.repeat = 2;
    materials.setTextures({ card: stock.map, cardNormal: stock.normal });
    if (materials.fibreSource !== "assets")
      console.warn("纸张贴图解包失败，已使用备用纤维");
  }
  const rig = createLights({ scene, quality: "med" });
  const focus = new T.Vector3(),
    subject = { position: focus };
  const frond = palm(),
    monument = pyramid();
  function mesh(
    parent: T.Object3D,
    geo: T.BufferGeometry,
    color: string,
    x: number,
    y: number,
    z: number,
  ) {
    const obj = new T.Mesh(
      geo,
      materials.paper({
        color,
        variant: parent === scene ? "land" : "traveller",
      }),
    );
    obj.receiveShadow = true;
    obj.castShadow = true;
    obj.position.set(x, y, z);
    parent.add(obj);
    return obj;
  }
  const ground = surface();
  ground.width = 2048;
  ground.height = 1536;
  const ctx = ground.getContext("2d")!;
  ctx.scale(64, 64);
  ctx.translate(16, 12);
  ctx.fillStyle = "#efd3a5";
  ctx.fillRect(-16, -12, 32, 24);
  let seed = 567;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let n = 0; n < 150; n++) {
    const x = random() * 32 - 16,
      z = random() * 24 - 12;
    if (Math.hypot(x / 8, z / 5.6) < 1) continue;
    ctx.fillStyle = "#deb881";
    ctx.beginPath();
    ctx.moveTo(x - 1, z);
    ctx.quadraticCurveTo(x, z - 0.45, x + 1, z);
    ctx.fill();
  }
  // Printed wind marks and tiny sprigs use the existing ground atlas.
  for (let n = 0; n < 135; n++) {
    const x = random() * 23 - 11.5,
      z = random() * 13 - 6.5;
    const radius = Math.hypot(x / 6.35, z / 3.72);
    if (radius < 1.26 && (radius > 0.71 || Math.abs(x) < 3.25)) continue;
    ctx.save();
    ctx.translate(x, z);
    ctx.rotate(0.38 * Math.sin(z * 2));
    if (n % 4) {
      for (let j = 0; j < 3; j++) {
        const size = 0.16 + random() * 0.56;
        ctx.strokeStyle = j === 1 ? "#b46c3788" : "#fff1c2";
        ctx.lineWidth = 0.022;
        ctx.beginPath();
        ctx.moveTo(-size * 0.35, j * 0.08);
        ctx.quadraticCurveTo(0.04, j * 0.08 - 0.13, size * 0.56, j * 0.08);
        ctx.stroke();
      }
    } else {
      for (let j = -1; j <= 1; j++) {
        ctx.fillStyle = j === 0 ? "#b4753c" : "#d6974a";
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(j * 0.13, -0.2 + 0.07 * Math.abs(j));
        ctx.lineTo(0.055, 0);
        ctx.fill();
      }
    }
    ctx.restore();
  }
  for (let i = 0; i < 23000; i++) {
    ctx.fillStyle = i % 2 ? "#9b57230e" : "#fffce51d";
    ctx.fillRect(random() * 32 - 16, random() * 24 - 12, 0.032, 0.018);
  }
  printTrack(ctx);
  const highlight = trackHighlight();
  scene.add(highlight.mesh);
  const paperFloor = new T.MeshLambertMaterial({
    map: texture(ground),
    normalMap: stock?.pageNormal ?? null,
    normalScale: new T.Vector2(0.52, 0.52),
  });
  if (stock)
    paperFloor.onBeforeCompile = (shader) => {
      shader.uniforms.pulp = { value: stock.page };
      shader.fragmentShader =
        "uniform sampler2D pulp;\n" +
        shader.fragmentShader.replace(
          "#include <map_fragment>",
          `
     #include <map_fragment>
     float coarse=texture2D(pulp,vMapUv*vec2(2.5,1.875)).r;
     float fine=texture2D(pulp,vMapUv.yx*vec2(5.475,7.3)).r;
     diffuseColor.rgb*=mix(1.0, .92*(coarse+fine), .68);
    `,
        );
    };
  addPrints(scene, surface);
  // The middle quad is the original 32 x 24 print. Extend only its sandy
  // margins on wide phones when a tall stack pulls the camera back.
  const floor = new T.PlaneGeometry(96, 72, 3, 3);
  const uv = floor.getAttribute("uv");
  const margin = [0.2, 0, 1, 0.8];
  for (let j = 0; j < 4; j++)
    for (let i = 0; i < 4; i++)
      uv.setXY(j * 4 + i, margin[i], margin[3 - j]);
  const plane = new T.Mesh(floor, paperFloor);
  plane.rotation.x = -Math.PI / 2;
  scene.add(plane);
  plane.receiveShadow = true;
  scene.background = new T.Color("#efd3a5");
  const disk = new T.CircleGeometry(1, 32);
  function oval(
    x: number,
    z: number,
    w: number,
    h: number,
    color: string,
    y = 0.013,
  ) {
    const a = new T.Mesh(disk, new T.MeshBasicMaterial({ color }));
    a.scale.set(w, h, 1);
    a.rotation.x = -Math.PI / 2;
    a.position.set(x, y, z);
    scene.add(a);
    return a;
  }
  // Nested cut-paper shores, with a cool dark reveal along the waterline.
  const pool = new Paper();
  for (const [x, z, w, h, y, tint] of [
    [1.73, -0.08, 1.87, 1.2, 0.013, "#fff3d2"],
    [1.73, -0.08, 1.74, 1.08, 0.022, "#197d82"],
    [1.79, -0.05, 1.59, 0.95, 0.027, "#39b7b2"],
    [1.92, -0.09, 1.29, 0.74, 0.032, "#64d8c8"],
  ] as const) {
    const rim = (i: number): [number, number, number] => {
      const a = (Math.PI * i) / 10;
      return [x + w * Math.cos(a), y, z + h * Math.sin(a) * (1 + 0.08 * Math.cos(3 * a))];
    };
    for (let i = 0; i < 20; i++)
      pool.face([x, y, z], rim(i + 1), rim(i), tint);
  }
  for (const [x, z, w] of [
    [1.42, -0.52, 0.27], [1.8, -0.39, 0.14],
    [2.28, 0.36, 0.36], [2.03, 0.5, 0.12], [1.17, 0.12, 0.23],
  ]) {
    pool.face([x - w, 0.045, z], [x + w, 0.045, z], [x, 0.045, z - 0.066], "#eaffeb");
  }
  const water = mesh(scene, pool.geometry(), "#ffffff", 0, 0, 0);
  water.castShadow = false;
  for (const [x, z, h] of [
    [-2.05, 0.1, 2.5],
    [-0.24, -0.72, 1.66],
  ]) {
    oval(x + 0.2, z, h * 0.75, h * 0.49, "#dba469");
    const model = mesh(scene, monument, "#ffffff", x, 0, z);
    model.scale.setScalar(h);
    model.rotation.y = 0.32;
  }
  for (const [x, z, scale = 1] of palms) {
    oval(x + 0.18 * scale, z, 0.53 * scale, 0.22 * scale, "#ce9657", 0.045);
    mesh(
      scene,
      new T.CylinderGeometry(0.063 * scale, 0.125 * scale, 1.35 * scale, 6),
      "#a4673b",
      x,
      0.69 * scale,
      z,
    );
    for (let j = 0; j < 7; j++) {
      const a = (j * Math.PI * 2) / 7;
      const leaf = mesh(
        scene,
        frond,
        j % 2 ? "#348568" : "#86a951",
        x,
        1.42 * scale,
        z,
      );
      leaf.scale.setScalar(scale * (j % 2 ? 0.83 : 0.99));
      leaf.rotation.order = "YXZ";
      leaf.rotation.y = a;
      leaf.rotation.x = -0.14 + (j % 2) * 0.24;
    }
  }
  const cactiGeos = [cactus(0), cactus(1)] as const;
  for (const [x, z, scale, yaw, variant] of [
    [-10.35, -1.95, 1.0, 0.4, 0],
    [-9.95, 3.35, 0.86, 1.3, 1],
    [10.25, -2.35, 0.98, -0.5, 0],
    [9.85, 1.85, 0.86, 2.5, 1],
  ] as const) {
    oval(x + 0.12, z, 0.36 * scale, 0.16 * scale, "#ce9657", 0.04);
    const plant = mesh(scene, cactiGeos[variant], "#ffffff", x, 0, z);
    plant.scale.setScalar(scale);
    plant.rotation.y = yaw;
  }
  const agaveGeo = agave();
  for (const [x, z, scale, yaw] of [
    [-9.85, -1.48, 0.86, 0.3],
    [9.78, -1.88, 0.84, 0.8],
    [-3.95, -0.35, 0.78, 0.6],
  ] as const) {
    oval(x + 0.07, z, 0.3 * scale, 0.14 * scale, "#ce9657", 0.036);
    const rosette = mesh(scene, agaveGeo, "#ffffff", x, 0, z);
    rosette.scale.setScalar(scale);
    rosette.rotation.y = yaw;
  }
  const sandbank = dune();
  for (let i = 0; i < 54; i++) {
    const x = random() * 26 - 13,
      z = (i % 2 ? 1 : -1) * (5.8 + random() * 5);
    const hill = mesh(
      scene,
      sandbank,
      i % 2 ? "#ffefdc" : "#ffffff",
      x,
      -0.018,
      z,
    );
    hill.visible = !(Math.abs(x)<pen.halfWidth+1.8 && z>pen.front-1 && z<pen.back+1.8);
    hill.scale.set(1 + random() * 3, 0.3 + random() * 0.76, 1.15);
  }
  const fence = new T.Group();
  scene.add(fence);
  const post = new T.CylinderGeometry(.075,.115,.64,4);
  const board = new T.BoxGeometry(1,.105,.075);
  const {halfWidth: edge, front, back, gate} = pen;
  function rails(parent:T.Group,x:number,z:number,length:number,yaw=0) {
    for(const h of [.21,.42]) {
      const rail=mesh(parent,board,"#b98152",x,h,z);
      rail.scale.x=length; rail.rotation.y=yaw;
    }
  }
  for(const x of [-edge,edge]) {
    rails(fence,x,(front+back)/2,back-front,Math.PI/2);
    rails(fence,Math.sign(x)*(edge+gate)/2,front,edge-gate);
  }
  rails(fence,0,back,edge*2);
  for(const [x,z] of [[-edge,front],[-gate,front],[gate,front],[edge,front],[-edge,back],[0,back],[edge,back]]) {
    mesh(fence,post,"#9d603b",x,.32,z);
  }
  const doors=[-1,1].map(side=>{
    const hinge=new T.Group();hinge.position.set(side*gate,0,front);
    fence.add(hinge);rails(hinge,-side*gate/2,0,gate);
    return hinge;
  });
  // A short folded pennant stands beyond the finish, just left of the corral gate.
  const [fx, fz] = place(15.5, 1.45);
  mesh(scene, new T.CylinderGeometry(0.028, 0.042, 1.19, 6), "#704330", fx, 0.595, fz);
  const flag = new Paper();
  flag.face([0, 1.13, 0], [0, 0.73, 0], [0.42, 0.81, 0.08], "#d13824");
  flag.face([0, 1.13, 0], [0.42, 0.81, 0.08], [0.42, 1.16, 0.08], "#f05930");
  flag.face([0.42, 1.16, 0.08], [0.42, 0.81, 0.08], [0.73, 0.77, 0], "#a5261d");
  flag.face([0.42, 1.16, 0.08], [0.60, 0.94, 0.03], [0.75, 1.12, 0], "#b93424");
  flag.face([0.10, 1.05, 0.035], [0.10, 0.85, 0.035], [0.32, 0.96, 0.077], "#fff2be");
  mesh(scene, flag.geometry(), "#ffffff", fx, 0, fz);
  // Same folded meshes, standing pose and saddle marks as on the track.
  const podium = new T.Scene(),
    portraits: T.Group[] = [];
  const portraitCamera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 300);
  portraitCamera.position.z = 160;
  const key = new T.DirectionalLight(0xffedcd, 2.4);
  key.position.set(-4, 7, 5);
  podium.add(key, new T.HemisphereLight(0xfff7ed, 0xe7bc97, 1.8));
  // One small shared contact mask. Feet remain grounded as the stack scales.
  const contact = surface();
  contact.width = contact.height = 64;
  const brush = contact.getContext("2d")!;
  const shade = brush.createRadialGradient(32, 32, 0, 32, 32, 32);
  shade.addColorStop(0, "#45253bc9");
  shade.addColorStop(0.58, "#65405378");
  shade.addColorStop(1, "#65405300");
  brush.fillStyle = shade;
  brush.fillRect(0, 0, 64, 64);
  const shadowMap = texture(contact);
  const shadowPlane = new T.PlaneGeometry(1.74, 0.89);
  const modelScale = 1.09;
  const positions: T.Vector3[] = [];
  let idleTime = 0, nearest = 0;
  let lastFootIndex = -1;
  let lastMoveVersion = -1;
  let smoothFollowPos = new T.Vector2(0, 0);
  let hasSmoothFollow = false;

  // 预分配 16 枚落脚沙点粒子（复用同一折纸菱形几何与共享材质，寿命 0.18–0.30s）
  const dustGroup = new T.Group();
  scene.add(dustGroup);
  const dustGeo = new T.BufferGeometry();
  dustGeo.setAttribute(
    "position",
    new T.Float32BufferAttribute(
      [-0.07, 0, 0, 0, 0.08, 0.01, 0.07, 0, 0, -0.07, 0, 0, 0.07, 0, 0, 0, -0.05, -0.01],
      3,
    ),
  );
  dustGeo.computeVertexNormals();
  const dustMat = new T.MeshBasicMaterial({
    color: "#f6dfaa",
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
    side: T.DoubleSide,
  });
  const dustPool = Array.from({ length: 16 }, () => {
    const m = new T.Mesh(dustGeo, dustMat);
    m.visible = false;
    m.renderOrder = 2;
    dustGroup.add(m);
    return { m, age: 1, life: 0.24, vx: 0, vy: 0, vz: 0, spin: 0, baseScale: 1 };
  });
  let dustCursor = 0;
  function spawnDust(wx: number, wz: number, yaw: number, stepIndex: number) {
    if (!motionFlags.dust) return;
    const count = 3;
    const backX = -Math.cos(yaw), backZ = Math.sin(yaw);
    const sideX = -backZ, sideZ = backX;
    for (let k = 0; k < count; k++) {
      const slot = dustPool[dustCursor++ % dustPool.length];
      const lateral = (k - 1) * 0.24 + ((stepIndex % 2) ? 0.08 : -0.08);
      slot.age = 0;
      slot.life = 0.2 + (k % 3) * 0.04;
      slot.vx = backX * (0.45 + k * 0.14) + sideX * lateral * 1.1;
      slot.vy = 0.72 + (k % 2) * 0.28;
      slot.vz = backZ * (0.45 + k * 0.14) + sideZ * lateral * 1.1;
      slot.spin = (k % 2 ? 1 : -1) * (4.2 + k * 1.4);
      slot.baseScale = 0.8 + (k % 3) * 0.22;
      slot.m.position.set(wx + sideX * lateral * 0.5, 0.08, wz + sideZ * lateral * 0.5);
      slot.m.visible = true;
    }
  }
  function clearDust() {
    for (const slot of dustPool) {
      slot.age = slot.life + 1;
      slot.m.visible = false;
    }
  }
  function updateDust(dt: number, enabled: boolean) {
    if (!enabled) {
      clearDust();
      return;
    }
    for (const slot of dustPool) {
      if (slot.age >= slot.life) {
        slot.m.visible = false;
        continue;
      }
      slot.age += dt;
      const u = slot.age / slot.life;
      if (u >= 1) {
        slot.m.visible = false;
        continue;
      }
      slot.m.position.x += slot.vx * dt;
      slot.m.position.y = Math.max(0.03, slot.m.position.y + (slot.vy - 3.6 * slot.age) * dt);
      slot.m.position.z += slot.vz * dt;
      slot.m.rotation.set(u * 2.5, slot.age * slot.spin, u * 1.8);
      slot.m.scale.setScalar(slot.baseScale * Math.sin(Math.PI * u));
      slot.m.visible = true;
    }
  }

  const tokens = order.map((c) => camelMeshColors[c]).map((color, i) => {
    const group = new T.Group();
    scene.add(group);
    positions.push(group.position);
    const body = camel(color, i);
    {
      const poses = [
        camel(color, i, 1, 0),
        camel(color, i, 0, 1),
        ...[0, 1, 2, 3].map((k) =>
          camel(
            color,
            i,
            0,
            0,
            [0, 1, 2, 3].map((j) => Number(k === j)),
          ),
        ),
        camel(color, i, 0, 0, [0, 0, 0, 0], 1, 0),
        camel(color, i, 0, 0, [0, 0, 0, 0], 0, 1),
      ];
      for (const key of ["position", "normal"] as const)
        body.morphAttributes[key] = poses.map(
          (g) => g.getAttribute(key) as T.BufferAttribute,
        );
    }
    const folded = mesh(group, body, "#ffffff", 0, 0, 0);
    const eyeNear = mesh(group, disk, "#291e1a", ...camelEyeBase.eye);
    eyeNear.scale.setScalar(0.041);
    const eyeGlint = mesh(group, disk, "#fffbe1", ...camelEyeBase.glint);
    eyeGlint.scale.setScalar(0.014);
    const eyeFar = mesh(group, disk, "#291e1a", camelEyeBase.eye[0], camelEyeBase.eye[1], -camelEyeBase.eye[2]);
    eyeFar.scale.setScalar(0.041);
    if (i < 5) {
      const copy = group.clone();
      for (const child of copy.children) {
        const m = child as T.Mesh<T.BufferGeometry, T.MeshLambertMaterial>;
        m.material = new T.MeshLambertMaterial({
          vertexColors: !!m.geometry.attributes.color,
          color: m.material.color,
          side: T.DoubleSide,
        });
      }
      portraits.push(copy);
      podium.add(copy);
    }
    const shadow = new T.Mesh(shadowPlane, new T.MeshBasicMaterial({
      map: shadowMap, transparent: true, depthWrite: false,
    }));
    shadow.rotation.order = "YXZ";
    shadow.rotation.x = -Math.PI / 2;
    shadow.renderOrder = 1;
    scene.add(shadow);
    let idleBlend = 1;
    return (
      t: number,
      h: number,
      tier = 0,
      sit = 0,
      carry = 0,
      lean = 0,
      gait: number[] = [],
      entry?: ReturnType<Entrance["pose"]>,
      activeMoving = false,
      dt = 0,
    ) => {
      const targetIdle = !entry && !sit && !carry && !gait.length && !activeMoving ? 1 : 0;
      idleBlend = dt > 0 ? T.MathUtils.damp(idleBlend, targetIdle, 8, dt) : targetIdle;
      const idlePose = idleMotion(idleTime, i, idleBlend);
      if (folded.morphTargetInfluences) {
        folded.morphTargetInfluences[0] = sit;
        folded.morphTargetInfluences[1] = carry;
        for (let j = 0; j < 4; j++)
          folded.morphTargetInfluences[2 + j] = (gait[j] ?? 0) * (1 - sit);
        folded.morphTargetInfluences[6] = idlePose.headNod;
        folded.morphTargetInfluences[7] = idlePose.tailWag;
      }
      // 头部点头时眼睛与高光随头骨枢轴同步移动，防止漂移或穿模
      const rad = idlePose.headNod * camelEyeBase.nodAngle;
      const cR = Math.cos(rad), sR = Math.sin(rad);
      const [px, py] = camelEyeBase.pivot;
      const ex = px + (camelEyeBase.eye[0] - px) * cR - (camelEyeBase.eye[1] - py) * sR;
      const ey = py + (camelEyeBase.eye[0] - px) * sR + (camelEyeBase.eye[1] - py) * cR;
      const gx = px + (camelEyeBase.glint[0] - px) * cR - (camelEyeBase.glint[1] - py) * sR;
      const gy = py + (camelEyeBase.glint[0] - px) * sR + (camelEyeBase.glint[1] - py) * cR;
      eyeNear.position.set(ex, ey, camelEyeBase.eye[2]);
      eyeFar.position.set(ex, ey, -camelEyeBase.eye[2]);
      eyeGlint.position.set(gx, gy, camelEyeBase.glint[2]);

      const [x, z] = place(t);
      const a = t * angle;
      group.rotation.z = lean;
      // Turn into the two hairpins just before the cell centre to show a profile
      // instead of hiding every rider directly behind the camel below.
      const yaw = entry?.yaw ?? Math.atan2(2.55 * Math.sin(a), 6.35 * Math.cos(a));
      group.rotation.y = yaw + 0.55 * Math.sin(a) ** 12 * (entry?.settle ?? 1);
      group.scale.set(
        i > 4 ? -modelScale : modelScale,
        modelScale * (1 + idlePose.breath),
        modelScale,
      );
      group.position.set(
        (entry?.x ?? x) - 0.18 * tier,
        Math.max(0, h) * modelScale + 0.052,
        (entry?.z ?? z) - 0.036 * tier,
      );
      shadow.visible = tier < 1;
      shadow.material.opacity = (1 - tier) * (1 - Math.min(0.65, Math.max(0, h) * 1.4));
      shadow.rotation.y = group.rotation.y;
      shadow.position.set((entry?.x ?? x) + 0.06, 0.032, (entry?.z ?? z) - 0.02);
    };
  });

  // 终局冲线纸烟花（折纸彩片粒子群）
  const confettiGroup = new T.Group();
  confettiGroup.visible = false;
  scene.add(confettiGroup);
  const confettiColors = ["#e24d34", "#efb54d", "#2c8c68", "#3a7ca5", "#9b59b6", "#fff4d6"];
  const confettiGeo = new T.BufferGeometry();
  confettiGeo.setAttribute(
    "position",
    new T.Float32BufferAttribute(
      [-0.08, 0, 0, 0, 0.14, 0.02, 0.08, 0, 0, -0.08, 0, 0, 0.08, 0, 0, 0, -0.11, -0.02],
      3,
    ),
  );
  confettiGeo.computeVertexNormals();
  const confettiPieces = Array.from({ length: 42 }, (_, k) => {
    const m = new T.Mesh(
      confettiGeo,
      materials.paper({ color: confettiColors[k % confettiColors.length], variant: "traveller" }),
    );
    const burst = k % 3;
    const ang = (k / 42) * Math.PI * 2 * 3 + burst * 1.1;
    const speed = 1.4 + ((k * 37) % 100) / 42;
    const vy = 3.2 + ((k * 53) % 100) / 38;
    const delay = burst * 0.22;
    confettiGroup.add(m);
    return {
      m,
      vx: Math.cos(ang) * speed,
      vz: Math.sin(ang) * speed,
      vy,
      delay,
      rx: 3 + (k % 5) * 1.3,
      ry: 2.5 + (k % 4) * 1.4,
      rz: 2 + (k % 6) * 0.9,
      s: 0.75 + (k % 4) * 0.22,
    };
  });

  const wildlife = createWildlife(
    scene,
    materials.paper({ color: "#ffffff", variant: "traveller" }),
  );
  const traps = trapModels(scene, materials.paper({color: "#ffffff", variant: "traveller"}));
  function update(d: Demo, aspect: number, follow: number, r?: Race, dt = 0, low = false) {
    wildlife.update(dt);
    idleTime += dt;
    let pos = 0,
      zoom = 0;
    const opening = r?.entrance;
    // Fold the starting pen back into the board after the last camel leaves.
    fence.visible = !!opening;
    if (opening) fence.scale.y = 1 - smooth((opening.time - 5.68) / 0.62);
    doors.forEach((door,i)=>{door.rotation.y=(i?-1:1)*1.42*(opening?smooth(opening.time/.48)*(1-smooth((opening.time-5.65)/.65)):0);});
    const move = r?.state.lastMove;
    const animatingMove = !!(r?.moving && move && r.before !== r.state);
    traps((animatingMove ? r?.before : r?.state)?.tiles ?? [],
      animatingMove ? move?.tile : undefined,
      animatingMove ? trapPhase(r!.progress, move!.steps) : 0,
      r?.placing, (r?.time ?? 1) / cardDuration, !low && motionFlags.trapFlash);
    if (r) {
      if (r.state.version !== lastMoveVersion || !animatingMove) {
        lastMoveVersion = r.state.version;
        lastFootIndex = -1;
      }
      const ant = animatingMove && r.time >= 0 ? launchAnticipation(r.time) : { dip: 0, pitch: 0, glow: 0 };
      const walkingNow = animatingMove && r.time >= 0.22 && r.time < r.walkDuration;
      const moveUnit = move?.unit ?? [];
      order.forEach((c, i) => {
        const [t, tier, sit, carry, hop] = r.pose(c);
        const m = r.state.lastMove;
        const unitIdx = m ? m.unit.indexOf(c) : -1;
        const inUnit = animatingMove && unitIdx >= 0;
        let gait: number[] = [];
        if (r.moving && m?.unit[0] === c) {
          const back =
            m.tile?.step === -1 && r.progress * (m.steps + 1) > m.steps;
          gait = back
            ? walk(
                m.landing - 1,
                t,
                m.to - 1,
                m.landing - 1 + Math.sign(m.landing - m.from),
              )
            : walk(m.from - 1, t, (m.tile?.step === -1 ? m.landing : m.to) - 1);
          // 仅在有效脚步接触时产生短促沙点（低帧率一次跨越多个脚步也只生成最近一次）
          if (walkingNow && !low && !opening && r.time < r.walkDuration - 0.25) {
            const origin = back ? m.landing : m.from;
            const foot = footContact(origin - 1, t);
            if (lastFootIndex >= 0 && foot !== lastFootIndex) {
              const [fx, fz] = place(t);
              const fa = t * angle;
              const yaw = Math.atan2(2.55 * Math.sin(fa), 6.35 * Math.cos(fa));
              spawnDust(fx, fz, yaw + (i > 4 ? Math.PI : 0), foot);
            }
            lastFootIndex = foot;
          }
        }
        const entry = opening?.pose(c);
        const settle = entry?.settle ?? 1;
        // 落稳回弹（接收方底层与移动组共同缓冲，七层严格限幅）
        const receiving = animatingMove && m && unitIdx < 0 && Math.round(t) === ((m.to - 1 + 16) % 16);
        const cushion =
          inUnit || receiving
            ? settleCushion(r.time, r.walkDuration, tier)
            : { dy: 0, pitch: 0 };
        const launchDy = inUnit ? ant.dip * stackDamping(unitIdx) : 0;
        // 载客层在行进与起停中带轻微重量惯性前倾/后仰，且七层限幅不累加
        const riderSway =
          inUnit && unitIdx > 0 && walkingNow
            ? 0.028 * Math.sin(r.progress * Math.PI * 2) * stackDamping(unitIdx)
            : 0;
        const lean =
          -hop * 0.035 +
          (inUnit ? ant.pitch * stackDamping(unitIdx) : 0) +
          cushion.pitch +
          riderSway;
        tokens[i](
          t,
          tier * settle * seatPitch + hop + launchDy + cushion.dy,
          tier * settle,
          sit * settle,
          carry * settle,
          lean,
          entry?.gait ?? gait,
          entry,
          inUnit || (animatingMove && moveUnit.length > 0 && receiving),
          dt,
        );
        if (c === r.state.lastMove?.unit[0]) pos = t;
      });
      zoom =
        r.moving && !opening && !r.pickup && !r.sealing && !r.placing
          ? 0.55 *
            follow *
            smooth(r.time / 0.42) *
            smooth((r.duration - r.time) / 0.42)
          : 0;
    } else {
      tokens[3](7, 0, 0, 0, 0, 0, [], undefined, false, dt);
      tokens[4](9, 0, 0, 0, 0, 0, [], undefined, false, dt);
      tokens[5](10, 0, 0, 0, 0, 0, [], undefined, false, dt);
      tokens[6](13, 0, 0, 0, 0, 0, [], undefined, false, dt);

      const [where, level, hop] = d.pose(),
        height = level * seatPitch + hop;
      pos = where;
      const [sit, carry] = foldState(d.t);
      const settle = Math.max(0, d.t - 2.6);
      const sway = 0.05 * Math.sin(17 * settle) * Math.exp(-6 * settle);
      tokens[2](2, 0, 0, 0, carry, 0, [], undefined, d.running, dt);
      tokens[0](
        pos,
        height,
        level,
        sit,
        1,
        sway,
        pos <= 2 ? walk(0, pos, 2) : walk(2, pos, 3),
        undefined,
        d.running,
        dt,
      );
      tokens[1](
        pos,
        height + seatPitch,
        level + 1,
        1,
        0,
        2 * sway - hop * 0.078,
        [],
        undefined,
        d.running,
        dt,
      );
      zoom = follow * smooth(d.t / 0.9) * smooth((6.6 - d.t) / 0.9);
    }
    updateDust(dt, !low && motionFlags.dust && !opening);
    // 起步短暂提亮原格，行走跟踪当前格，落稳末尾保持最终格清晰高亮
    let highlightPos = pos;
    let pulse = 0;
    if (animatingMove && r && move) {
      if (r.time >= 0 && r.time < 0.22) {
        highlightPos = move.from - 1;
        pulse = 0.9 * Math.sin(Math.PI * (r.time / 0.22));
      } else if (r.time >= 0.22 && r.time <= r.walkDuration + 0.12) {
        highlightPos = r.time > r.walkDuration - 0.25 ? move.to - 1 : pos;
        const tailHold =
          r.time > r.walkDuration - 0.25
            ? 0.85 * smooth((r.walkDuration + 0.12 - r.time) / 0.22)
            : smooth((r.time - 0.15) / 0.2);
        pulse = tailHold;
      }
    }
    highlight.update(highlightPos, pulse);
    const [rawX, rawZ] = place(pos);
    // 镜头跟拍平滑阻尼（沙坑回退或急弯时柔和减速，不在落点突变跳转）
    if (!hasSmoothFollow || !motionFlags.cameraSmooth || !animatingMove || dt <= 0) {
      smoothFollowPos.set(rawX, rawZ);
      hasSmoothFollow = true;
    } else {
      const lambda = move?.tile?.step === -1 ? 8.5 : 14;
      smoothFollowPos.x = T.MathUtils.damp(smoothFollowPos.x, rawX, lambda, dt);
      smoothFollowPos.y = T.MathUtils.damp(smoothFollowPos.y, rawZ, lambda, dt);
    }
    const x = smoothFollowPos.x,
      z = smoothFollowPos.y,
      pitch = ((47 - 17 * zoom) * Math.PI) / 180;
    // 更新终局冲线纸烟花（前 0.35s 先看清冲线者，再从赛道两侧轻抛纸屑；低画质或进入结算立即收起）
    if (!low && motionFlags.confetti && r?.state.finished && r.celebrate >= 0.35 && r.menu !== "score") {
      const finPos = r.state.lastMove ? r.state.lastMove.to - 1 : pos;
      const [fx, fz] = place(finPos);
      confettiGroup.visible = true;
      confettiGroup.position.set(fx, 0.85, fz);
      const ct = (r.celebrate - 0.35) % 2.4;
      for (let k = 0; k < confettiPieces.length; k++) {
        const p = confettiPieces[k];
        const lt = ct - p.delay;
        if (lt <= 0 || lt > 1.75) {
          p.m.visible = false;
          continue;
        }
        p.m.visible = true;
        const sideOffset = k % 2 === 0 ? -0.95 : 0.95;
        const drag = 1 - Math.exp(-1.8 * lt);
        p.m.position.set(
          sideOffset + p.vx * drag * 0.72,
          p.vy * lt - 2.35 * lt * lt,
          p.vz * drag * 0.65,
        );
        p.m.rotation.set(lt * p.rx, lt * p.ry, lt * p.rz);
        const fade = lt > 1.25 ? Math.max(0, 1 - (lt - 1.25) / 0.5) : 1;
        p.m.scale.setScalar(p.s * fade);
      }
    } else {
      confettiGroup.visible = false;
    }
    let half = T.MathUtils.lerp(
      Math.max(r ? 6.4 : 5.58, 8.65 / aspect),
      Math.max(3.6, 4.6 / aspect),
      zoom,
    );
    const aim = new T.Vector3(x * zoom, 0.28 + 1.42 * zoom, z * zoom);
    nearest = 0;
    if (opening) {
      aim.z += 2.5 * (1 - smooth((opening.time - 4) / (entranceDuration - 4)));
    } else if (r) {
      const frame = stackFraming(positions, aim, pitch, half, { x, z, zoom });
      half = frame.half;
      aim.y += frame.pan * Math.cos(pitch);
      aim.z -= frame.pan * Math.sin(pitch);
      nearest = frame.depth;
    }
    camera.top = half;
    camera.bottom = -half;
    camera.left = -half * aspect;
    camera.right = half * aspect;
    camera.updateProjectionMatrix();
    camera.position.set(0, 20 * Math.sin(pitch), 20 * Math.cos(pitch)).add(aim);
    camera.lookAt(aim);
    focus.copy(aim);
    rig.update(0, subject, camera);
    camera.updateMatrixWorld();
    return zoom;
  }
  return {
    scene,
    camera,
    update,
    focus,
    clearEffects() {
      clearDust();
      confettiGroup.visible = false;
      highlight.update(0, 0);
      lastFootIndex = -1;
      hasSmoothFollow = false;
    },
    get nearest() { return nearest; },
    drawPodium(
      renderer: T.WebGLRenderer,
      ranking: readonly string[],
      w: number,
      h: number,
    ) {
      const scale = Math.min(w / 860, h / 460);
      Object.assign(portraitCamera, {
        left: -w / 2,
        right: w / 2,
        top: h / 2,
        bottom: -h / 2,
      });
      portraitCamera.updateProjectionMatrix();
      portraits.forEach((model, i) => {
        model.position.set(
          (ranking.indexOf(order[i]) - 2) * 119 * scale,
          120 * scale,
          0,
        );
        model.scale.setScalar(36 * scale);
        model.rotation.x = 0.34;
      });
      renderer.clearDepth();
      renderer.render(podium, portraitCamera);
    },
    pyramidPoint() {
      return new T.Vector3(-2.05, 1, 0.1).project(camera);
    },
    project(i: number, W: number, H: number, side = 0) {
      const [x, z] = place(i, side);
      const q = new T.Vector3(x, 0.1, z).project(camera);
      return [((1 + q.x) * W) / 2, ((1 - q.y) * H) / 2];
    },
  };
}
