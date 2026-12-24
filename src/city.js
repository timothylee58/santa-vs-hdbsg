import * as THREE from 'three';

// Each set of fixed, low-poly details shares a single vertex-coloured mesh.
// Moving trains reuse the same geometry and material.
export function scenery(parent, name) {
  const xyz = [], rgb = [];
  const color = new THREE.Color();
  const cube = new THREE.BoxGeometry();
  const point = new THREE.Vector3();
  const normal = new THREE.Vector3();
  const rotation = new THREE.Euler();
  function draw(geo, tint, x, y, z, w, h, d, angle = 0, tilt = 0) {
    rotation.set(0, angle, tilt);
    color.set(tint);
    const { position, normal: normals } = geo.attributes;
    for (let i = 0; i < geo.index.count; i++) {
      const j = geo.index.getX(i);
      point.fromBufferAttribute(position, j);
      point.set(point.x*w, point.y*h, point.z*d).applyEuler(rotation);
      xyz.push(x + point.x, y + point.y, z + point.z);
      normal.fromBufferAttribute(normals, j).applyEuler(rotation);
      const light = 0.78 + normal.z * 0.18 + normal.y * 0.2 - normal.x * 0.25;
      rgb.push(color.r * light, color.g * light, color.b * light);
    }
  }
  return {
    box: (...args) => draw(cube, ...args),
    tier(tint, x, y, z, bottom, top, height, sides = 12, angle = 0) {
      const cylinder = new THREE.CylinderGeometry(top, bottom, height, sides);
      draw(cylinder, tint, x, y, z, 1, 1, 1, angle);
    },
    disc(tint, x, y, z, radius, depth) {
      const disc = new THREE.CylinderGeometry(radius, radius, depth, 14).rotateX(Math.PI/2);
      draw(disc, tint, x, y, z, 1, 1, 1);
    },
    finish() {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(xyz, 3));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(rgb, 3));
      const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({vertexColors:true, fog:false}));
      mesh.name = name;
      parent.add(mesh);
      return mesh;
    }
  };
}

export const VIEW_ANGLE = 0.16;

export function buildCity(scene, glowMat) {
  const city = new THREE.Group();
  city.position.x = 1.2;
  city.rotation.y = VIEW_ANGLE;
  scene.add(city);
  const skyline = scenery(city, 'Kuala Lumpur at dusk');
  const { box, tier } = skyline;
  function light(parent, x, y, z, color, size, alpha) {
    const halo = new THREE.Sprite(glowMat(color, alpha));
    halo.position.set(x, y, z);
    halo.scale.setScalar(size);
    parent.add(halo);
    return halo;
  }

  // Two layers of office windows, set back from the railway.
  let seed = 1225;
  const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (let layer = 0; layer < 2; layer++) {
    for (let x = -95; x < 96;) {
      const w = 2 + rand() * 4;
      const z = layer ? -26 : -50;
      const h = layer ? 4 + rand() * 5 : 7 + rand() * 8;
      const wall = layer ? 0x112844 : 0x254467;
      box(wall, x, h/2, z, w, h, 3);
      box(wall, x, h, z, w*.66, .6, 2);
      for (let j = 0; j < 3; j++) {
        for (let y = 3; y < h - .4; y += .8) {
          if (rand() > .55) continue;
          box(rand() < .35 ? 0xffd688 : 0x69b5d4, x + (j-1)*w*.27, y, z+1.5, w*.15, .24, .05);
        }
      }
      x += w + .45;
    }
  }

  // Petronas: fluted steel bands, stepped crowns and a braced double-deck bridge.
  const beacons = [];
  const silver = 0xc6f4ff, glass = 0x31618d, gold = 0xffce62;
  const z = -36;
  for (const x of [-23.55, -17.75]) {
    for (const [y, top, radius] of [[0,13,2.12],[13,15.5,1.85],[15.5,17.5,1.55],[17.5,19.1,1.2],[19.1,20.3,.85],[20.3,21,.5]]) {
      const h = top - y;
      tier(glass, x, y+h/2, z, radius, radius, h, 16);
      for (let i = y+.13; i < top; i += .43) {
        tier(silver, x, i, z, radius+.065, radius+.065, .13, 16);
      }
      for (let i = 0; i < 8; i++) {
        const angle = i * Math.PI / 4;
        box(0x8adfff, x+Math.sin(angle)*radius, y+h/2, z+Math.cos(angle)*radius, .115, h, .115);
      }
    }
    tier(silver, x, 21.5, z, .48, .14, 1);
    tier(0xfff3bc, x, 22.8, z, .105, .045, 1.65);
    beacons.push(light(city, x, 23.6, z, gold, 1.8, .9));
    light(city, x, 18, z+1.7, 0x75d6ff, 6, .38);
  }
  box(0x79bed8,-20.65,11.8,z,5.8,1,1.2);
  for (const y of [11.35,11.8,12.25]) box(0xfff7db,-20.65,y,z,5.8,.15,1.32);
  for (const side of [-1,1]) box(silver,-20.65+side*1.25,10.4,z,.16,3,.2,0,side*.8);

  // Menara KL: tapering shaft, lit observation decks and the striped mast.
  const mx = 20;
  tier(0xaacbdf,mx,7.5,z,1.1,.52,15);
  tier(0xffb64d,mx,15.9,z,.72,2.72,1.85,20);
  tier(0x203956,mx,17.5,z,2.72,2.84,1.4,20);
  for (const y of [16.85,17.48,18.14]) tier(0xffe495,mx,y,z,2.93,2.93,.22,20);
  tier(0xe95542,mx,18.65,z,2.88,1.05,.9,20);
  tier(0xffedc7,mx,19.35,z,1,.56,.65);
  for (let i=0; i<10; i++) tier(i%2 ? 0xff6154 : 0xffecbb,mx,19.9+i*.45,z,.21-i*.013,.21-i*.013,.46,8);
  beacons.push(light(city,mx,24.35,z,0xff4d2b,2.2,1));
  light(city,mx,17.25,z+3,0xffab37,7,.64);

  // A faceted blue skyscraper to the right of the tower.
  const tx = 29;
  tier(0x3467a1,tx,7.6,-44,3.9,2.2,15.2,5);
  tier(0x77bfe8,tx,16.75,-44,2.2,.26,3.1,5);
  box(0xcceafa,tx,19,-44,.12,3.7,.12);
  for (let i=-1;i<=1;i++) box(0x86cfe9,tx+i*1.52,9,-41.55,.14,12,.1,0,i*.07);
  skyline.finish();

  return (now) => {
    beacons.forEach((b, i) => { b.material.opacity = .72 + .26 * Math.sin(now * 2.8 + i * .25); });
  };
}
