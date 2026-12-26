// Both editions use only the public Data API for the cup. No account or GPS data.
import { endpoint, publishable } from './cup-config.js';
const pending = new Map();
let player;
function playerId() {
  if (player) return player;
  try { player=localStorage.getItem('santa-cup-anon'); } catch {}
  if (!player) {
    player=crypto.randomUUID();
    try { localStorage.setItem('santa-cup-anon',player); } catch {}
  }
  return player;
}

async function rpc(name,params) {
  try {
    const result=await fetch(endpoint+'/rest/v1/rpc/santa_v2_'+name,{
      method:'POST',headers:{apikey:publishable,'Content-Type':'application/json'},
      body:JSON.stringify(params),signal:AbortSignal.timeout(6500)
    });
    return result.ok ? await result.json() : null;
  } catch { return null; }
}

export const standings=()=>rpc('board',{});
export function begin(id,region,route,seed) {
  pending.clear();
  const ready=rpc('begin',{p_player:playerId(),p_run:id,p_region:region,p_route:route,p_seed:seed});
  pending.set(id,ready);
  return ready;
}
export async function submit(region,score,id,state) {
  const ready=pending.get(id);
  pending.delete(id);
  if (!state?.done || state.region!==region || state.score!==score || !await ready) return null;
  return rpc('finish',{p_player:playerId(),p_run:id,p_moves:state.history.join('')});
}
