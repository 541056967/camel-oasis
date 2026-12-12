import { cardDuration } from "./card-layer";
import { createWildlife } from "./wildlife";
import { Entrance, pen, entranceDuration } from "./entrance";
import { trapModels, trapPhase } from "./traps";
import { walk } from "./walk";
import { Race, order } from "./race";
import { camelMeshColors } from "./theme";
import { addPrints } from "./print";
import type { Stock } from "./paper";
import { foldState, seatPitch } from "./saddle";
import { createMaterials } from "../vendor/pt/materials.js";
import { createLights } from "../vendor/pt/lights.js";
import { camel, palm, pyramid, dune, cactus, agave } from "./folds";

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
const place = (i: number) => [
  6.35 * Math.sin(i * angle),
  3.72 * Math.cos(i * angle),
];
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
  ctx.fillStyle = "#e7c995";
  ctx.fillRect(-16, -12, 32, 24);
  let seed = 567;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let n = 0; n < 150; n++) {
    const x = random() * 32 - 16,
      z = random() * 24 - 12;
    if (Math.hypot(x / 8, z / 5.6) < 1) continue;
    ctx.fillStyle = "#d8ab71";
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
  for (let j = 0; j < 2; j++) {
    ctx.beginPath();
    for (let i = 0; i <= 360; i++) {
      const a = (i * Math.PI) / 180;
      ctx.lineTo(
        (7.31 - 0.04 * j) * Math.sin(a),
        (4.69 - 0.07 * j) * Math.cos(a) + 0.045,
      );
    }
    ctx.fillStyle = j ? "#fff0c6" : "#cf9458";
    ctx.fill();
  }
  ctx.beginPath();
  for (let i = 0; i <= 360; i++) {
    const a = (i * Math.PI) / 180;
    ctx.lineTo(5.46 * Math.sin(a), 2.84 * Math.cos(a));
  }
  ctx.fillStyle = "#e7c995";
  ctx.fill();
  for (let i = 0; i < 16; i++) {
    const [x, z] = place(i);
    ctx.beginPath();
    for (const side of [1, -1])
      for (let j = -8; j <= 8; j++) {
        const a = (i + 0.059 * j * side) * angle;
        ctx.lineTo(
          (6.35 + 0.85 * side) * Math.sin(a),
          (3.72 + 0.79 * side) * Math.cos(a),
        );
      }
    ctx.closePath();
    ctx.fillStyle = i === 15 ? "#b35236" : i % 2 ? "#ce9155" : "#dfad70";
    ctx.fill();
    ctx.strokeStyle = "#fff0bf";
    ctx.lineWidth = 0.044;
    ctx.stroke();
    ctx.textAlign = "center";
    ctx.font = "bold 0.32px sans-serif";
    if (i === 1 || i === 9) {
      ctx.save();
      ctx.translate(x, z);
      ctx.rotate(i === 1 ? -0.24 : Math.PI - 0.24);
      ctx.fillStyle = "#ffedbe";
      ctx.beginPath();
      ctx.moveTo(-0.28, -0.19);
      ctx.lineTo(0.18, 0);
      ctx.lineTo(-0.28, 0.19);
      ctx.lineTo(-0.13, 0);
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = i === 15 ? "white" : "#854e2e";
    ctx.save();
    ctx.translate(x * 1.085, z * 1.14);
    ctx.scale(0.01, 0.01);
    ctx.font = "bold 32px sans-serif";
    ctx.fillText(String(i + 1), 0, 0.1);
    ctx.restore();
  }
  for (const side of [-1, 1]) {
    ctx.strokeStyle = "#fff3cc";
    ctx.lineWidth = 0.025;
    for (let i = 0; i < 128; i++) {
      const a = (i * Math.PI) / 64;
      ctx.beginPath();
      for (const u of [a, a + 0.024])
        ctx.lineTo(
          (6.35 + 0.69 * side) * Math.sin(u),
          (3.72 + 0.65 * side) * Math.cos(u),
        );
      ctx.stroke();
    }
  }
  for (let i = 0; i < 23000; i++) {
    ctx.fillStyle = i % 2 ? "#9b57231c" : "#fffce533";
    ctx.fillRect(random() * 32 - 16, random() * 24 - 12, 0.032, 0.018);
  }
  const paperFloor = new T.MeshLambertMaterial({
    map: texture(ground),
    normalMap: stock?.pageNormal ?? null,
    normalScale: new T.Vector2(0.89, 0.89),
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
     diffuseColor.rgb*=.92*(coarse+fine);
    `,
        );
    };
  addPrints(scene, surface);
  const plane = new T.Mesh(new T.PlaneGeometry(32, 24), paperFloor);
  plane.rotation.x = -Math.PI / 2;
  scene.add(plane);
  plane.receiveShadow = true;
  scene.background = new T.Color("#e7c995");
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
  oval(1.72, -0.1, 1.82, 1.16, "#fff1bd");
  oval(1.72, -0.1, 1.66, 1, "#387b79", 0.024);
  oval(1.84, -0.16, 1.38, 0.84, "#69aaa4", 0.03);
  for (const [x, z, w] of [
    [1.42, -0.52, 0.27],
    [1.8, -0.39, 0.14],
    [2.13, 0.23, 0.34],
    [1.8, 0.34, 0.12],
  ]) {
    oval(x, z, w, 0.026, "#c9f4d9", 0.04);
  }
  for (const [x, z, h] of [
    [-2.05, 0.1, 2.5],
    [-0.24, -0.72, 1.66],
  ]) {
    oval(x + 0.2, z, h * 0.75, h * 0.49, "#dba469");
    const model = mesh(scene, monument, "#ffffff", x, 0, z);
    model.scale.setScalar(h);
    model.rotation.y = 0.32;
  }
  for (const [x, z] of [
    [0.78, 0.66],
    [2.7, -0.64],
    [3.4, 0.02],
    [-7, 3.6],
    [7, -3.7],
    [-5.2, -4.7],
    [7.7, 3.2],
  ]) {
    oval(x + 0.18, z, 0.53, 0.22, "#ce9657", 0.045);
    mesh(
      scene,
      new T.CylinderGeometry(0.063, 0.125, 1.35, 6),
      "#a4673b",
      x,
      0.69,
      z,
    );
    for (let j = 0; j < 7; j++) {
      const a = (j * Math.PI * 2) / 7;
      const leaf = mesh(
        scene,
        frond,
        j % 2 ? "#428769" : "#739b49",
        x,
        1.42,
        z,
      );
      leaf.scale.setScalar(j % 2 ? 0.83 : 0.99);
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
  const [fx, fz] = place(15);
  mesh(
    scene,
    new T.CylinderGeometry(0.035, 0.035, 1.7),
    "#774529",
    fx - 0.52,
    0.85,
    fz + 0.61,
  );
  mesh(
    scene,
    new T.BoxGeometry(0.66, 0.42, 0.05),
    "#db4029",
    fx - 0.21,
    1.46,
    fz + 0.61,
  );
  // Same folded meshes, standing pose and saddle marks as on the track.
  const podium = new T.Scene(),
    portraits: T.Group[] = [];
  const portraitCamera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 300);
  portraitCamera.position.z = 160;
  const key = new T.DirectionalLight(0xffedcd, 2.4);
  key.position.set(-4, 7, 5);
  podium.add(key, new T.HemisphereLight(0xfff7ed, 0xe7bc97, 1.8));
  const tokens = order.map((c) => camelMeshColors[c]).map((color, i) => {
    const group = new T.Group();
    scene.add(group);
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
      ];
      for (const key of ["position", "normal"] as const)
        body.morphAttributes[key] = poses.map(
          (g) => g.getAttribute(key) as T.BufferAttribute,
        );
    }
    const folded = mesh(group, body, "#ffffff", 0, 0, 0);
    mesh(group, disk, "#291e1a", 0.543, 1.143, 0.125).scale.setScalar(0.034);
    mesh(group, disk, "#fffbe1", 0.552, 1.154, 0.129).scale.setScalar(0.011);
    mesh(group, disk, "#291e1a", 0.543, 1.143, -0.125).scale.setScalar(0.034);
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
    const shadow = oval(0, 0, 0.71, 0.19, "#b77846", 0.05);
    return (
      t: number,
      h: number,
      tier = 0,
      sit = 0,
      carry = 0,
      lean = 0,
      gait: number[] = [],
      entry?: ReturnType<Entrance["pose"]>,
    ) => {
      if (folded.morphTargetInfluences) {
        folded.morphTargetInfluences[0] = sit;
        folded.morphTargetInfluences[1] = carry;
        for (let j = 0; j < 4; j++)
          folded.morphTargetInfluences[2 + j] = (gait[j] ?? 0) * (1 - sit);
      }
      group.rotation.z = lean;
      const [x, z] = place(t);
      group.position.set((entry?.x ?? x) - 0.15 * tier, h + 0.065, (entry?.z ?? z) - 0.025 * tier);
      const a = t * angle;
      group.rotation.y = entry?.yaw ?? Math.atan2(2.55 * Math.sin(a), 6.35 * Math.cos(a));
      group.scale.x = i > 4 ? -1 : 1;
      shadow.visible = h < 0.3;
      shadow.position.set((entry?.x ?? x) + 0.1, 0.05, entry?.z ?? z);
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
  const traps = trapModels(scene, materials.paper({color: "#ffffff", variant: "traveller"}), surface);
  function update(d: Demo, aspect: number, follow: number, r?: Race, dt = 0) {
    wildlife.update(dt);
    let pos = 0,
      zoom = 0;
    fence.visible=!!r;
    const opening=r?.entrance;
    doors.forEach((door,i)=>{door.rotation.y=(i?-1:1)*1.42*(opening?smooth(opening.time/.48)*(1-smooth((opening.time-5.65)/.65)):0);});
    const move = r?.state.lastMove;
    const animatingMove = !!(r?.moving && move && r.before !== r.state);
    traps((animatingMove ? r?.before : r?.state)?.tiles ?? [],
      animatingMove ? move?.tile : undefined,
      animatingMove ? trapPhase(r!.progress, move!.steps) : 0,
      r?.placing, (r?.time ?? 1) / cardDuration);
    if (r) {
      order.forEach((c, i) => {
        const [t, tier, sit, carry, hop] = r.pose(c);
        const m = r.state.lastMove;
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
        }
        const entry=opening?.pose(c);
        const settle=entry?.settle ?? 1;
        tokens[i](
          t,
          tier * settle * seatPitch + hop,
          tier * settle,
          sit * settle,
          carry * settle,
          -hop * 0.035,
          entry?.gait ?? gait,
          entry,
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
      tokens[3](7, 0);
      tokens[4](9, 0);
      tokens[5](10, 0);
      tokens[6](13, 0);

      const [where, level, hop] = d.pose(),
        height = level * seatPitch + hop;
      pos = where;
      const [sit, carry] = foldState(d.t);
      const settle = Math.max(0, d.t - 2.6);
      const sway = 0.05 * Math.sin(17 * settle) * Math.exp(-6 * settle);
      tokens[2](2, 0, 0, 0, carry);
      tokens[0](
        pos,
        height,
        level,
        sit,
        1,
        sway,
        pos <= 2 ? walk(0, pos, 2) : walk(2, pos, 3),
      );
      tokens[1](
        pos,
        height + seatPitch,
        level + 1,
        1,
        0,
        2 * sway - hop * 0.078,
      );
      zoom = follow * smooth(d.t / 0.9) * smooth((6.6 - d.t) / 0.9);
    }
    const [x, z] = place(pos),
      pitch = ((47 - 17 * zoom) * Math.PI) / 180;
    // 更新终局冲线纸烟花
    if (r?.state.finished && r.celebrate >= 0) {
      const finPos = r.state.lastMove ? r.state.lastMove.to - 1 : pos;
      const [fx, fz] = place(finPos);
      confettiGroup.visible = true;
      confettiGroup.position.set(fx, 0.9, fz);
      const ct = r.celebrate % 2.4;
      for (const p of confettiPieces) {
        const lt = ct - p.delay;
        if (lt <= 0 || lt > 1.75) {
          p.m.visible = false;
          continue;
        }
        p.m.visible = true;
        const drag = 1 - Math.exp(-1.8 * lt);
        p.m.position.set(
          p.vx * drag * 0.85,
          p.vy * lt - 2.35 * lt * lt,
          p.vz * drag * 0.85,
        );
        p.m.rotation.set(lt * p.rx, lt * p.ry, lt * p.rz);
        const fade = lt > 1.25 ? Math.max(0, 1 - (lt - 1.25) / 0.5) : 1;
        p.m.scale.setScalar(p.s * fade);
      }
    } else {
      confettiGroup.visible = false;
    }
    const half = T.MathUtils.lerp(
      Math.max(r ? 6.4 : 5.58, 8.65 / aspect),
      Math.max(3.6, 4.6 / aspect),
      zoom,
    );
    camera.top = half;
    camera.bottom = -half;
    camera.left = -half * aspect;
    camera.right = half * aspect;
    camera.updateProjectionMatrix();
    const aim = new T.Vector3(x * zoom, 0.28 + 1.42 * zoom, z * zoom);
    if (opening) aim.z += 2.5 * (1-smooth((opening.time-4)/(entranceDuration-4)));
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
      const x = (6.35 + 0.85 * side) * Math.sin(i * angle),
        z = (3.72 + 0.79 * side) * Math.cos(i * angle);
      const q = new T.Vector3(x, 0.1, z).project(camera);
      return [((1 + q.x) * W) / 2, ((1 - q.y) * H) / 2];
    },
  };
}
