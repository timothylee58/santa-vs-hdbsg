import { hubs, km } from './arrival.js';
import { STOPS, HOME_STOP } from './tracker.js';

// Geographic points in [longitude, latitude] order. The pole has no preferred meridian.
const positions = new Map(hubs.map(([name, lat, lon]) => [name, [lon,lat]]));
positions.set('North Pole',[120,90]);
export const KL = positions.get(HOME_STOP);
export const routePoints = STOPS.map(([name]) => positions.get(name));
export const klIndex = STOPS.findIndex(([name]) => name === HOME_STOP);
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
  return {index, fraction, point, phase:state.phase};
}
