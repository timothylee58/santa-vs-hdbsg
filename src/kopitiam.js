import * as THREE from 'three';
import { scenery } from './city.js';

const skin = [0x9a583e,0xf0b578,0xc68050,0xec9a69];
const shirts = [0xffc63d,0x45cbba,0xec4940,0x569adf,0xf587bc,0xe6e5cb];
const dark = 0x142337, white = 0xfff2cf, red = 0xd23b2a;

function resident(parent, n, pose='walking') {
  const person = new THREE.Group();
  parent.add(person);
  const {box,tier,finish} = scenery(person,'Resident');
  const seated = pose==='seated';
  const cloth = shirts[n%shirts.length], face=skin[n%skin.length];
  box(cloth,0,1,0,.45,.62,.32);
  box(face,0,1.55,0,.41,.42,.38);
  for (const side of [-1,1]) {
    box(dark,.1*side,1.57,.2,.049,.061,.03);
    if (seated) {
      box(dark,.13*side,.67,.13,.17,.18,.51);
      box(dark,.13*side,.36,.34,.16,.53,.15);
      box(dark,.13*side,.095,.4,.17,.13,.29);
      box(cloth,.28*side,1.11,.11,.14,.25,.35);
      box(face,.28*side,1.02,.34,.14,.12,.24);
    }
  }
  box(0x71382c,0,1.45,.2,.1,.03,.02);
  const headwear = n%4===1 ? 0xffaf3c : n%4===2 ? 0x653b65 : 0x261d2b;
  box(headwear,0,1.78,-.02,.47,.16,.45);
  box(headwear,0,1.58,-.17,.48,.35,.16);
  if (n%4===2) {
    for(const side of [-1,1]) box(headwear,.22*side,1.51,0,.09,.52,.46);
    box(headwear,0,1.32,.09,.47,.15,.43);
  }
  if (n%4===1) box(headwear,0,1.75,.23,.41,.05,.25);
  if (pose==='cook') {
    tier(white,0,1.87,0,.25,.22,.2);
    box(white,0,.96,.17,.34,.56,.04);
  }
  finish();
  if (seated) return person;
  const joints=[];
  for (const side of [-1,1]) {
    const arm = scenery(person,'Sleeve');
    arm.box(cloth,0,-.13,0,.16,.29,.2);
    arm.box(face,0,-.4,.025,.14,.27,.15);
    const sleeve = arm.finish();
    sleeve.position.set(side*.3,1.23,0);
    const leg = scenery(person,'Trousers');
    leg.box(dark,0,-.3,0,.176,.62,.19);
    leg.box(white,0,-.64,.045,.18,.12,.27);
    const foot = leg.finish();
    foot.position.set(side*.12,.7,0);
    joints.push({side,sleeve,foot});
  }
  person.step = phase => {
    for (const {side,foot,sleeve} of joints) {
      const swing = Math.sin(phase)*side;
      if (pose==='cook') sleeve.rotation.x = -1.12+.35*swing;
      else {
        foot.rotation.x = .53*swing;
        sleeve.rotation.x = -.43*swing;
      }
    }
  };
  return person;
}

function sign(text,w,h,x,y,z,back,ink) {
  const c=document.createElement('canvas');
  c.width=768; c.height=128;
  const g=c.getContext('2d');
  g.fillStyle=back;
  g.fillRect(0,0,c.width,c.height);
  g.font='900 99px sans-serif';
  g.textAlign='center';
  g.fillStyle=ink;
  g.fillText(text,384,99,728);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map}));
  mesh.position.set(x,y,z);
  return mesh;
}

export function buildKopitiam(scene,glowMat) {
  const stall = new THREE.Group();
  scene.add(stall);
  stall.position.set(-4.9,0,4.76);
  stall.rotation.y=.14;
  const {box,tier,finish} = scenery(stall,'Kopitiam 24 jam');
  const teal = 0x08736a, steel = 0xc7d1da;
  box(0x7d8b8e,1.55,.065,0,8,.13,3.62);
  box(teal,0,1.39,-1.03,4.75,2.61,.19);
  for (const x of [-2.25,2.25]) box(steel,x,1.48,.99,.11,2.92,.11);
  box(red,0,2.92,0,5.22,.23,3.28);
  for (let i=0;i<16;i++) {
    const x=-2.44+i*.325;
    box(i%2 ? red : white,x,2.74,1.59,.325,.35,.12);
    tier(i%2 ? 0xffb736 : white,x,2.48,1.56,.063,.07,.14,6);
  }
  stall.add(sign('BLK 1225 KOPITIAM',5.1,.93,0,3.44,1.32,'#066557','#fff09c'));
  stall.add(sign('KAYA TOAST   •   KOPI O',4.3,.56,0,.64,1.24,'#b42720','#fff6da'));
  box(0xffc947,0,.58,.9,4.44,.92,.61);
  box(steel,0,1.08,.9,4.58,.13,.79);
  box(0xffdf8b,0,2.18,-.88,4.45,.72,.08);
  for(const x of [-1.74,-1.3,1.45,1.85]){
    tier(steel,x,1.34,.87,.16,.16,.4);
    tier(0x9b461f,x,1.56,.87,.14,.14,.05);
  }
  tier(dark,-.42,1.18,.94,.59,.59,.08,16);
  tier(0xf6be70,-.42,1.23,.94,.39,.39,.03,16);
  const chef=resident(stall,4,'cook');
  chef.position.set(-.4,.13,.27);
  const steam=[];
  const mist = glowMat(white,.55);
  for(let i=0;i<5;i++){
    const puff = new THREE.Sprite(mist.clone());
    stall.add(puff);
    steam.push(puff);
  }
  mist.dispose();
  // Stainless tables, plastic stools, and tall glasses of teh tarik.
  for (let i=0;i<2;i++) {
    const x=3.57, z=i*1.68-.74;
    tier(steel,x,.56,z,.09,.09,.9);
    tier(0xf4e0b5,x,1.04,z,.63,.63,.11,16);
    for (const side of [-1,1]) {
      box(red,x+side*.84,.36,z,.48,.45,.48);
      const guest=resident(stall,2*i+(side>0?1:0),'seated');
      guest.position.set(x+side*.84,.13,z);
      guest.rotation.y=-side*1.55;
      tier(0xc07132,x+side*.31,1.23,z,.095,.105,.27,8);
      tier(white,x+side*.31,1.37,z,.107,.107,.04,8);
    }
  }
  finish();
  const walkers=[];
  for (let i=0;i<8;i++) {
    const person = resident(scene,i);
    person.scale.setScalar(i===4 ? .72 : .92);
    walkers.push(person);
  }
  function update(t) {
    chef.step(t*4);
    steam.forEach((s,i)=>{
      const k=(t*.88+i*.2)%1;
      s.position.set(-.42+.16*Math.sin(t*3+i),1.28+k*1.17,1.16);
      s.scale.setScalar(.2+k*.44);
      s.material.opacity=.78*(1-k);
    });
    walkers.forEach((person,i)=>{
      const dir=i%2 ? -1 : 1;
      const distance=(t*(dir>0 ? 1.28 : 1.05)+Math.floor(i/2)*12+(dir>0?6:2))%48;
      const phase=distance*4.9+i;
      person.position.set(dir*(distance-24),.18+Math.abs(Math.sin(phase))*.055,8.18+.41*dir);
      person.rotation.y=dir*Math.PI/2;
      person.step(phase);
    });
  }
  update(0);
  return update;
}
