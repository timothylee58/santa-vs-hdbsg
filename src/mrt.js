import * as THREE from 'three';
import { scenery } from './city.js';

const TRACK_Z = -10;
const DECK_Y = 4.2;
const GAP = 45;
const TRAINS = 4;

// Wrap only beyond the ends of the viaduct, out of the orbit camera's view.
export function trainX(seconds, index) {
  const span = GAP * TRAINS;
  return (seconds * 6.4 + 72 + index * GAP) % span - span / 2;
}

export function buildMrt(scene, glowMat) {
  const bridge = scenery(scene, 'MRT viaduct');
  bridge.box(0x8293a4,0,DECK_Y,TRACK_Z,160,.6,2.15);
  bridge.box(0xd3dce6,0,DECK_Y+.21,TRACK_Z,160,.22,2.28);
  bridge.box(0x273546,0,DECK_Y+.38,TRACK_Z,160,.13,1.78);
  for (let x = -76; x < 80; x += 8) {
    bridge.tier(0x71879a,x,1.85,TRACK_Z,.43,.36,3.7,8);
    bridge.box(0x90a1b3,x,3.65,TRACK_Z,2.15,.55,2);
  }
  bridge.finish();
  const carriages = scenery(scene, 'North–South Line MRT');
  const { box } = carriages;
  const blue = 0x161f2b, red = 0xf32739, white = 0xfff8e9, ink = 0x14233d;
  for (const x of [-5.55, 0, 5.55]) {
    box(white,x,0,0,5.35,1.68,1.65);
    box(0x98afbe,x,.89,0,3.75,.18,1.25);
    box(ink,x,.22,0,5.34,.83,1.7);
    box(blue,x,-.66,0,5.36,.28,1.69);
    box(red,x,-.39,0,5.36,.24,1.7);
    for (let j = -3; j <= 3; j++) {
      const door = Math.abs(j) === 2;
      const dx = x+j*.72;
      if (door) box(0xa8b8be,dx,0,0,.69,1.42,1.73);
      box(door ? 0xbaf6ff : 0xffe59f, dx,.22,0,.53,.54,1.76);
    }
    for (const dx of [-1.68,1.68]) box(ink,x+dx,-.89,0,1.1,.3,1.45);
  }
  for (const side of [-1,1]) {
    box(ink,side*2.78,0,0,.28,1.37,1.4);
    box(red,side*8.43,-.4,0,.54,.82,1.64);
    box(ink,side*8.39,.34,0,.55,.99,1.62,0,side*.29);
    box(blue,side*8.55,-.7,0,.46,.21,1.67);
    for (const dz of [-.59,.59]) box(side>0 ? 0xffffdf : red,side*8.7,-.29,dz,.13,.25,.52);
  }
  const train = carriages.finish();
  train.position.set(trainX(0,0),DECK_Y+1.47,TRACK_Z);
  const lamp = new THREE.Sprite(glowMat(0xffd16b, .9));
  lamp.position.set(8.84,-.26,.8);
  lamp.scale.setScalar(1.7);
  train.add(lamp);
  const fleet = [train];
  for (let i=1;i<TRAINS;i++) {
    const clone = train.clone();
    clone.position.x = trainX(0,i);
    scene.add(clone);
    fleet.push(clone);
  }
  return (now) => fleet.forEach((mesh,i) => { mesh.position.x = trainX(now,i); });
}
