import { tr, onLanguage } from './language.js';
import { trackSanta } from './tracker.js';
import { artwork, feeds } from './poleArt.js';

export function cameraCaptions(s){
  const here=s.stops[Math.max(0,s.index)].name;
  return {
    workshop:s.phase==='done'?'Semua dah tidur.':s.phase==='before'?'Membungkus hadiah':tr('{0} daripada {1} destinasi',s.index,s.stops.length-2),
    dock:s.phase==='before'?'Sedang memuatkan hadiah':s.phase==='flying'?'Santa dah berlepas':'Rusa sedang berehat',
    sky:s.phase==='flying'?(s.index<=0?'Berlepas dari Kutub Utara':tr('Dihantar ke {0}',tr(here==='Pangsapuri Seri KL'?'Kuala Lumpur':here))):s.phase==='before'?'Belum dikesan':'Langit cerah',
    home:s.msToHome>0?'Menunggu parcel…':'Santa dah tiba di KL!'
  };
}
const shot=id=>`<svg aria-hidden="true" viewBox="0 0 640 360"><use href="#pole-${id}"/></svg>`;
export function mountCctv(root,{now=()=>Date.now()}={}){
  const details=root.closest('details');
  let selected=0, paused=false, visible=false, timer;
  const still=matchMedia('(prefers-reduced-motion: reduce)');
  function mount(){
    root.innerHTML=artwork()+`<div class="monitor">
      <div class="screen">${shot(feeds[0][0])}
        <span class="channel"></span><time></time>
        <button class="pauseCam"><svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor"><path d="M6 4h4v16H6zm8 0h4v16h-4z"/><path d="M6 3l15 9-15 9Z"/></svg></button>
      </div>
      <div class="nowPlaying" aria-live="polite"><strong></strong><span></span></div>
    </div><div class="camRail">${feeds.map(([id],i)=>`<button class="cam" data-feed="${id}" aria-pressed="${i===0}">${shot(id)}<span><small>CAM 0${i+1}</small><b></b></span></button>`).join('')}</div>`;
    const cams=root.querySelectorAll('.cam');
    cams.forEach((cam,i)=>cam.onclick=()=>{
      selected=i;
      cams.forEach((c,j)=>c.setAttribute('aria-pressed',String(i===j)));
      root.querySelector('.screen use').setAttribute('href','#pole-'+feeds[i][0]);
      update();
    });
    root.querySelector('.pauseCam').onclick=()=>{paused=!paused;update();};
  }
  function update(){
    clearTimeout(timer);
    if(!details.open || !visible || document.hidden){
      root.classList.add('frozen');
      return;
    }
    if(!root.firstChild)mount();
    const instant=now(), s=trackSanta(instant);
    const write=(selector,text)=>{
      const el=root.querySelector(selector);
      if(el.textContent!==text)el.textContent=text;
    };
    const [id,title]=feeds[selected];
    root.classList.toggle('frozen',paused || still.matches);
    root.dataset.phase=s.phase;
    root.dataset.home=s.msToHome>0?'waiting':'done';
    write('.channel','CAM 0'+(selected+1)+'  ·  '+tr('Simulasi'));
    write('time',new Date(instant+28800000).toISOString().slice(11,19)+' MYT');
    write('.nowPlaying strong',tr(title));
    write('.nowPlaying span',tr(cameraCaptions(s)[id]));
    for(const [key,name] of feeds)write('[data-feed="'+key+'"] b',tr(name));
    const toggle=root.querySelector('.pauseCam');
    toggle.hidden=still.matches;
    toggle.setAttribute('aria-label',tr(paused?'Sambung animasi':'Jeda animasi'));
    timer=setTimeout(update,1000-instant%1000);
  }
  details.addEventListener('toggle',update);
  onLanguage(update);
  still.addEventListener('change',update);
  document.addEventListener('visibilitychange',update);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;update();}).observe(root);
  if(location.hash==='#kamera'){
    details.open=true;
    details.scrollIntoView({block:'start'});
  }
}
