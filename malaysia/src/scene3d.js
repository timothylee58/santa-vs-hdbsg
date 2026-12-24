import { dialogue, duration, liftBeat, poleBeat, levelHeight } from './finale.js';
import { buildDelivery } from './delivery.js';
import { tr, language } from './language.js';
import { sound } from './audio.js';
import { mouthAt } from './dub.js';
import * as THREE from 'three';
import { decorate } from './christmas.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { chasePose, chaseSet, landmark, SLEIGH_SCALE } from './chase.js';
import { rooftop } from './rooftop.js';
import { CHASE_SECONDS } from './flight.js';
import { buildSleigh } from './sleigh.js';
import { flyoverProgress } from './fireworks.js';
import { VIEW_ANGLE } from './city.js';
import { buildEstate } from './estate.js';
import { VOID_DECK, FLOOR_H, FLOORS, LIFT_TARGET, POLE_FLOOR, ease, floorY } from './routes.js';

const W = 12;
const D = 4;
const FRONT = D / 2;
const H = VOID_DECK + FLOORS * FLOOR_H;
const CORE_X = 7;
const POLE_X = -2.8;
const GIFT = 0.7;
const START = new THREE.Vector3(3.2, GIFT / 2, 5.2);
const COLORS = {
  facade: 0xf6ead6, ledge: 0xffffff, stripe: 0x3cc0ad, roof: 0xd63a31, core: 0xff9f80, coreLit: 0xffc83d,
  deck: 0x4b5a7a, pillar: 0xe9dcc4, glassDark: 0x5b6b9a, lit: 0xffc83d, curtain: 0x1f8a4c, pole: 0xc98a4b,
  tree: 0x1f8a4c, gift: 0xd63a31, ribbon: 0xffc83d
};

function toonRamp() {
  const data = new Uint8Array([90, 170, 255]);
  const tex = new THREE.DataTexture(data, 3, 1, THREE.RedFormat);
  tex.minFilter = tex.magFilter = THREE.NearestFilter;
  tex.needsUpdate = true;
  return tex;
}

