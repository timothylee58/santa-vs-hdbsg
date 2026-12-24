import * as THREE from 'three';
import { scenery } from './city.js';

const ink = 0x102132, silver = 0xb7c8d6, cream = 0xfff3cc;
const asphalt = 0x233243;
const HALF = 48;
export const ROAD_Z = 11.3;

// A constant speed per lane keeps the vehicles evenly spaced. +X uses the north lane.
export function trafficPose(t, lane, slot) {
  const distance = t * (lane > 0 ? 4.1 : 3.55) + slot * 16 + (lane > 0 ? 9 : 14);
  const x = lane * (distance % (2 * HALF) - HALF);
  return { x, z: ROAD_Z - lane * 1.05 };
}

function vehicle(scene, bike, paint, glowMat) {
  const group = new THREE.Group();
  scene.add(group);
  const body = scenery(group, bike ? 'Motorbike' : 'Hatchback');
  const {box, disc, tier} = body;
  const axle = bike ? .66 : 1.12;
  const radius = bike ? .275 : .31;
  const wheels = scenery(group, 'Wheels');
  for (const side of [-1,1]) {
    for (const z of bike ? [0] : [-.7,.7]) {
      const x = side*axle;
      disc(0x13202a,x,radius,z,radius,bike ? .13:.23);
      disc(silver,x,radius,z,radius*.61,bike ? .14:.24);
      disc(ink,x,radius,z,.068,bike ? .15:.25);
      wheels.box(0x647586,x,radius,z,.04,.29,bike ? .16:.25);
    }
  }
  if (bike) {
    box(ink,-.05,.49,0,1.24,.14,.25);
    box(paint,.35,.67,0,.39,.54,.38,0,-.37);
    box(ink,.58,.61,0,.085,.74,.14,0,.24);
    box(paint,-.22,.66,0,.84,.23,.38,0,-.1);
    box(ink,-.21,.8,0,.85,.11,.36);
    box(ink,.48,.99,0,.12,.09,.69);
    box(0xffd675,.59,.95,0,.15,.16,.24);
    box(0xf43730,-.67,.72,0,.11,.1,.27);
    // Seated rider, both hands on the bars and feet on the pegs.
    box(0x20516b,-.07,1.11,0,.4,.62,.44,0,-.18);
    for (const side of [-1,1]) {
      box(0x15304e,.04,.81,side*.2,.43,.17,.16,0,-.16);
      box(0x15304e,.2,.62,side*.21,.15,.41,.15,0,-.15);
      box(cream,.25,.43,side*.21,.23,.1,.15);
      box(0x267498,.22,1.16,side*.27,.53,.14,.14,0,-.46);
      box(0xc68556,.47,1.02,side*.27,.14,.14,.15);
    }
    tier(paint,.02,1.61,0,.25,.23,.37,10);
    tier(paint,.02,1.86,0,.23,.11,.13,10);
    box(ink,.21,1.63,0,.19,.18,.43);
    box(0x5c9db5,.3,1.68,0,.025,.05,.36);
    box(0x10895f,-.55,1.07,0,.52,.49,.55);
    box(cream,-.55,1.18,0,.53,.07,.56);
  } else {
    // Short nose, sloped screen, high rear pillars and hatch spoiler.
    box(paint,0,.59,0,3.42,.62,1.51);
    box(paint,-.36,.94,0,2.59,.24,1.47);
    box(paint,1.29,.93,0,.82,.13,1.43,0,-.17);
    box(ink,-.42,1.21,0,2.12,.48,1.36);
    box(0x347599,.78,1.23,0,.65,.09,1.31,0,-.77);
    box(paint,-.45,1.51,0,2.02,.12,1.39);
    box(paint,-1.47,1.49,0,.44,.09,1.44);
    box(ink,-1.5,1.22,0,.13,.53,1.25,0,-.27);
    box(ink,1.716,.58,0,.045,.35,1.1);
    box(silver,1.745,.72,0,.045,.04,1.12);
    box(ink,-1.716,.62,0,.03,.16,.6);
    for (const side of [-1,1]) {
      const z=side*.7;
      box(0x28506a,-.91,1.23,z,.73,.41,.03);
      box(0x356685,.04,1.23,z,.97,.41,.03);
      box(paint,-1.39,1.24,z,.18,.55,.09,0,-.25);
      box(paint,.78,1.23,z,.65,.09,.09,0,-.77);
      box(ink,.73,1.06,side*.83,.23,.12,.19);
      for (const x of [-1.1,-.29]) box(silver,x,.9,side*.76,.15,.035,.035);
      box(0xfffbcd,1.66,.77,side*.56,.18,.16,.34);
      box(0xff343b,-1.67,.87,side*.64,.14,.34,.19);
      box(ink,0,.32,side*.75,1.52,.09,.05);
    }
  }
  body.finish();
  // Spin the spokes about each axle using the same distance as the chassis.
  const trim = wheels.finish();
  const base = trim.geometry.attributes.position;
  const original = base.array.slice();
  const lamp = new THREE.Sprite(glowMat(0xffda85,.78));
  lamp.position.set(bike ? .71:1.83,bike ? .97:.76,bike?0:.55);
  lamp.scale.setScalar(bike ? .65:1.12);
  group.add(lamp);
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(1,18),new THREE.MeshBasicMaterial({color:0x0b1523,transparent:true,opacity:.6,depthWrite:false}));
  shadow.rotation.x = -Math.PI/2;
  shadow.scale.set(bike?1:1.95,bike ? .37:1,1);
  shadow.position.y = .016;
  group.add(shadow);
  return { group, roll(distance) {
    const sin = Math.sin(-distance/radius), cos = Math.cos(-distance/radius);
    for (let i=0;i<base.count;i++) {
      const center = Math.sign(original[i*3])*axle;
      const x = original[i*3]-center, y = original[i*3+1]-radius;
      base.setXY(i,center+x*cos-y*sin,radius+x*sin+y*cos);
    }
    base.needsUpdate = true;
  }};
}

export function buildStreet(scene, glowMat) {
  const road = scenery(scene,'Jalan HDB');
  const {box} = road;
  box(asphalt,0,.045,ROAD_Z,86,.09,4.4);
  box(0xa59d94,0,.09,8.18,86,.18,1.84);
  box(0x435c62,0,.08,14,86,.16,1);
  for (let x=-42;x<43;x+=2) {
    box(0xfcebd3,x,.097,ROAD_Z,1.1,.01,.064);
    for(const z of [9.09,13.5]) {
      box(cream,x,.13,z,1,.16,.1);
      box(ink,x+1,.13,z,1,.16,.1);
    }
  }
  road.finish();
  const fleet = [];
  for(const lane of [-1,1]) {
    for(let i=0;i<6;i++) {
      const bike = (i % 2 === 0) === (lane > 0);
      const paint = (bike ? [0xfbbb38,0x31bbb4,0xf44e35] : [0xff4938,0x28b2de,0xffd849])[(Math.floor(i/2)+(lane<0?1:0))%3];
      const model = vehicle(scene,bike,paint,glowMat);
      model.group.rotation.y = lane>0 ? 0 : Math.PI;
      fleet.push({...model,lane,i});
    }
  }
  function update(t) {
    for(const {group,lane,i,roll} of fleet) {
      const {x,z} = trafficPose(t,lane,i);
      group.position.set(x,.1,z);
      group.visible = Math.abs(x)<42;
      if (group.visible) roll(lane*x);
    }
  }
  update(0);
  return update;
}
