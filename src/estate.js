import * as THREE from 'three';
import { buildCity } from './city.js';
import { buildLrt } from './lrt.js';

// Stylized KL: apartment blocks, a warung, an LRT, and a city skyline. Low-poly, one texture, no external assets.
function facadeTexture(colors) {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = colors.wall;
  g.fillRect(0, 0, 128, 128);
  g.fillStyle = '#ffffff';
  for (let y = 0; y < 128; y += 16) g.fillRect(0, y + 13, 128, 3);
  for (let y = 0; y < 128; y += 16) {
    for (let x = 4; x < 128; x += 16) {
      g.fillStyle = Math.random() < 0.35 ? '#ffc83d' : '#4a5684';
      g.fillRect(x, y + 3, 9, 7);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function buildEstate(scene, toon, glowMat) {
  const group = new THREE.Group();
  scene.add(group);
  const add = (geo, mat, x, y, z, parent = group) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = m.receiveShadow = true;
    parent.add(m);
    return m;
  };

  // Neighbour blocks: Malaysian apartment slabs with a painted top band, facing the courtyard.
  const palettes = [
    { wall: '#f3d9c9', band: 0x3cc0ad }, { wall: '#d9e6f5', band: 0xd63a31 },
    { wall: '#f6ead6', band: 0x6c8ed9 }, { wall: '#e6f0d8', band: 0xff9f80 }, { wall: '#f5dbe4', band: 0x1f8a4c }
  ];
  const blocks = [[-33, -16, 0.55, 10], [35, -16, -0.5, 11], [-36, 4, 1.2, 9], [37, 2, -1.3, 10]];
  blocks.forEach(([x, z, rot, floors], i) => {
    const p = palettes[i % palettes.length];
    const tex = facadeTexture(p);
    const w = 12, d = 4, h = floors;
    tex.repeat.set(1.5, h / 8);
    const mat = new THREE.MeshToonMaterial({ map: tex });
    const b = new THREE.Group();
    add(new THREE.BoxGeometry(w, h, d), [toon(0xe9dcc4), toon(0xe9dcc4), toon(p.band), toon(0xe9dcc4), mat, mat], 0, h / 2 + 1.2, 0, b);
    add(new THREE.BoxGeometry(w - 0.8, 1.2, d - 0.8), toon(0x4b5a7a), 0, 0.6, 0, b);
    add(new THREE.BoxGeometry(w + 0.3, 0.5, d + 0.3), toon(p.band), 0, h + 1.45, 0, b);
    add(new THREE.BoxGeometry(1.8, h + 1.6, 2.2), toon(0xe9dcc4), w / 2 + 0.9, (h + 1.6) / 2, 0, b);
    b.position.set(x, 0, z);
    b.rotation.y = rot;
    group.add(b);
  });

  // Warung makan: open pavilion with a pitched roof and a row of tables.
  const hawker = new THREE.Group();
  add(new THREE.BoxGeometry(9, 0.2, 6), toon(0xb9c6dd), 0, 0.1, 0, hawker);
  for (const px of [-4, 0, 4]) for (const pz of [-2.6, 2.6]) add(new THREE.CylinderGeometry(0.15, 0.15, 2.6, 6), toon(0xe9dcc4), px, 1.3, pz, hawker);
  const roof = add(new THREE.ConeGeometry(6.4, 1.8, 4), toon(0xd63a31), 0, 3.4, 0, hawker);
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(1.05, 1, 0.75);
  for (const tx of [-2.5, 0, 2.5]) for (const tz of [-1.2, 1.2]) add(new THREE.CylinderGeometry(0.5, 0.5, 0.08, 10), toon(0xffffff), tx, 0.8, tz, hawker);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(4, 0.8), new THREE.MeshBasicMaterial({ map: labelTex('WARUNG MAKAN') }));
  sign.position.set(0, 2.75, 3.05);
  hawker.add(sign);
  hawker.position.set(-13, 0, 10);
  hawker.rotation.y = 0.5;
  group.add(hawker);

  // Playground: slide, swings frame, and a dragon-ish arch in bright colours.
  const play = new THREE.Group();
  add(new THREE.CylinderGeometry(3.2, 3.2, 0.12, 20), toon(0xff9f80), 0, 0.06, 0, play);
  add(new THREE.BoxGeometry(1.2, 1.6, 1.2), toon(0xffc83d), -1, 0.8, 0, play);
  const slide = add(new THREE.BoxGeometry(0.8, 0.1, 2.4), toon(0x3cc0ad), -1, 0.9, 1.7, play);
  slide.rotation.x = 0.55;
  for (let i = 0; i < 4; i++) {
    const seg = add(new THREE.TorusGeometry(0.7, 0.18, 6, 12, Math.PI), toon(i % 2 ? 0xd63a31 : 0x1f8a4c), 1.2 + i * 0.5, 0, -0.6, play);
    seg.rotation.y = Math.PI / 2;
  }
  play.position.set(13, 0, 10);
  group.add(play);

  const updateCity = buildCity(scene, glowMat);
  const updateLrt = buildLrt(scene, glowMat);
  return {
    update(now) {
      updateCity(now);
      updateLrt(now);
    }
  };
}

function labelTex(text) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 100;
  const g = c.getContext('2d');
  g.fillStyle = '#1d2a44';
  g.fillRect(0, 0, 512, 100);
  g.fillStyle = '#ffc83d';
  g.font = '700 64px "Plus Jakarta Sans", sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, 256, 54);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
