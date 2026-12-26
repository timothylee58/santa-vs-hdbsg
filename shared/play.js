import {stage,advance,act,frame} from './arcade.js';

export function controls(v,t){
 return `<div class="qbar"><b class="eyebrow">${v.incident?v.headline:t('Live · 3D','Langsung · 3D','实时 · 3D')}</b><button id="quit">${t('End run','Tamatkan misi','结束挑战')}</button></div>
 <h2 id="title" tabindex="-1">${v.incident?v.prompt:v.headline}</h2>
 <p id="guide"></p>
 ${v.incident?'<ol class="detours">'+v.choices.map(c=>'<li>'+c.label+'</li>').join('')+'</ol>':''}
 <div class="pad"><button id="left" aria-label="${t('Left','Kiri','左')}">◀︎</button><button id="do"></button><button id="right" aria-label="${t('Right','Kanan','右')}">▶︎</button></div>
 <div class="switches"><button id="pause"></button><button id="voice"></button></div>
 <small>${t('Hold ◀︎ ▶︎ or A / D to move. Space to act.','Tahan ◀︎ ▶︎ atau A / D untuk bergerak. Tekan Space untuk aksi.','按住 ◀︎ ▶︎ 或 A / D 移动，空格键行动。')}</small>
 <p id="spoken" role="status"></p>`;
}

