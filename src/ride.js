import { CHASE_SECONDS, chaseTime } from './flight.js';
import { tr } from './language.js';

// Only the cinematic replay uses a relative clock. A late join or resumed
// tab always samples the real Christmas flight at the current MYT instant.
export function mountRide(stage,fireworks){
  const launch=document.getElementById('ride');
  const exit=document.getElementById('leaveRide');
  const title=document.getElementById('rideTitle');
  const clock=document.getElementById('rideClock');
  const still=matchMedia('(prefers-reduced-motion: reduce)');
  let preview=null, skipped=null, landed=false;
  const home=()=>Date.UTC(new Date(Date.now()).getUTCFullYear(),11,24,16);
  function end(){
    if(chaseTime(Date.now(),home())!==null) skipped=home();
    preview=null;
    stage.removeAttribute('data-ride');
  }
  function start(){
    if(still.matches || stage.dataset.view!=='3d') return;
    skipped=null;
    preview=chaseTime(Date.now(),home())===null ? performance.now() : null;
    landed=false;
    stage.scrollIntoView({behavior:'instant',block:'center'});
    stage.focus({preventScroll:true});
  }
  exit.addEventListener('click',()=>{end();stage.focus({preventScroll:true});});
  launch.addEventListener('click',start);
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape' && stage.hasAttribute('data-ride')) end();
  });
  still.addEventListener('change',()=>{if(still.matches) end();});
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden && preview!==null) end();
  });
  function time(){
    const midnight=home();
    let t=chaseTime(Date.now(),midnight);
    if(t!==null) preview=null;
    if(preview!==null){
      t=chaseTime(performance.now(),preview+CHASE_SECONDS*1000);
      if(t===null) preview=null;
    }
    if(still.matches || skipped===midnight || t===null){
      if(stage.hasAttribute('data-ride')) stage.removeAttribute('data-ride');
      return null;
    }
    if(t>=CHASE_SECONDS && preview!==null && !landed){
      landed=true;
      fireworks.preview();
    }
    return t;
  }
  function caption(t,name){
    const location=tr(t<CHASE_SECONDS ? name : t<28 ? 'Santa dah mendarat!' : 'Selamat Hari Krismas!');
    if(stage.dataset.ride!==name) stage.dataset.ride=name;
    if(title.textContent!==location) title.textContent=location;
    const left=Math.ceil(CHASE_SECONDS-t);
    const text=(preview!==null?tr('Pratonton')+' · ':'')+(left>0?'23:59:'+String(60-left).padStart(2,'0'):'00:00')+' MYT';
    if(clock.textContent!==text) clock.textContent=text;
  }
  return {time,caption,start,end,available:()=>!still.matches && stage.dataset.view==='3d'};
}
