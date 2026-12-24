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
  const skyline = scenery(city, 'Toa Payoh at dusk');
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

  // Marina Bay Sands. Three glazed towers and the long cantilevered SkyPark.
  const beacons=[];
  for(const x of [-24.65,-20.65,-16.65]){
    box(0x245479,x,9.4,-36,3.18,18.8,2.45);
    for(const side of [-1,1])box(0xffebbe,x+side*1.53,9.4,-34.76,.17,18.8,.22);
    for(let i=0;i<38;i++){
      box(i%4?0x7ed2ec:0xffce86,x,1+i*.47,-34.72,2.91,.085,.08);
      box(0xffeedb,x+.66,1+i*.47,-36,3.4-i*.014,.09,2.59);
    }
  }
  for(let j=0;j<3;j++)box([0xefd4a8,0xfff3cc,0x60d5e9][j],-20.9,18.93+j*.32,-36,14.4+j*.93,.34,3.5);
  for(let j=0;j<17;j++)tier(0x279876,-27+j*.78,20,-36,.37,.19,.75,7);
  // Singapore Flyer. The gondolas stay level as the rim turns.
  const wheel=new THREE.Group();
  wheel.position.set(20,15.6,-36);
  wheel.rotation.y=-.54;
  city.add(wheel);
  for(const side of [-1,1])box(0xc7dfeb,20+side*1.4,7.8,-36,.38,16,.5,0,side*.18);
  const rim=scenery(wheel,'Singapore Flyer');
  const pods=[];
  for(let i=0;i<28;i++){
    const a=i*Math.PI/14, x=Math.cos(a), y=Math.sin(a);
    rim.box(0xffc687,5.1*x,5.1*y,0,.18,1.2,.28,0,a);
    if(!(i%2))rim.box(0xa3cbed,2.55*x,2.55*y,0,5.1,.044,.07,0,a);
    const pod=new THREE.Mesh(new THREE.BoxGeometry(.79,.38,.52),new THREE.MeshBasicMaterial({color:i%2?0x50efff:0xff8293}));
    city.add(pod);pods.push(pod);
  }
  rim.disc(0xffddb0,0,0,0,.6,.9);
  rim.finish();
  // Gardens by the Bay. Radiating trusses carry the illuminated canopies.
  for(const [x,z,h,r] of [[29,-44,22,3.2],[34,-42,16,2.4],[24,-48,17,2.8]]){
    tier(0x5d357c,x,h*.43,z,1.42,.54,h*.86);
    tier(0x773c91,x,h-1.45,z,.51,r,2.9,18);
    tier(0xff8ce3,x,h,z,r,r,.19,24);
    tier(0x98fdca,x,h+.2,z,r*.74,r*.69,.26,24);
    for(let i=0;i<18;i++){
      const a=i*Math.PI/9;
      for(let j=0;j<=25;j++){
        const t=j/25,d=.6+.71*(1-t)+(r-.6)*t**7;
        box(i%2?0xff70ce:0xb996ff,x+Math.cos(a)*d,h*t,z+Math.sin(a)*d,.13,1,.13);
      }
    }
    beacons.push(light(city,x,h+.5,z,0xff52ac,7,.83));
  }
  skyline.finish();
  return now=>{
    wheel.rotation.z=now*.046;
    pods.forEach((pod,i)=>{
      // Transform the local rim position without tilting the cabin.
      pod.position.set(5.1*Math.cos(i*Math.PI/14),5.1*Math.sin(i*Math.PI/14),.18).applyEuler(wheel.rotation).add(wheel.position);
    });
    beacons.forEach((b,i)=>b.material.opacity=.68+.23*Math.sin(now*2+i));
  };
}