export function session(world,actors,t,region,canvas){
 const held=new Set(),events=new AbortController(),clips=new Map();
 let round,s,hit,done,lang,paused=false,last=0,raf=0,enabled=true,ctx,source,cue,request=0;
 const $=id=>document.getElementById(id);
 const on=(el,event,fn)=>el.addEventListener(event,fn,{signal:events.signal});
 const release=()=>held.clear();
 function silence(){
   request++;source?.stop();source=null;cue=null;
   if($('spoken'))$('spoken').textContent='';
 }
 function unlock(){
   try{
    ctx??=new (window.AudioContext||window.webkitAudioContext)();
    ctx.resume().catch(()=>{});
   }catch{}
 }
 async function speak(track,index){
   silence();
   const token=request;
   const [at,speaker]=actors.scripts[track][index],end=actors.scripts[track][index+1]?.[0]??17;
   const words=actors.dialogue(track,at,lang).join(' · ');
   if($('spoken'))$('spoken').textContent=words;
   if(!enabled||!ctx||paused)return;
   const key=track+'-'+(lang==='zh-Hans'?'zh':lang);
   try{
    if(!clips.has(key))clips.set(key,fetch('/voice/'+key+'.mp3?edition='+region+'&v=2')
      .then(r=>r.arrayBuffer()).then(b=>ctx.decodeAudioData(b)));
    const buffer=await clips.get(key);
    if(request!==token||events.signal.aborted)return;
    source=ctx.createBufferSource();source.buffer=buffer;source.connect(ctx.destination);
    cue={at,speaker,track,origin:ctx.currentTime};
    source.start(0,at,end-at);
    source.onended=()=>{if(request===token)silence()};
   }catch{clips.delete(key)}
 }
 function line(){
   if(s.incident){
     const event=round.history.length===1?2:4;
     return speak('lift',event);
   }
   if(s.route==='pole')return speak('pole',s.index===0?0:s.index===2?1:3);
   if(s.route==='lift')return speak('lift',s.index===0?0:s.index===2?1:5);
   // Carry the neighbour's request into Santa's reply on the next beat.
   if(s.index===2)return speak('lift',3);
   if(s.index===5)return speak('lift',5);
   return speak(s.index===0?'pole':'lift',0);
 }
 function pause(value){
   paused=value;release();last=0;
   if(value)silence();
   if($('pause'))$('pause').textContent=value?t('Resume','Sambung','继续'):t('Pause','Jeda','暂停');
   canvas.classList.toggle('dim',paused);
 }
 function voiceLabel(){
   $('voice').textContent=enabled?t('Voice on','Suara aktif','语音开'):t('Voice off','Suara mati','语音关');
 }
 function settle(id){
   if(hit||id==null)return;
   release();hit={id,ok:Number(id)===s.goal,progress:0};
   $('do').textContent=hit.ok?'+15':'−1 ♥';
   if(!hit.ok&&s.route==='pole')speak('pole',2);
 }
 function press(key){
   if(paused||hit||!s||document.querySelector('dialog[open]'))return;
   held.add(key);unlock();
   if(key==='do')settle(act(s));
 }
 on(window,'keydown',e=>{
   if(e.target.closest('dialog,select')||e.altKey||e.metaKey||e.ctrlKey)return;
   if(e.code==='Space'&&e.target.closest('button:not(.pad button)'))return;
   const key=bindings[e.code];if(!key)return;
   e.preventDefault();if(!e.repeat)press(key);
 });
 const bindings={ArrowLeft:'left',KeyA:'left',KeyD:'right',ArrowRight:'right',Space:'do'};
 on(window,'keyup',e=>held.delete(bindings[e.code]));
 on(window,'blur',()=>pause(true));
 on(document,'visibilitychange',()=>{if(document.hidden)pause(true)});
 function animate(ms){
   raf=requestAnimationFrame(animate);
   const dt=last?Math.min(.1,(ms-last)/1000):0;last=ms;
   if(!s||paused||document.hidden||document.querySelector('dialog[open]'))return;
   if(hit){
     hit.progress+=dt/.72;
     if(hit.progress>=1){const id=hit.id;s=null;done(id);return}
   }else{
     settle(advance(s,dt,Number(held.has('right'))-Number(held.has('left')),held.has('do')));
   }
   const ready=frame(s).ready;
   $('do').classList.toggle('ready',ready||s.incident);
   $('pace').value=s.incident?1:Math.max(0,1-s.age/12);
   if(!hit&&s.route==='rain'&&!s.incident)$('do').textContent=t('Hold','Tahan','按住')+' '+Math.min(100,Math.floor(s.held/.85*100))+'%';
   const speech=cue?.speaker==='Santa'?actors.mouthAt(cue.track,cue.at+Math.max(0,ctx.currentTime-cue.origin-(ctx.outputLatency||0)),lang).Santa:0;
   world.draw(s,dt,held.has('do'),speech,hit);
 }
 function update(state,language,callback){
   const changed=round!==state;
   if(changed){round=state;s=stage(state);hit=null;release();last=0}
   lang=language;done=callback;
   $('port').prepend(canvas);
   const [verb,tip]=s.incident?[t('Choose','Pilih','选择'),t('Walk to the numbered gift and choose it.','Pergi ke hadiah bernombor dan pilih.','走到对应编号的礼物旁并选择。')]:{
    lift:[t('Enter','Masuk','进入'),t('Move under the arrow. Enter when the doors open.','Berdiri di bawah anak panah. Masuk apabila pintu terbuka.','走到箭头下，等门打开再进入。')],
    pole:[t('Grab','Capai','抓住'),t('Follow the swinging ring. Jump and grab when it turns mint green.','Ikut gelang berayun. Capai apabila hijau.','跟着摆动的圆环，变绿时跳起抓住。')],
    cats:[t('Feed','Beri makan','喂食'),t('Catch up to the cat and feed it inside the ring.','Kejar kucing dan beri makan dalam gelang.','追上猫咪，在圆环内喂食。')],
    rain:[t('Hold','Tahan','按住'),t('Follow the cloud. Hold the umbrella in the ring to fill the gauge.','Ikut awan. Tahan payung dalam gelang hingga penuh.','跟着云朵，在圈内按住雨伞直到进度满格。')],
    train:[t('Board','Naik','上车'),t('Run alongside the train and board at the gold door.','Kejar tren dan naik di pintu emas.','跟着列车跑，在金色车门处上车。')]
   }[s.route];
   $('guide').textContent=tip;$('do').textContent=verb;
   for(const id of ['left','right','do']){
     const b=$(id);
     b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);press(id)};
     b.onlostpointercapture=b.onpointerup=b.onpointercancel=()=>held.delete(id);
     b.onclick=e=>{if(!e.detail){press(id);setTimeout(()=>held.delete(id),id==='do'?1000:440)}};
   }
   $('pause').onclick=()=>{unlock();pause(!paused);$('title').focus({preventScroll:true})};
   $('voice').onclick=()=>{enabled=!enabled;voiceLabel();unlock();enabled?line():silence();$('title').focus({preventScroll:true})};
   $('quit').onclick=()=>{release();silence()};
   voiceLabel();pause(paused);$('title').focus({preventScroll:true});
   if(!paused)line();
   world.draw(s,0,false,0,hit);
   if(!raf)raf=requestAnimationFrame(animate);
 }
 unlock();
 return {update,dispose(){events.abort();silence();cancelAnimationFrame(raf);world.dispose();ctx?.close()}};
}
