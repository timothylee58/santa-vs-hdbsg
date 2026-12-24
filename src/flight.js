import { hubs, km } from './arrival.js';
import { STOPS, HOME_STOP } from './tracker.js';

// Geographic points in [longitude, latitude] order. The pole has no preferred meridian.
const positions = new Map(hubs.map(([name, lat, lon]) => [name, [lon,lat]]));
positions.set('North Pole',[120,90]);
export const SG = positions.get(HOME_STOP);
export const routePoints = STOPS.map(([name]) => positions.get(name));
export const sgIndex = STOPS.findIndex(([name]) => name === HOME_STOP);
export const distanceKm = (a,b) => km(a[1],a[0],b[1],b[0]);
const rad = Math.PI/180;

export function unit([lon,lat]) {
  const r = Math.cos(lat*rad);
  return [r*Math.sin(lon*rad), Math.sin(lat*rad), r*Math.cos(lon*rad)];
}

// Follow the short arc between stops, including across the international date line.
export function along(a,b,f) {
  if (f<=0) return a;
  if (f>=1) return b;
  const angle=distanceKm(a,b)/6371;
  if (angle<1e-9) return a;
  const A=unit(a), B=unit(b);
  const p=Math.sin((1-f)*angle), q=Math.sin(f*angle);
  const [x,y,z]=A.map((n,i)=>p*n+q*B[i]);
  return [Math.atan2(x,z)/rad,Math.atan2(y,Math.hypot(x,z))/rad];
}

export function flightAt(state) {
  const index=Math.max(0,state.index);
  const fraction=state.phase==='flying' ? state.progress*(routePoints.length-1)-index : 0;
  const point=state.phase==='flying' ? along(routePoints[index],routePoints[index+1],fraction) : routePoints[index];
  const toSG=state.phase==='flying' ? (state.home.at-state.next.at+state.msToNext)/1000 : null;
  return {index, fraction, point, phase:state.phase, toSG};
}

// Seconds to the SG stop and magnification. Let the regional map open up
// over Borneo and close in on the Marina Bay, then pull back for Bangkok.
const shots=[[900,1],[720,4.3],[600,8],[420,10],[300,36],[240,80],[180,120],
  [120,160],[60,185],[10,235],[0,250],[-9,250],[-95,1]];
export function approachCamera({point,toSG,phase}) {
  if(phase!=='flying' || toSG>shots[0][0] || toSG<=shots.at(-1)[0]) return null;
  const i=shots.findIndex(([time],j)=>j>0 && time<=toSG);
  const [start,from]=shots[i-1], [end,to]=shots[i];
  const f=(start-toSG)/(start-end);
  const zoom=from+(to-from)*f*f*(3-2*f);
  // Keep Santa and SG together until landfall, then follow the local route.
  const separation=Math.sin(distanceKm(point,SG)/6371);
  const lead=toSG<=60 ? 0 : Math.min(.47,(toSG-60)/1100,.54/(zoom*separation));
  return {center:along(point,SG,lead),zoom};
}

// The preview only changes the tracker clock. Never advance voting or the
// annual Christmas event, and never replay the live transition on refocus.
export const PREVIEW_MS=24000;
export function previewTime(home,elapsed){
  return home-900000*(1-Math.min(1,Math.max(0,elapsed/PREVIEW_MS)));
}
export function crossedMidnight(previous,time,home){
  return previous!=null && previous<home && time>=home && time-home<3000;
}

// Only the real countdown uses wall time. The replay has its own clock.
export const CHASE_SECONDS=24;
export function chaseTime(timestamp,midnight) {
  const elapsed=CHASE_SECONDS+(timestamp-midnight)/1000;
  return elapsed>=0 && elapsed<CHASE_SECONDS+12 ? elapsed : null;
}

export function roofCaption(s){
  if(s<1.35)return 'Santa dah mendarat!';
  if(s<3.55)return 'Turun dari kereta luncur';
  if(s<6.25)return 'Karung hadiah Santa';
  if(s<9.8)return 'Menuju ke lif';
  return 'Lif atau ampaian?';
}
