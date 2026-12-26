// Coordinates in metres, using the same six ternary outcomes as the Cup.
export const lane = n => (n-1)*3.25;
export function stage(state) {
  const i=state.history.length;
  return {x:0,v:0,age:0,held:0,index:i,route:state.route,
    incident:i===1||i===4,goal:Math.floor(state.seed/3**i)%3};
}
export function frame(s) {
  const a=s.age, phase=a*1.65+s.index;
  let target=lane(s.goal),open=true,offset=0;
  if(!s.incident) switch(s.route) {
    case 'lift': offset=Math.min(1,Math.max(0,.65+Math.sin(phase)*1.45));open=offset>.52;break;
    case 'pole': target+=1.16*Math.sin(phase);break;
    case 'cats': target=3.75*Math.sin(phase*.58);break;
    case 'rain': target=3.5*Math.sin(phase*.52);break;
    case 'train': target=4*Math.sin(phase*.74);break;
  }
  return {target,open,offset,ready:open&&Math.abs(s.x-target)<1.06};
}
export function advance(s,dt,direction,held) {
  dt=Math.min(.1,Math.max(0,dt));
  s.age+=dt;
  s.v+=(direction*7-s.v)*(1-Math.exp(-19*dt));
  s.x=Math.max(-4.55,Math.min(4.55,s.x+s.v*dt));
  if(s.incident) return null;
  const {ready}=frame(s);
  if(s.route==='rain') {
    s.held=held&&ready?s.held+dt:Math.max(0,s.held-dt*.75);
    if(s.held>=.85)return String(s.goal);
  }
  return s.age>=12?String((s.goal+1)%3):null;
}
export function act(s) {
  if(s.incident) return String(Math.max(0,Math.min(2,Math.round(s.x/3.25)+1)));
  if(s.route==='rain')return null;
  return String(frame(s).ready?s.goal:(s.goal+1)%3);
}
