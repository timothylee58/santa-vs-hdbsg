import * as THREE from 'three';
import { scenery } from './city.js';

// A stitched Jalur Gemilang hanging from the railing.
function balconyFlag() {
  const canvas = document.createElement('canvas');
  canvas.width = 560;
  canvas.height = 280;
  const g = canvas.getContext('2d');
  g.fillStyle = '#fff';
  g.fillRect(0,0,560,280);
  g.fillStyle = '#eb3033';
  for (let row = 0; row < 14; row+=2) g.fillRect(0,row*20,560,20);
  g.fillStyle = '#102c75';
  g.fillRect(0,0,280,160);
  function disc(x,y,r,color) {
    g.fillStyle = color;
    g.beginPath();
    g.arc(x,y,r,0,Math.PI*2);
    g.fill();
  }
  disc(114,80,60,'#ffdc44');
  disc(128,80,54,'#102c75');
  g.beginPath();
  for (let i=0;i<28;i++) {
    const angle = i*Math.PI/14;
    const r = i%2 ? 20 : 47;
    g.lineTo(185+Math.sin(angle)*r,80-Math.cos(angle)*r);
  }
  g.closePath();
  g.fillStyle='#ffdc44';
  g.fill();
  const flag = new THREE.CanvasTexture(canvas);
  flag.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(new THREE.PlaneGeometry(2.3,1.15),new THREE.MeshBasicMaterial({map:flag,side:THREE.DoubleSide}));
}

export function decorate(scene, glowMat, roof) {
  const details = scenery(scene,'Pangsapuri Christmas lights');
  const {box, tier} = details;
  const red = 0xef3936, cream = 0xfff3cf, gold = 0xffc53a, green = 0x08734c;
  const lights = [red, gold, cream, 0x4ef9bd];
  const halos = [];
  function glow(x,y,z,size) {
    const sprite = new THREE.Sprite(glowMat(0xffc343,.65));
    sprite.scale.setScalar(size);
    sprite.position.set(x,y,z);
    scene.add(sprite);
    halos.push(sprite);
  }
  // A garland loops from post to post, following a shallow catenary.
  function garland(x1,x2,y,z,drop,n) {
    const point = t => y-drop*4*t*(1-t);
    const dx = (x2-x1)/n;
    for (let i=0;i<n;i++) {
      const x = x1 + i*dx, a = point(i/n), b = point((i+1)/n);
      box(green,x+dx/2,(a+b)/2,z,Math.hypot(dx,b-a)+.05,.14,.16,0,Math.atan2(b-a,dx));
      tier(lights[i%4],x,a-.09,z+.08,.1,.08,.19,6);
    }
  }

  for (let x=-6;x<6;x+=3) {
    garland(x,x+3,roof+.32,2.4,.38,8);
    garland(x,x+3,1.76,2.44,.29,7);
    box(red,x,1.69,2.59,.42,.22,.16,0,.26);
  }
  // Balcony decorations stay away from the animated lift and the clothesline.
  const flag = balconyFlag();
  for (const [x,y] of [[-3.2,8.93],[3.3,4.94]]) {
    const banner = flag.clone();
    banner.position.set(x,y,2.42);
    scene.add(banner);
  }
  // A large evergreen wreath on the roof, with berries and a red bow.
  for (let i=0;i<20;i++) {
    const t=i*Math.PI/10, x=-3.46+.86*Math.cos(t), y=roof+1.41+.86*Math.sin(t);
    box(i%2 ? green : 0x0b553f,x,y,1.75,.44,.45,.28,0,t);
    if (i%2===0) tier(i%4?red:gold,x,y,1.94,.11,.1,.2,7);
  }
  for(const side of [-1,1]) {
    box(red,-3.46+.31*side,roof+.62,2,.59,.31,.23,0,side*.34);
    box(red,-3.46+.2*side,roof+.32,2,.2,.5,.16,0,side*.4);
  }
  box(gold,-3.46,roof+.62,2.15,.25,.22,.15);

  // A lantern-lit walkway frames the playable parcel.
  box(0xb88468,3.2,.016,13.1,4.25,.03,22);
  for(let z=2.8; z<24; z+=1.04) box(0xd5b292,3.2,.04,z,4,.035,.98);
  for (const x of [.85,5.55]) {
    for (const z of [3.35,6.65,9.95]) {
      for(let k=0;k<7;k++) tier(k%2 ? red:cream,x,k*.19+.095,z,.105,.105,.195,8);
      tier(0x112f36,x,1.39,z,.26,.2,.14,8);
      tier(0xffe9a3,x,1.69,z,.18,.235,.5,6);
      tier(0x153f3a,x,2.04,z,.32,.04,.24,6);
      glow(x,1.7,z+.13,1.46);
    }
  }

  for (const side of [-1,1]) {
    const inside = side<0 ? -6.4 : 8.55;
    const outside = side<0 ? -14.2 : 15.3;
    for (const x of [inside,outside]) {
      tier(0x9b5343,x,1.86,4.85,.085,.07,3.72,8);
      tier(gold,x,3.86,4.85,.17,.1,.32,6);
      glow(x,3.86,4.85,1.1);
    }
    garland(Math.min(inside,outside),Math.max(inside,outside),3.63,4.85,1.1,15);
    for(let k=0;k<3;k++) {
      const x=inside+side*(k*.91+.2), z=5.36+k%2*.47, h=[.8,1.13,.68][k];
      box([0xe23437,0x129584,0xf48336][k],x,h/2,z,.82,h,.8);
      box(gold,x,h/2,z,.14,h+.04,.83);
      box(gold,x,h/2,z,.85,h+.03,.14);
      for(const sign of [-1,1]) box(gold,x+sign*.12,h+.1,z,.27,.095,.1,0,sign*.45);
    }
  }
  // The far side of the courtyard meets a low hedge beneath the viaduct.
  for (let i=0; i<54; i++) {
    const x = i*1.36 - 36;
    const h = 1.35 + .65*Math.sin(i*19);
    tier(i%3 ? 0x14534b : 0x207161, x, h/2, -5, 1.5, .62, h, 7);
  }
  for (const [x,z] of [[-5,7],[-6.6,7.4],[9.6,7.1],[8.2,7.3],[-3.6,7.7],[10.5,6.6]]) {
    tier(0x10443f,x,.38,z,1.1,.61,.85,8);
    tier(0x28755c,x,.9,z,.74,.26,.44,8);
    for (let j=0;j<5;j++) {
      tier(j%2 ? 0xf67359 : 0xffb65a,x+.57*Math.sin(j*2.1),.94,z+.4*Math.cos(j),.1,.08,.16,6);
    }
  }
  details.finish();
  return now => halos.forEach((sprite,i) => {
    sprite.material.opacity = .62+.12*Math.sin(i+now*2);
  });
}
