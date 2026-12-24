import { tr, onLanguage } from './language.js';
// Christmas midnight in Malaysia is 16:00 UTC on Christmas Eve.
export function christmasElapsed(now) {
  const start = Date.UTC(new Date(now).getUTCFullYear(), 11, 24, 16);
  return now >= start && now < start + 120000 ? (now - start) / 1000 : null;
}

const colours = ['#ffcf56','#fb617a','#67ffdf','#ffa143','#fff0ab','#87bfff'];
// Time-based trajectories keep late arrivals and resumed tabs in the same show.
function drawSky(g, width, height, t) {
  g.clearRect(0,0,width,height);
  g.globalCompositeOperation = 'lighter';
  const size = Math.min(width,height*1.5);
  const interval = .88;
  const last = Math.floor(t/interval);
  for (let n=Math.max(0,last-3);n<=last;n++) {
    const age=t-n*interval;
    const x=width*[.16,.76,.48,.11,.91,.22][n%6];
    const y=height*[.116,.15,.122,.175,.136][n%5];
    const launch = .44;
    if(age<launch) {
      const k = 1-age/launch;
      g.strokeStyle='#ffdb83';
      g.globalAlpha=.85;
      g.lineWidth=size*.003;
      g.beginPath();
      g.moveTo(x+size*.02*k,y+height*.24*k*k);
      g.lineTo(x+size*.02*k+2,y+height*(.24*k*k+.06*k));
      g.stroke();
      continue;
    }
    const a=(age-launch)/1.85;
    if(a>=1) continue;
    const tint=colours[n%colours.length];
    const light=g.createRadialGradient(x,y,0,x,y,size*.135);
    light.addColorStop(0,tint); light.addColorStop(1,'transparent');
    g.globalAlpha=.38*(1-a)**3;
    g.fillStyle=light;
    g.fillRect(x-size*.14,y-size*.14,size*.28,size*.28);
    for(let j=0;j<56;j++){
      const theta=j*2.39996+n*1.14;
      const r=size*(.054+.049*((j*31)%53)/53);
      const dx=Math.cos(theta)*r, dy=Math.sin(theta)*r;
      const head=1-Math.exp(-a*4.3);
      const tail=Math.max(0,a-.116);
      const end=1-Math.exp(-tail*4.3);
      const px=x+dx*head, py=y+dy*head+size*.07*a*a;
      g.globalAlpha=(1-a*a)*(.8+.2*Math.cos(j*13+a*24));
      g.strokeStyle=j%5?tint:'#fffad3';
      g.lineWidth=Math.max(1,size*.0022);
      g.beginPath();
      g.moveTo(x+dx*end,y+dy*end+size*.07*tail*tail);
      g.lineTo(px,py);
      g.stroke();
      g.fillStyle='#fff8cc';
      g.fillRect(px,py,size*.0029,size*.0029);
    }
  }
  g.globalAlpha=1;
}

export const PASS_SECONDS=12;
export function flyoverProgress(t,still) {
  if(t===null) return null;
  return still ? .5 : (t%PASS_SECONDS)/PASS_SECONDS;
}

export function mountFireworks(stage, button) {
  const canvas = document.createElement('canvas');
  canvas.className='fireworks';
  canvas.setAttribute('aria-hidden','true');
  canvas.hidden=true;
  stage.append(canvas);
  const g=canvas.getContext('2d');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const flat=document.querySelector('#flyover svg').cloneNode(true);
  flat.classList.add('roofFlight');
  stage.querySelector('.flat').appendChild(flat);
  let showTime=null;
  let previewUntil=0, frame=0, timer=0;
  function tick(){
    clearTimeout(timer);
    cancelAnimationFrame(frame);
    const now=Date.now();
    const elapsed=christmasElapsed(now);
    const preview=elapsed===null && now<previewUntil;
    showTime=elapsed ?? (preview ? PASS_SECONDS-(previewUntil-now)/1000 : null);
    stage.toggleAttribute('data-flyover',showTime!==null);
    if(showTime!==null && stage.dataset.view==='flat'){
      const progress=flyoverProgress(showTime,reduced.matches);
      flat.style.left=(progress*144-22)+'%';
      flat.style.top=(12+3*Math.sin(progress*9))+'%';
    }
    const label=tr(elapsed!==null ? 'Lihat Santa di atas pangsapuri' : preview ? 'Hentikan pratonton' : 'Pratonton Santa dan bunga api');
    if(button.textContent!==label) button.textContent=label;
    canvas.hidden=elapsed===null && !preview;
    if(document.hidden) return;
    if(canvas.hidden) {
      timer=setTimeout(tick,1000-now%1000);
      return;
    }
    const dpr=Math.min(devicePixelRatio,2);
    const w=stage.clientWidth, h=stage.clientHeight;
    if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){
      canvas.width=Math.round(w*dpr);
      canvas.height=Math.round(h*dpr);
      g.setTransform(dpr,0,0,dpr,0,0);
    }
    const t=showTime;
    drawSky(g,w,h,reduced.matches ? 1.65 : t);
    if(reduced.matches) timer=setTimeout(tick,1000-now%1000);
    else frame=requestAnimationFrame(tick);
  }
  button.addEventListener('click',()=>{
    if(christmasElapsed(Date.now())!==null) stage.scrollIntoView({block:'center'});
    else if(Date.now()<previewUntil) previewUntil=0;
    else {
      previewUntil=Date.now()+PASS_SECONDS*1000;
      stage.scrollIntoView({block:'center',behavior:reduced.matches?'instant':'smooth'});
    }
    tick();
  });
  document.addEventListener('visibilitychange',tick);
  reduced.addEventListener('change',tick);
  onLanguage(tick);
  tick();
  return {
    elapsed:()=>showTime,
    preview(){ previewUntil=Date.now()+PASS_SECONDS*1000; tick(); }
  };
}
