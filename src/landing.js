import { tr } from './language.js';

// A short curtain hides the cut between the two independent WebGL cameras.
// Don't take over when someone is voting, scrolling elsewhere or using a dialog.
export function watchingGlobe(planet){
  const rect=planet.getBoundingClientRect();
  const visible=Math.min(innerHeight,rect.bottom)-Math.max(0,rect.top);
  const editing=document.activeElement?.matches('input,textarea') ||
    (CSS.supports('selector(select:open)') && document.querySelector('select:open'));
  return !document.hidden && !editing && visible>Math.min(innerHeight,rect.height)*.4 &&
    !document.querySelector('dialog[open]');
}

export function showLanding({stage,preview,fireworks,scene,ride}){
  const planet=document.getElementById('planet');
  const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(!watchingGlobe(planet) || (!preview && still) || document.getElementById('arrivalCut')) return;
  function arrive(){
    if(ride) return ride.start();
    if(preview) fireworks.preview();
    if(!still && stage.dataset.view==='3d') scene?.descend();
    stage.scrollIntoView({behavior:'instant',block:'center'});
    stage.focus({preventScroll:true});
  }
  if(still){arrive();return;}
  const cut=document.createElement('div');
  cut.id='arrivalCut';
  cut.setAttribute('role','status');
  const mark=document.createElement('span');
  mark.setAttribute('aria-hidden','true');
  mark.textContent='✦';
  const city=document.createElement('strong');
  city.textContent=tr('Kuala Lumpur');
  const when=document.createElement('small');
  when.textContent=tr(ride?'Penerbangan ke Seri KL':'25 Dis, 00:00 MYT');
  cut.append(mark,city,when);
  document.body.append(cut);
  planet.classList.add('dive');
  function end(){
    clearTimeout(swap);
    clearTimeout(finish);
    planet.classList.remove('dive');
    cut.remove();
    document.removeEventListener('visibilitychange',end);
    document.removeEventListener('keydown',escape);
  }
  function escape(event){ if(event.key==='Escape') end(); }
  const swap=setTimeout(()=>{
    if(!watchingGlobe(planet)) return end();
    arrive();
  },820);
  const finish=setTimeout(end,2500);
  document.addEventListener('visibilitychange',end);
  document.addEventListener('keydown',escape);
}
