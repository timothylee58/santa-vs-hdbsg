import { CHASE_SECONDS, chaseTime, roofCaption } from './flight.js';
import { tr } from './language.js';

// Only the cinematic replay uses a relative clock. A late join or resumed
// tab always samples the real Christmas flight at the current MYT instant.
export function mountRide(stage,fireworks){
  const launch=document.getElementById('ride');
  const exit=document.getElementById('leaveRide');
  const title=document.getElementById('rideTitle');
  const clock=document.getElementById('rideClock');
  const still=matchMedia('(prefers-reduced-motion: reduce)');
  const skip=document.getElementById('skipToVote');
  let pending=null, seen=false;
  const available=()=>!still.matches && stage.dataset.view==='3d' && stage.dataset.route!=='round';
  function finish(proceed){
    if(!pending)return;
    const resolve=pending;
    pending=null;
    skip.hidden=true;
    exit.setAttribute('aria-label',tr('Keluar dari penerbangan'));
    resolve(proceed);
  }
  let preview=null, skipped=null, landed=false;
  const home=()=>Date.UTC(new Date(Date.now()).getUTCFullYear(),11,24,16);
  function end(){
    finish(false);
    if(chaseTime(Date.now(),home())!==null) skipped=home();
    preview=null;
    stage.removeAttribute('data-ride');
  }
  function start(){
    if(!available() || pending) return;
    skipped=null;
    preview=chaseTime(Date.now(),home())===null ? performance.now() : null;
    landed=false;
    stage.scrollIntoView({behavior:'instant',block:'center'});
    stage.focus({preventScroll:true});
  }
  // Only an explicit Start round can arm a database write. A free replay
  // or the annual live show can satisfy the intro but never start voting.
  function beforeVote(){
    if(!available())return true;
    if(seen && !stage.hasAttribute('data-ride'))return true;
    if(!stage.hasAttribute('data-ride')){
      start();
      if(preview!==null)preview-=CHASE_SECONDS*1000;
    }else stage.scrollIntoView({behavior:'instant',block:'center'});
    skip.hidden=false;
    exit.setAttribute('aria-label',tr('Batalkan pusingan'));
    return new Promise(resolve=>{pending=resolve;});
  }
  skip.addEventListener('click',()=>{
    seen=true;
    finish(true);
    end();
  });
  exit.addEventListener('click',()=>{end();stage.focus({preventScroll:true});});
  launch.addEventListener('click',start);
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape' && stage.hasAttribute('data-ride')) end();
  });
  still.addEventListener('change',()=>{if(still.matches) end();});
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden && (preview!==null || pending)) end();
  });
  // If the viewer scrolls away, don't leave an armed start in a paused scene.
  new IntersectionObserver(([entry])=>{
    if(pending && !entry.isIntersecting)end();
  }).observe(stage);
  function time(){
    const midnight=home();
    let t=chaseTime(Date.now(),midnight);
    if(t!==null) preview=null;
    if(preview!==null){
      t=chaseTime(performance.now(),preview+CHASE_SECONDS*1000);
      if(t===null) preview=null;
    }
    if(!available() || skipped===midnight || t===null){
      finish(available() && t===null && !document.hidden);
      if(!available())preview=null;
      if(stage.hasAttribute('data-ride')) stage.removeAttribute('data-ride');
      return null;
    }
    if(t>=CHASE_SECONDS+9.8) seen=true;
    if(t>=CHASE_SECONDS && preview!==null && !landed){
      landed=true;
      fireworks.preview();
    }
    return t;
  }
  function caption(t,name){
    const location=tr(t<CHASE_SECONDS ? name : roofCaption(t-CHASE_SECONDS));
    if(pending && exit.getAttribute('aria-label')!==tr('Batalkan pusingan'))exit.setAttribute('aria-label',tr('Batalkan pusingan'));
    if(stage.dataset.ride!==name) stage.dataset.ride=name;
    if(title.textContent!==location) title.textContent=location;
    const left=Math.ceil(CHASE_SECONDS-t);
    const text=(pending && t>=CHASE_SECONDS?tr('Santa di bumbung')+' · ':preview!==null?tr('Pratonton')+' · ':'')+(left>0?'23:59:'+String(60-left).padStart(2,'0'):'00:00')+' MYT';
    if(clock.textContent!==text) clock.textContent=text;
  }
  return {time,caption,start,end,available,beforeVote};
}