function labelTexture(lines, { w = 512, h = 256, bg = null, fg = '#fff', font = '"Plus Jakarta Sans"' } = {}) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); }
  g.fillStyle = fg;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  lines.forEach(([text, size, y]) => { g.font = `700 ${size}px ${font}, system-ui, sans-serif`; g.fillText(text, w / 2, y, w * 0.9); });
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function glowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.35, 'rgba(255,255,255,.45)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function mountScene(stage, { reducedMotion = false, showTime=()=>null, ride, onLiftFloor, onEnding } = {}) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const canvas = renderer.domElement;
  canvas.className = 'scene3d';
  canvas.setAttribute('aria-hidden', 'true');
  stage.prepend(canvas);

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x376687, 56, 244);
  const camera = new THREE.PerspectiveCamera(35, 2, 0.1, 260);
  const ramp = toonRamp();
  const glow = glowTexture();
  const glowMat = (color, opacity = 0.9) => new THREE.SpriteMaterial({ map: glow, color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false });
  const mats = new Map();
  const toon = (color) => {
    if (!mats.has(color)) mats.set(color, new THREE.MeshToonMaterial({ color, gradientMap: ramp }));
    return mats.get(color);
  };
  const box = (w, h, d, color, x, y, z, parent = scene) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), toon(color));
    m.position.set(x, y, z);
    m.castShadow = m.receiveShadow = true;
    parent.add(m);
    return m;
  };

  scene.add(new THREE.HemisphereLight(0xb7c4ff, 0x5a4a9a, 1.35));
  const lamp = new THREE.PointLight(0xffb86b, 16, 12, 1.6);
  lamp.position.set(2, 1.1, 4);
  scene.add(lamp);
  const sun = new THREE.DirectionalLight(0xdfe8ff, 1.9);
  sun.position.set(-14, 22, 16);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 18, bottom: -6, near: 1, far: 70 });
  sun.shadow.bias = -0.0008;
  scene.add(sun);

  const ground = new THREE.Mesh(new THREE.CircleGeometry(110, 64), toon(0x28695c));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);
  for (const [x, z, s] of [[-12, 5, 1.35], [10.5, 5, 1.6], [-12, -3, 3], [13, -4, 2.6]]) {
    const mound = new THREE.Mesh(new THREE.SphereGeometry(s, 16, 10), toon(0x28695c));
    mound.scale.y = 0.35;
    mound.position.set(x, 0, z);
    mound.receiveShadow = true;
    scene.add(mound);
  }

  // Void deck: open ground floor with pillars around a darker recess.
  box(W - 0.8, VOID_DECK, D - 0.9, COLORS.deck, 0, VOID_DECK / 2, -0.2);
  for (let x = -5.6; x <= 5.7; x += 2.8) box(0.45, VOID_DECK, 0.45, COLORS.pillar, x, VOID_DECK / 2, FRONT - 0.3);

  const slab = box(W, FLOORS * FLOOR_H, D, COLORS.facade, 0, VOID_DECK + (FLOORS * FLOOR_H) / 2, 0);
  slab.castShadow = true;
  for (let f = 1; f <= FLOORS + 1; f++) box(W + 0.3, 0.12, 0.5, COLORS.ledge, 0, floorY(f), FRONT + 0.1);
  box(0.32, FLOORS * FLOOR_H, 0.12, COLORS.stripe, 0, VOID_DECK + (FLOORS * FLOOR_H) / 2, FRONT + 0.06);
  box(0.32, FLOORS * FLOOR_H, 0.12, COLORS.stripe, -W / 2 + 0.16, VOID_DECK + (FLOORS * FLOOR_H) / 2, FRONT + 0.06);
  box(W + 0.4, 0.5, D + 0.4, COLORS.roof, 0, H + 0.25, 0);
  box(2.4, 1.3, 1.6, 0xb9c6dd, -3.5, H + 1.1, -0.4);

  const roofSign = new THREE.Mesh(new THREE.PlaneGeometry(4, 1), new THREE.MeshBasicMaterial({ map: labelTexture([['PANGSAPURI', 96, 79], ['SERI KL', 108, 180]], { w: 1024, h: 256 }), transparent: true }));
  roofSign.position.set(-1.55, H + 1.15, FRONT - 0.2);
  scene.add(roofSign);
  box(4.2, 1.15, 0.12, COLORS.roof, -1.55, H + 1.1, FRONT - 0.3);

  const gable = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 2), new THREE.MeshBasicMaterial({ map: labelTexture([['SERI KL', 126, 140]], { w: 512, h: 300, fg: '#d63a31' }), transparent: true }));
  gable.position.set(-W / 2 - 0.01, H - 1.6, 0);
  gable.rotation.y = -Math.PI / 2;
  scene.add(gable);

  // Windows are one instanced mesh so lights can flick on and off cheaply.
  const cols = 8;
  const winGeo = new THREE.BoxGeometry(0.72, 0.5, 0.06);
  const windows = new THREE.InstancedMesh(winGeo, new THREE.MeshBasicMaterial(), cols * FLOORS);
  const tmp = new THREE.Object3D();
  const winColors = [new THREE.Color(COLORS.glassDark), new THREE.Color(COLORS.lit), new THREE.Color(COLORS.curtain)];
  let wi = 0;
  for (let f = 1; f <= FLOORS; f++) {
    for (let c = 0; c < cols; c++) {
      const x = -4.9 + c * 1.4;
      tmp.position.set(x, floorY(f) + 0.52, FRONT + 0.02);
      tmp.updateMatrix();
      windows.setMatrixAt(wi, tmp.matrix);
      windows.setColorAt(wi, winColors[(f * 7 + c * 3) % 5 === 0 ? 2 : (f + c) % 3 === 0 ? 1 : 0]);
      wi++;
    }
  }
  scene.add(windows);
  const haloGeo = new THREE.PlaneGeometry(1.5, 1.2);
  const halos = new THREE.InstancedMesh(haloGeo, new THREE.MeshBasicMaterial({ map: glow, color: COLORS.lit, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }), windows.count);
  const lit = new Array(windows.count).fill(false);
  function setWindow(i, on, color) {
    windows.setColorAt(i, color);
    lit[i] = on;
    windows.getMatrixAt(i, tmp.matrix);
    tmp.matrix.decompose(tmp.position, tmp.quaternion, tmp.scale);
    tmp.position.z = FRONT + 0.07;
    tmp.scale.setScalar(on ? 1 : 0);
    tmp.updateMatrix();
    halos.setMatrixAt(i, tmp.matrix);
  }
  { const c = new THREE.Color(); for (let i = 0; i < windows.count; i++) { windows.getColorAt(i, c); setWindow(i, c.equals(winColors[1]), c.clone()); } }
  scene.add(halos);
  const order = [...Array(windows.count).keys()].sort((a, b) => ((a * 7919) % 97) - ((b * 7919) % 97));
  let turnout = -1;
  function lightTurnout(n) {
    // During a round every vote switches on a few more flats.
    order.forEach((idx, k) => setWindow(idx, k < n * 4, winColors[k < n * 4 ? 1 : 0]));
    windows.instanceColor.needsUpdate = true;
    halos.instanceMatrix.needsUpdate = true;
  }

  // Lift core with a glass slot so the car is visible climbing.
  const core = box(2, H + .5, 2.6, COLORS.core, CORE_X, (H + .5) / 2, 0);
  box(1.1, H - 0.2, 0.05, 0x2b3552, CORE_X, (H - 0.2) / 2 + 0.1, 1.31);
  const liftCar = box(0.9, 0.82, 0.22, 0xb9c6dd, CORE_X, 0.45, 1.45);
  const liftSign = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.5), new THREE.MeshBasicMaterial({ map: labelTexture([['LIF A', 140, 128]], { w: 512, h: 256, fg: '#1d2a44' }), transparent: true }));
  liftSign.position.set(CORE_X, H + 0.23, 1.32);
  scene.add(liftSign);
  // Rooftop entrance to the same lift shaft. The illuminated sign faces the deck.
  box(1.2,2.84,2.6,COLORS.core,7.4,H+1.92,0);
  box(1.36,.15,2.78,COLORS.roof,7.4,H+3.38,0);
  box(.095,2.27,1.75,0x122739,6.77,H+1.64,-.1);
  for(const side of [-1,1]){
    box(.09,2.18,.78,0x728ea4,6.71,H+1.59,-.1+side*.413);
    box(.04,1.98,.065,0xabcbe0,6.65,H+1.58,-.1+side*.7);
  }
  box(.12,.44,1.27,0x0d2940,6.74,H+3.02,-.1);
  const floorSign=liftSign.clone();
  floorSign.material=new THREE.MeshBasicMaterial({map:labelTexture([['LIF A',139,169]],{w:512,h:256,fg:'#ffda77'}),transparent:true});
  floorSign.position.set(6.67,H+3.02,-.1);
  floorSign.rotation.y=-Math.PI/2;
  scene.add(floorSign);
  box(.1,.47,.27,0x182d40,6.74,H+1.56,1);
  const callLight=box(.09,.145,.145,0xffd661,6.65,H+1.56,1);
  callLight.material=new THREE.MeshBasicMaterial({color:0xffd661});
  const bootShade=new THREE.Mesh(new THREE.PlaneGeometry(1.62,1.04),new THREE.MeshBasicMaterial({map:glow,color:0x260c17,transparent:true,depthWrite:false}));
  bootShade.rotation.x=-Math.PI/2;

  // Laundry poles sticking out of flats, with clothes that sway.
  const clothes = [];
  const clothColors = [0xffffff, 0x3fa9f5, 0xff8fa3, 0xffc83d, 0x1f8a4c, 0xd63a31];
  const poleGeo = new THREE.CylinderGeometry(0.05, 0.05, 2.2, 6);
  poleGeo.rotateX(Math.PI / 2);
  let heroShorts = null;
  const poleSpots = [[POLE_X, POLE_FLOOR], [-4.9, 3], [1.4, 5], [4.2, 2], [-0.7, 9], [3.5, 8], [-4.2, 6]];
  poleSpots.forEach(([x, f], i) => {
    const y = floorY(f) + 0.85;
    const p = new THREE.Mesh(poleGeo, toon(COLORS.pole));
    p.position.set(x, y, FRONT + 1.15);
    p.castShadow = true;
    scene.add(p);
    for (let k = 0; k < 2; k++) {
      const shirt = k === 0;
      const g = new THREE.BoxGeometry(shirt ? 0.55 : 0.45, shirt ? 0.6 : 0.42, 0.04);
      g.translate(0, -(shirt ? 0.3 : 0.21), 0);
      const cloth = new THREE.Mesh(g, toon(clothColors[(i * 2 + k) % clothColors.length]));
      cloth.position.set(x, y - 0.02, FRONT + 0.7 + k * 0.85);
      cloth.rotation.y = Math.PI / 2;
      cloth.castShadow = true;
      cloth.userData.phase = i * 1.3 + k;
      scene.add(cloth);
      if (i === 0 && k === 1) { heroShorts = cloth; cloth.material = toon(0x3fa9f5); }
      else clothes.push(cloth);
    }
  });

  // Fairy lights along the roof edge.
  const bulbs = [];
  const bulbGeo = new THREE.SphereGeometry(0.115, 8, 6);
  const bulbColors = [0xffc83d, 0xd63a31, 0x3cc0ad, 0xffffff];
  for (let i = 0; i < 26; i++) {
    const b = new THREE.Mesh(bulbGeo, new THREE.MeshBasicMaterial({ color: bulbColors[i % 4] }));
    b.position.set(-W / 2 + 0.2 + i * ((W - 0.4) / 25), H + 0.02 - Math.sin((i % 5) / 4 * Math.PI) * 0.12, FRONT + 0.22);
    scene.add(b);
    const halo = new THREE.Sprite(glowMat(bulbColors[i % 4], 0.8));
    halo.scale.setScalar(0.85);
    b.add(halo);
    bulbs.push(b);
  }

  // Share one draw call across the four trees, even on mobile.
  const trees = [[-8.6, 3.2, 1.24], [10, 2.6, 1.06], [-9.8, -1.5, 0.8], [9.4, -2.2, 1.2]];
  const ornaments = new THREE.InstancedMesh(bulbGeo, new THREE.MeshBasicMaterial(), trees.length * 24);
  const matrix = new THREE.Matrix4();
  let index = 0;
  for (const [x, z, s] of trees) {
    const tree = new THREE.Group();
    for (let k = 0; k < 3; k++) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(1.2 - k * 0.3, 1.3, 8), toon(COLORS.tree));
      cone.position.y = 0.9 + k * 0.75;
      cone.castShadow = true;
      tree.add(cone);
      for (let j = 0; j < 8; j++) {
        const angle = j * Math.PI / 4 + k * 0.4;
        const radius = (0.96 - k * 0.24) * s;
        const height = (0.51 + k * 0.75 + 0.07 * Math.cos(angle * 3)) * s;
        matrix.makeScale(s, s, s).setPosition(x + Math.cos(angle) * radius, height, z + Math.sin(angle) * radius);
        ornaments.setMatrixAt(index, matrix);
        ornaments.setColorAt(index++, new THREE.Color(bulbColors[(j + k) % 4]));
      }
    }
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.22), new THREE.MeshBasicMaterial({ color: COLORS.ribbon }));
    star.position.y = 3.05;
    tree.add(star);
    const starGlow = new THREE.Sprite(glowMat(COLORS.ribbon, 0.8));
    starGlow.scale.setScalar(1.3);
    star.add(starGlow);
    tree.position.set(x, 0, z);
    tree.scale.setScalar(s);
    scene.add(tree);
  }

  scene.add(ornaments);

  const gift = new THREE.Group();
  box(GIFT, GIFT, GIFT, COLORS.gift, 0, 0, 0, gift);
  box(GIFT + 0.02, GIFT + 0.02, 0.1, COLORS.ribbon, 0, 0, 0, gift);
  box(0.1, GIFT + 0.02, GIFT + 0.02, COLORS.ribbon, 0, 0, 0, gift);
  const bow = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.045, 6, 12), toon(COLORS.ribbon));
  bow.position.y = GIFT / 2 + 0.08;
  gift.add(bow);
  const hook = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.45, 4), toon(0x1d2a44));
  hook.position.y = GIFT / 2 + 0.22;
  hook.visible = false;
  gift.add(hook);
  gift.position.copy(START);
  scene.add(gift);

  // Little cast for the endings: Santa (who keeps losing the parcel) and the auntie (who keeps finding it).
  function person({ body, head = 0xffd7b5, extra }) {
    const g = new THREE.Group();
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.34, 0.7, 10), toon(body));
    torso.position.y = 0.45;
    g.add(torso);
    const h = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 8), toon(head));
    h.position.y = 0.98;
    g.add(h);
    extra(g);
    g.traverse((m) => { m.castShadow = true; });
    g.scale.setScalar(0);
    scene.add(g);
    return g;
  }
  const santa = person({ body: COLORS.roof, extra: (g) => {
    box(0.62, 0.08, 0.62, 0x1d2a44, 0, 0.42, 0, g);
    const beard = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), toon(0xffffff));
    beard.position.set(0, 0.88, 0.1);
    g.add(beard);
    const hatS = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.42, 10), toon(COLORS.roof));
    hatS.position.y = 1.3;
    hatS.rotation.z = 0.3;
    g.add(hatS);
    const pom = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), toon(0xffffff));
    pom.position.set(-0.13, 1.5, 0);
    g.add(pom);
  } });
  const auntie = person({ body: 0xe0457b, extra: (g) => {
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), toon(0x3a3a48));
    bun.position.set(0, 1.18, -0.05);
    g.add(bun);
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.21, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), toon(0x3a3a48));
    hair.position.y = 1.0;
    g.add(hair);
    box(0.5, 0.06, 0.5, 0xffc83d, 0, 0.12, 0, g);
  } });
  const barrier = new THREE.Group();
  for (let i = 0; i < 5; i++) box(0.36, 0.22, 0.12, i % 2 ? 0x1d2a44 : COLORS.ribbon, CORE_X - 0.72 + i * 0.36, 0.7, 1.45, barrier);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 0.5), new THREE.MeshBasicMaterial({ map: labelTexture([['LIF ROSAK', 86, 128]], { w: 512, h: 256, bg: '#ffc83d', fg: '#1d2a44' }) }));
  sign.position.set(CORE_X, 1.35, 1.46);
  barrier.add(sign);
  barrier.visible = false;
  scene.add(barrier);


  const starGeo = new THREE.BufferGeometry();
  const starPos = new Float32Array(280 * 3);
  for (let i = 0; i < 280; i++) {
    const a = (Math.random() - 0.5) * Math.PI * 1.4;
    starPos.set([Math.sin(a) * 60, 13 + Math.random() * 19, -Math.cos(a) * 60], i * 3);
  }
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  scene.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xfff4c7, size: 0.35, fog: false, transparent: true, opacity: 0.9 })));

  // Warm moonlight behind the city. The skyline and passing sleigh occlude it.
  const moon = new THREE.Mesh(new THREE.SphereGeometry(2.05,24,16), new THREE.MeshBasicMaterial({color:0xffedbc,fog:false}));
  moon.position.set(-9.4,24.8,-68);
  const moonGlow = new THREE.Sprite(glowMat(0xffc563,.44));
  moonGlow.scale.setScalar(14);
  moon.add(moonGlow);
  scene.add(moon);

  // Pooled confetti: one instanced mesh, slots recycled, nothing allocated per vote.
  const POOL = 90;
  const confetti = new THREE.InstancedMesh(new THREE.BoxGeometry(0.16, 0.16, 0.04), new THREE.MeshBasicMaterial(), POOL);
  confetti.frustumCulled = false;
  const parts = Array.from({ length: POOL }, () => ({ life: 0, p: new THREE.Vector3(), v: new THREE.Vector3(), r: 0 }));
  let slot = 0;
  for (let i = 0; i < POOL; i++) { tmp.scale.setScalar(0); tmp.updateMatrix(); confetti.setMatrixAt(i, tmp.matrix); confetti.setColorAt(i, new THREE.Color(0xffffff)); }
  scene.add(confetti);
  const confettiColor = new THREE.Color();
  function emit(at, colors, n, speed) {
    for (let k = 0; k < n; k++) {
      const q = parts[slot];
      q.life = 1;
      q.p.copy(at);
      q.v.set((Math.random() - 0.5) * speed, Math.random() * speed * 0.8 + speed * 0.4, (Math.random() - 0.5) * speed);
      q.r = Math.random() * 6;
      confetti.setColorAt(slot, confettiColor.set(colors[k % colors.length]));
      slot = (slot + 1) % POOL;
    }
    confetti.instanceColor.needsUpdate = true;
    kick();
  }
  let shake = 0;
  // Sparkle trail: a small pool of glow sprites dropped behind the parcel while it is moving fast.
  const trail = Array.from({ length: 28 }, () => {
    const sp = new THREE.Sprite(glowMat(COLORS.ribbon, 0.9));
    sp.visible = false;
    sp.userData.life = 0;
    scene.add(sp);
    return sp;
  });
  let trailSlot = 0;
  const lastGift = new THREE.Vector3().copy(START);
  let giftScale = 1;
  let lastDing = 0;
  let shakeY = 0;

  const estate = buildEstate(scene, toon, glowMat);
  const updateGarlands = decorate(scene, glowMat, H);
  const controls = new OrbitControls(camera, canvas);
  Object.assign(controls, {
    enableDamping: true, dampingFactor: 0.08, enablePan: false, enableZoom: false, rotateSpeed: 0.6,
    minPolarAngle: 0.95, maxPolarAngle: 1.5, minAzimuthAngle: -1.15, maxAzimuthAngle: 1.15
  });
  // OrbitControls claims every touch; pan-y hands vertical swipes back to the page so the stage never traps scrolling.
  canvas.style.touchAction = 'pan-y';
  const baseTarget = new THREE.Vector3(1.2, 6.04, 0);
  const focus = { waiting: baseTarget, tie: new THREE.Vector3(1.8, 6.4, 1), lift: new THREE.Vector3(3.6, 6.2, 0.5), pole: new THREE.Vector3(-1.5, 4.2, 2), round: baseTarget, empty: new THREE.Vector3(0.5, 4, 1) };
  focus.tie = new THREE.Vector3(-1.5, 5.5, 1);
  controls.target.copy(baseTarget);
  let idleSince = 0;
  let touched = false;
  controls.addEventListener('start', () => { idleSince = Infinity; touched = true; stage.classList.add('touched'); });
  controls.addEventListener('end', () => { idleSince = timer.getElapsed(); });

  const chip = stage.querySelector('.liftChip');
  let route = 'waiting';
  let routeStart = 0;
  let from = START.clone();
  let hopStart = -10;

  // Idle and voting show the whole estate; an ending dollies in so the disaster reads.
  let baseDist = 30;
  const WIDE = 1.47;
  function fit() {
    const w = stage.clientWidth;
    const h = stage.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const half = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const dist = Math.max(9 / half, 11.45 / (half * camera.aspect));
    const dir = camera.position.clone().sub(controls.target);
    if (dir.lengthSq() < 0.01) dir.set(0.42, 0.2, 1);
    camera.position.copy(controls.target).add(dir.setLength(dist * WIDE));
    baseDist = dist;
    controls.minDistance = dist * 0.9;
    controls.maxDistance = dist * 1.9;
    camera.updateProjectionMatrix();
    // Phones see the block smaller, so the parcel (the thing to watch) grows to stay readable.
    giftScale = camera.aspect < 1.4 ? 1.4 : 1;
    gift.scale.setScalar(giftScale);
  }

  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  let down = null;
  canvas.addEventListener('pointerdown', (e) => { down = [e.clientX, e.clientY]; });
  canvas.addEventListener('pointerup', (e) => {
    if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return;
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    if (ray.intersectObject(gift, true).length) hopStart = timer.getElapsed();
  });

  const timer = new THREE.Timer();
  const v = new THREE.Vector3();
  const auntieSpot = new THREE.Vector3(CORE_X - 1.5, floorY(LIFT_TARGET) + 0.06, FRONT + 0.25);
  const shortsHome = heroShorts ? heroShorts.position.clone() : new THREE.Vector3();
  const voidDeck = new THREE.Vector3(-1.5, GIFT / 2, 1.2);
  const ENDS = { lift: duration, pole: duration, tie: 7.2, empty: 1.4 };
  let endingFired = false;
  const pop = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2);
  function stairs(t) {
    // Zigzag up the outside of the gable end, one flight per storey.
    const flights = LIFT_TARGET;
    const k = Math.min(Math.max(t, 0) / 5.5, 1) * flights;
    const f = Math.floor(Math.min(k, flights - 1e-6));
    const w = k - f;
    // Climbs the front corridors, crossing back and forth like the stairwell would.
    const x = f % 2 ? -1.6 - w * 3.6 : -5.2 + w * 3.6;
    return v.set(x, floorY(Math.min(k, flights)) + 0.05, FRONT + 0.25);
  }

  function arc(a, b, k, lift) {
    v.lerpVectors(a, b, ease(k));
    v.y += Math.sin(Math.min(k, 1) * Math.PI) * lift;
    return v;
  }

  function poseGift(t, now) {
    let carFloor = null;
    let swing = 0;
    let spin = 0;
    hook.visible = false;
    santa.scale.setScalar(0);
    auntie.scale.setScalar(0);
    barrier.visible = route === 'tie';
    if (heroShorts) {
      heroShorts.scale.setScalar(1);
      heroShorts.position.copy(shortsHome);
      heroShorts.rotation.set(0, Math.PI / 2, Math.sin(now * 2.4) * 0.22);
    }
    if (route === 'waiting' || route === 'round') {
      v.lerpVectors(from, START, ease(t / 0.8));
      if (route === 'round') {
        // Nervous parcel: jitters harder as the round runs.
        const j = 0.05 + Math.min(t / 12, 1) * 0.12;
        v.x += Math.sin(now * 37) * j;
        v.y += Math.abs(Math.sin(now * 9)) * 0.25;
        spin = Math.sin(now * 23) * 0.15;
      } else v.y += Math.abs(Math.sin(now * 3)) * 0.3;
    } else if (route === 'lift') {
      // Wide establishing view after the handoff, also used on a reload.
      carFloor=LIFT_TARGET;
      auntie.scale.setScalar(1.25);
      auntie.position.copy(auntieSpot);
      auntie.rotation.y=-.58;
      v.copy(auntieSpot).add(new THREE.Vector3(-.41,.45,.32));
      santa.scale.setScalar(1.2);
      santa.position.set(CORE_X,floorY(LIFT_TARGET)+.06,1.95);
      santa.rotation.y=-.51;
    } else if (route === 'pole') {
      // Hold the parcel at the destination once the close-up has finished.
      v.set(1.48,floorY(LIFT_TARGET)+.47,FRONT+1.12);
      if(heroShorts)heroShorts.scale.setScalar(0);
    } else if (route === 'tie') {
      // Lift broken: Santa takes the stairs, parcel overhead, slowly.
      santa.scale.setScalar(pop(t / 0.4));
      if (t < 1.2) santa.position.lerpVectors(START, new THREE.Vector3(-5.2, 0.05, FRONT + 0.25), ease(t / 1.2));
      else santa.position.copy(stairs(t - 1.2));
      santa.rotation.y = 0.3;
      santa.position.y += Math.abs(Math.sin(now * 8)) * 0.06;
      v.copy(santa.position).add(new THREE.Vector3(0, 1.85 + Math.sin(now * 8) * 0.05, 0));
      if (t > 6.7) santa.rotation.z = Math.sin(now * 3) * 0.15;
    } else {
      arc(from, voidDeck, t / 1.2, 0.8);
    }
    if (!endingFired && ENDS[route] && t >= ENDS[route]) {
      endingFired = true;
      onEnding?.(route);
    }
    const hop = now - hopStart;
    if (hop < 0.6) { v.y += Math.sin((hop / 0.6) * Math.PI) * 1.1; spin += (hop / 0.6) * Math.PI * 2; }
    v.y += (giftScale - 1) * GIFT / 2;
    gift.position.copy(v);
    gift.rotation.set(swing, spin, 0);
    return carFloor;
  }

  let visible = true;
  // Travel across the roof in world space so the orbit camera sees the
  // same pass from every angle. Synchronise to the fireworks, even on resume.
  let sleigh, night;
  const shade=new THREE.MeshBasicMaterial({map:glow,color:0x290b10,transparent:true,depthWrite:false});
  const shadows=new THREE.Group();
  for(const [x,w,d] of [[1.9,3.7,1.7],[-.1,1.85,1],[-2.11,1.85,1]]){
    const patch=new THREE.Mesh(new THREE.PlaneGeometry(w,d),shade);
    patch.rotation.x=-Math.PI/2;
    patch.position.x=x;
    shadows.add(patch);
  }
  function ensureSleigh(){
    if(!sleigh){
      sleigh=buildSleigh();
      scene.add(sleigh.group);
    }
    sleigh.group.visible=true;
    return sleigh;
  }
  const flightCamera=camera.clone();
  const grass=ground.material;
  const asphalt=new THREE.MeshBasicMaterial({color:0x0a2432});
  controls.addEventListener('start',()=>{ if(stage.hasAttribute('data-ride')) ride.end(); });
  function chase(t){
    if(!night){night=chaseSet(scene);night.add(shadows,bootShade);}
    night.visible=true;
    ground.material=asphalt;
    const {point,orientation,eye,aim,bank,rest}=chasePose(t);
    const {group,pose}=ensureSleigh();
    group.position.copy(point);
    group.rotation.copy(orientation);
    group.scale.setScalar(SLEIGH_SCALE);
    const seconds=Math.max(0,t-CHASE_SECONDS);
    pose(t,rest,seconds);
    const {hips,step}=rooftop(seconds);
    bootShade.position.set(point.x-hips.x*SLEIGH_SCALE,H+.512,point.z-hips.z*SLEIGH_SCALE);
    bootShade.material.opacity=step*.88;
    callLight.material.color.setHex(seconds>=10?0x6bffac:0xffcd4d);
    santa.visible=false;
    shadows.position.set(point.x,H+.51,point.z);
    shade.opacity=.85*THREE.MathUtils.smoothstep(t,22.88,24);
    shadows.visible=shade.opacity>0;
    ride.caption(t,landmark(t));
    const pull=THREE.MathUtils.smoothstep(t,CHASE_SECONDS+10.6,CHASE_SECONDS+12);
    flightCamera.copy(camera);
    const normalFov=THREE.MathUtils.lerp(53,41,THREE.MathUtils.smoothstep(t,18,24));
    flightCamera.fov=THREE.MathUtils.lerp(normalFov,camera.fov,pull);
    flightCamera.updateProjectionMatrix();
    flightCamera.position.copy(eye).lerp(camera.position,pull);
    flightCamera.lookAt(aim.lerp(controls.target,pull));
    flightCamera.rotateZ(-bank*.3);
    return flightCamera;
  }
  function flyAboveRoof(elapsed) {
    const progress=flyoverProgress(elapsed,reducedMotion);
    if(progress===null){
      if(sleigh) sleigh.group.visible=false;
      return;
    }
    const {group,pose}=ensureSleigh();
    const span=Math.max(26,baseDist*WIDE*.32*camera.aspect+9);
    const x=(progress*2-1)*span;
    const z=1.85*Math.cos(progress*2*Math.PI)+1.95;
    group.position.set(1+x,14.66+.16*Math.sin(progress*Math.PI*3),z);
    group.rotation.set(.12,-.18+.32*Math.sin(progress*Math.PI*2),.09*Math.cos(progress*Math.PI*3));
    group.scale.setScalar(camera.aspect<1.42 ? 1.53 : 1.36);
    pose(reducedMotion ? 0 : elapsed);
  }
  // Descend from a wide aerial view and settle into the player's current
  // orbit, without modifying the controls or fighting a deliberate drag.
  const arrivalCamera=camera.clone();
  let descent=-Infinity;
  controls.addEventListener('start',()=>{descent=-Infinity;});
  function renderArrival(){
    const f=(performance.now()-descent)/5000;
    if(f>=1 || reducedMotion) return camera;
    const weight=(1-f)*(1-f)*(1+2*f);
    arrivalCamera.copy(camera);
    const offset=camera.position.clone().sub(controls.target);
    const angle=new THREE.Spherical().setFromVector3(offset);
    angle.theta-=.68*weight;
    angle.phi+=(.57-angle.phi)*weight;
    angle.radius*=1+.45*weight;
    const aim=controls.target.clone();
    aim.y+=3*weight;
    arrivalCamera.position.copy(aim).add(offset.setFromSpherical(angle));
    arrivalCamera.lookAt(aim);
    return arrivalCamera;
  }
  let delivery, finale=null;
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const speaker=stage.querySelector('.speaker'),line=stage.querySelector('.dialogue');
  const location=stage.querySelector('.shotName');
  function finishFilm(cancel=false){
    if(!finale)return;
    const {preview}=finale;
    finale=null;
    sound.stopFilm();
    stage.removeAttribute('data-finale');
    controls.enabled=true;
    if(!cancel && !preview){
      endingFired=true;
      onEnding?.(route);
    }
    if(stage.querySelector('.filmActions').contains(document.activeElement))stage.focus({preventScroll:true});
  }
  function playFilm(choice,preview=false){
    if(!['lift','pole'].includes(choice)||motion.matches||paused)return false;
    delivery??=buildDelivery(labelTexture,glow);
    ride.end();
    controls.enabled=false;
    finale={choice,preview,start:null};
    speaker.textContent=line.textContent=location.textContent='';
    stage.dataset.finale=choice;
    stage.scrollIntoView({behavior:'instant',block:'center'});
    stage.focus({preventScroll:true});
    kick();
    return true;
  }
  function drawFilm(){
    const {choice,preview}=finale;
    const ms=performance.now();
    finale.start??=ms;
    const clock=(ms-finale.start)/1000;
    if(visible && !document.hidden && clock<duration) sound.film(choice,language,clock);
    const elapsed=sound.filmTime(choice,language,clock);
    if(elapsed>=duration || motion.matches){
      finishFilm();
      return false;
    }
    const [who,words]=dialogue(choice,elapsed);
    if(line.textContent!==words){
      speaker.textContent=who;
      line.textContent=words;
    }
    const lift=choice==='lift';
    const floor=Math.round(lift?liftBeat(elapsed).floor:8+poleBeat(elapsed).y/levelHeight);
    const place=(preview?tr('Pratonton')+' · ':'')+tr(lift?'LIF A':'Ampaian')+' · '+(floor===11?tr('Bumbung'):tr('Tingkat {0}',floor));
    if(location.textContent!==place)location.textContent=place;
    delivery(renderer,camera.aspect,choice,elapsed,mouthAt(choice,elapsed,language));
    return true;
  }
  stage.querySelector('#skipEnding').addEventListener('click',()=>finishFilm());
  document.addEventListener('keydown',e=>{if(e.key==='Escape' && finale)finishFilm();});
  motion.addEventListener('change',()=>{if(motion.matches)finishFilm();});
  let paused = false;
  let raf = 0;
  function frame() {
    raf = 0;
    timer.update();
    if(finale && drawFilm()){
      kick();
      return;
    }
    const dt = Math.min(timer.getDelta(), 0.05);
    const now = timer.getElapsed();
    const t = reducedMotion ? 99 : now - routeStart;

    const carFloor = poseGift(t, reducedMotion ? 0 : now);
    const carTarget = carFloor ?? 0;
    liftCar.position.y = carFloor !== null ? floorY(carFloor) + 0.45 : THREE.MathUtils.lerp(liftCar.position.y, floorY(carTarget) + 0.45, 0.05);
    if (carFloor !== null && Number.isInteger(carFloor) && carFloor > 0 && carFloor !== lastDing) {
      lastDing = carFloor;
      onLiftFloor?.(carFloor);
    }
    if (!reducedMotion) {
      const speed = gift.position.distanceTo(lastGift) / Math.max(dt, 1e-3);
      if (speed > 2.5 && Math.random() < 0.7) {
        const sp = trail[trailSlot];
        trailSlot = (trailSlot + 1) % trail.length;
        sp.position.copy(gift.position).add(v.set((Math.random() - 0.5) * 0.3, (Math.random() - 0.5) * 0.3, 0));
        sp.userData.life = 1;
        sp.visible = true;
      }
      for (const sp of trail) {
        if (!sp.visible) continue;
        sp.userData.life -= dt / 0.5;
        if (sp.userData.life <= 0) sp.visible = false;
        else sp.scale.setScalar(0.55 * sp.userData.life * giftScale);
      }
    }
    lastGift.copy(gift.position);
    if (chip) {
      const show = route === 'lift' && carFloor !== null;
      chip.hidden = !show;
      if (show) chip.textContent = `${tr('LIF A')} ${carFloor < LIFT_TARGET ? '▲' : '●'} ${Math.max(1, Math.round(carFloor))}`;
    }

    if (!reducedMotion) {
      for (const c of clothes) c.rotation.z = Math.sin(now * 2.4 + c.userData.phase) * 0.22;
      bulbs.forEach((b, i) => b.scale.setScalar(0.8 + 0.4 * (0.5 + 0.5 * Math.sin(now * 4 + i * 1.7))));
      estate.update(now);
      updateGarlands(now);
      if (turnout < 0 && Math.random() < dt * 1.5) {
        const i = Math.floor(Math.random() * windows.count);
        const on = Math.random() < 0.5;
        setWindow(i, on, winColors[on ? 1 : 0]);
        windows.instanceColor.needsUpdate = true;
        halos.instanceMatrix.needsUpdate = true;
      }
      if (now - idleSince > 2.5) {
        const off = camera.position.clone().sub(controls.target);
        const sph = new THREE.Spherical().setFromVector3(off);
        sph.theta += (VIEW_ANGLE + Math.sin(now * 0.2) * 0.044 - sph.theta) * 0.01;
        camera.position.copy(controls.target).add(v.setFromSpherical(sph));
      }
    }

    let alive = false;
    parts.forEach((q, i) => {
      if (q.life > 0) {
        q.life -= dt / 0.9;
        q.v.y -= 9 * dt;
        q.p.addScaledVector(q.v, dt);
        tmp.position.copy(q.p);
        tmp.rotation.set(q.r + now * 6, q.r * 2 + now * 4, 0);
        tmp.scale.setScalar(Math.max(q.life, 0));
        alive = true;
      } else tmp.scale.setScalar(0);
      tmp.updateMatrix();
      confetti.setMatrixAt(i, tmp.matrix);
    });
    confetti.instanceMatrix.needsUpdate = true;
    camera.position.y -= shakeY;
    shake = Math.max(0, shake - dt * 2.5);
    shakeY = Math.sin(now * 70) * shake * 0.25;
    camera.position.y += shakeY;
    core.material = toon(route === 'lift' ? COLORS.coreLit : COLORS.core);
    {
      const close = showTime()===null && !endingFired && !!ENDS[route];
      const want = baseDist * (close ? 1 : WIDE);
      const off = camera.position.clone().sub(controls.target);
      const len = off.length();
      camera.position.copy(controls.target).add(off.setLength(len + (want - len) * (reducedMotion ? 1 : 0.03)));
    }
    const goal = endingFired || showTime()!==null ? baseTarget : focus[route] ?? baseTarget;
    const delta = goal.clone().sub(controls.target).multiplyScalar(reducedMotion ? 1 : 0.04);
    controls.target.add(delta);
    camera.position.add(delta);
    controls.update();
    const flight=ride?.time()??null;
    if(flight!==null) renderer.render(scene,chase(flight));
    else {
      if(night?.visible){night.visible=false;santa.visible=true;callLight.material.color.setHex(0xffcd4d);}
      ground.material=grass;
      flyAboveRoof(route==='round'?null:showTime());
      renderer.render(scene,renderArrival());
    }
    kick();
  }
  const kick = () => { if (!raf && visible && !paused && !document.hidden) { raf = requestAnimationFrame(frame); } };

  new ResizeObserver(() => { fit(); kick(); }).observe(stage);
  function updateVisibility(){
    if(!visible || document.hidden) sound.stopFilm();
    kick();
  }
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; updateVisibility(); }).observe(stage);
  document.addEventListener('visibilitychange', updateVisibility);
  camera.position.set(baseTarget.x + Math.sin(VIEW_ANGLE)*24, 8.8, Math.cos(VIEW_ANGLE)*24);
  fit();
  kick();

  return {
    setRoute(next, { instant = false } = {}) {
      if (next === route) return;
      finishFilm(true);
      from = next === 'round' || next === 'waiting' ? gift.position.clone() : START.clone();
      route = next;
      lastDing = 0;
      const winning=next==='lift'||next==='pole';
      endingFired = false;
      routeStart = timer.getElapsed() - (instant || winning ? 99 : 0);
      const ballot=stage.nextElementSibling.getBoundingClientRect();
      const engaged=stage.getBoundingClientRect().top<innerHeight && ballot.bottom>0;
      if(winning && !instant && engaged && !document.hidden && !document.querySelector('dialog[open]'))playFilm(next);
      if (!touched) idleSince = timer.getElapsed();
      kick();
    },
    descend(){ descent=performance.now(); kick(); },
    setPaused(p) { paused = p; if(p)finishFilm(); kick(); },
    previewEnding(next){playFilm(next,true);},
    replay() {
      from = START.clone();
      lastDing = 0;
      endingFired = false;
      const winning=route==='lift'||route==='pole';
      routeStart = timer.getElapsed()-(winning?99:0);
      if(winning)playFilm(route);
      kick();
    },
    setTurnout(n) {
      if (n === turnout) return;
      turnout = n;
      if (n >= 0) lightTurnout(n);
      kick();
    },
    // Small burst at the parcel for every new vote, in the vote's colour.
    burst(choice) {
      if (reducedMotion) return;
      emit(gift.position, choice === 'lift' ? [COLORS.gift, COLORS.ribbon] : choice === 'pole' ? [COLORS.curtain, COLORS.ribbon] : [COLORS.ribbon, 0xffffff], 12, 4);
    },
    // Lead change: bigger three-colour confetti and a short camera kick.
    celebrate() {
      if (reducedMotion) return;
      emit(gift.position.clone().setY(gift.position.y + 0.5), [COLORS.gift, COLORS.curtain, COLORS.ribbon], 45, 7);
      shake = 0.6;
    }
  };
}
