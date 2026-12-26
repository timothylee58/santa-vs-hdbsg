const santa = `<svg class="santa" aria-hidden="true" viewBox="0 0 64 64" fill="none" stroke="#173c34" stroke-width="2.5" stroke-linejoin="round">
<path fill="#e8442f" d="M8 22Q12 1 31 3Q48 3 57 19L44 16L48 26Z"/><circle cx="56" cy="21" r="6" fill="#fffdf4"/>
<path fill="#fffdf4" d="M9 31Q0 45 12 48Q13 56 22 55Q30 67 39 55Q48 56 49 48Q60 44 51 30Z"/>
<rect x="11" y="19" width="38" height="25" rx="12" fill="#ffbf86"/><path fill="#fffdf4" d="M8 19Q27 13 49 19Q55 21 50 29Q31 24 9 29Q3 27 8 19Z"/>
<path d="M21 32v2m18-2v2" stroke-width="3.5" stroke-linecap="round"/><circle cx="30" cy="43" r="5" fill="#963e2b"/>
<path fill="white" d="M30 37Q20 33 14 42Q21 47 30 42Q39 47 46 42Q39 33 30 37Z"/><ellipse cx="30" cy="37" rx="5" ry="3.4" fill="#ff8059" stroke-width="1.6"/></svg>`;
import './v2.css';
import {controls,session} from './play.js';
import {catalog, start, move, view, loadProfile, finish} from './engine.js';
import {scene} from './art.js';
import {begin, standings, submit} from './competition.js';

const shapes={
 lift:'M3 3h18v18H3zM12 3v18M5 11l2.5-3 2.5 3m4 2 2.5 3 2.5-3',
 pole:'M2 4q10 5 20 0M5 5v4l-3 4 3 2 2-2v7h10v-7l2 2 3-2-3-4V5M9 7q3 6 6 0',
 cats:'M3 12V4l6 4h6l6-4v8q2 9-9 9T3 12M8 12v1m8-1v1m-5 2h2l-1 1zM1 15l5 1m12 0 5-1',
 rain:'M2 12a10 9 0 0 1 20 0q-2-2-5 0-5-2-10 0-3-2-5 0m10-9V1m0 11v7q0 5-4 1M5 15l-1 3m15-3-1 3',
 train:'M5 4q7-3 14 0v13H5zM5 11h14m-7-8v8m-4 3h1m6 0h1M8 17l-4 5m12-5 4 5M7 20h10',
 pin:'M12 22S4 14 4 10a8 8 0 1 1 16 0c0 4-8 12-8 12m0-15a3 3 0 1 0 0 6 3 3 0 1 0 0-6',
 trophy:'M6 3h12v5q0 7-6 7T6 8zM6 5H2q0 6 5 6m11-6h4q0 6-5 6M12 15v5m-5 1h10',
 arrow:'M3 12h17m-7-7 7 7-7 7', refresh:'M20 4v6h-6m6 0a8.5 8.5 0 1 0 0 6',
 gift:'M2 8h20v4H2zM4 12v9h16v-9M12 8v13M12 8C0 8 6-5 12 8c12 0 6-13 0 0',
};
const icon=id=>`<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.9"><path d="${shapes[id]}"/></svg>`;
const safe=value=>String(value??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const languages=[['en','English'],['ms','Bahasa Melayu'],['zh-Hans','中文']];

export function mount(region,loadActors){
 let live=null, ready=null;
 const probe=document.createElement('canvas');
 if(probe.getContext('webgl2')){
   ready=Promise.all([import('./stage3d.js'),loadActors()]).catch(()=>null);
   probe.getContext('webgl2').getExtension('WEBGL_lose_context')?.loseContext();
 }
 const root=document.getElementById('v2');
 const sg=region==='sg';
 const storageKey='santa-'+region+'-language';
 let lang=sg?'en':'ms';
 try {
   const saved=localStorage.getItem(storageKey);
   if(languages.some(([id])=>id===saved)) lang=saved;
 } catch {}
 const t=(en,ms,zh)=>lang==='zh-Hans'?zh:lang==='ms'?ms:en;
 let profile=loadProfile(region);
 let route='lift', city=catalog(region,lang).districts[0].id;
 let state=null, previous=null, status='', board=null, loading=false, version=0;
 const $=id=>document.getElementById(id);
 const team=code=>code==='sg'?t('Singapore','Singapura','新加坡'):t('Malaysia','Malaysia','马来西亚');
 const classic=()=>t('Classic Mode','Mod Klasik','经典模式');
 const exit=()=>t('End run','Tamatkan misi','结束挑战');
 const retry=()=>t('Try again','Cuba lagi','再来一次');
 const heading=()=>t('Christmas deliveries','Penghantaran Krismas','圣诞派送');
 function drawBoard(){
   const target=$('cup');
   const title=t('Causeway Cup','Piala Tambak','长堤杯');
   const label=t('Refresh scores','Muat semula skor','刷新比分');
   target.innerHTML=`<div class="cupTop"><h2>${icon('trophy')}${title}</h2><button id="refresh" type="button" aria-label="${label}" title="${label}" ${loading?'disabled':''}>${icon('refresh')}</button></div>
   ${board?`<div class="teams">${['sg','my'].map(code=>{
      const runs=Number(board[code].runs);
      const avg=runs?Number(board[code].average):0;
      return `<div class="team ${code}"><div><strong><span aria-hidden="true">${code==='sg'?'🇸🇬':'🇲🇾'}</span> ${team(code)}</strong><small>${runs.toLocaleString(lang)} ${t(runs===1?'run':'runs','misi','局')}</small><b>${runs?avg.toFixed(1):'—'}</b></div><meter min="0" max="100" value="${avg}" aria-label="${team(code)}"></meter></div>`;
   }).join('')}</div><p>${t('Average score out of 100 across completed runs. Higher wins.','Purata skor daripada 100 bagi misi yang tamat. Skor tertinggi menang.','每局平均分，满分 100。平均分高的一方获胜。')}</p>`
   :`<p>${loading?t('Checking scores…','Menyemak skor…','正在查看比分…'):t('Scores unavailable. You can still earn XP on this device.','Skor tidak tersedia. Anda masih boleh kumpul XP pada peranti ini.','暂时无法查看比分。仍可在本机累积经验。')}</p>`}`;
 }
 async function refresh(){
   if(loading) return;
   const token=++version;
   loading=true;
   drawBoard();
   let data;
   try{data=await standings()}catch{}
   if(token!==version) return;
   loading=false;
   board=data;
   drawBoard();
 }
 function receipt(){
   return status==='sending'?t('Sending score…','Menghantar skor…','正在提交分数…')
     :status==='sent'?t('Score added to the cup.','Skor dikira dalam piala.','比分已更新。')
     :t('Score stayed on this device.','Skor disimpan pada peranti ini sahaja.','本局分数仅保存在此设备上。');
 }
 async function send(run){
   const token=++version;
   loading=true;
   drawBoard();
   let data;
   try{ data=await submit(region,run.score,run.id,run); }catch{}
   if(token!==version) return;
   loading=false;
   if(data) board=data;
   drawBoard();
   if(state?.id===run.id){
     status=data?'sent':'local';
     $('receipt').textContent=receipt();
   }
 }
 function hud(v){
   if(v && !v.done) return `<div class="hud"><strong>${t('Move','Langkah','步骤')} ${v.step} / ${v.total}</strong>
    <span class="hearts" aria-label="${t('Lives','Nyawa','生命')} ${v.lives}"><span aria-hidden="true">${'♥'.repeat(v.lives)}<i>${'♥'.repeat(3-v.lives)}</i></span></span>
    <strong>${v.score} / 100</strong></div>`;
   const next=catalog(region,lang).districts.find(d=>d.xp>profile.xp);
   return `<div class="hud profile"><div><b>${t('Level','Tahap','等级')} ${profile.level}</b> · ${profile.xp} XP
     <progress aria-label="XP" value="${profile.xp%100}" max="100"></progress></div>
     <div class="next">${next?t(`${next.xp-profile.xp} XP to unlock ${next.name}`,`Baki ${next.xp-profile.xp} XP untuk buka ${next.name}`,`再获得 ${next.xp-profile.xp} XP 即可解锁${next.name}`):t('All areas unlocked','Semua kawasan dibuka','所有地区已解锁')}</div></div>`;
 }
 function menu(routes){
   if(ready)routes=routes.map(r=>({...r,description:{
     lift:t('Time the sliding doors.','Masuk sebelum pintu tertutup.','抓准电梯开门时机。'),
     pole:t('Leap for the swinging bar.','Lompat dan capai palang.','跳起抓住摆动的横杆。'),
     cats:t('Chase and feed the cats.','Kejar dan beri kucing makan.','追上猫咪并喂食。'),
     rain:t('Hold your umbrella steady.','Pastikan payung stabil.','撑稳雨伞。'),
     train:t('Run for the golden door.','Kejar pintu emas.','奔向金色车门。')
   }[r.id]}));
   return `<h2 id="title" tabindex="-1">${t('Choose your route','Pilih laluan','选择路线')}</h2>
    <div class="routes">${routes.map(r=>`<button class="route" data-route="${r.id}" type="button" aria-pressed="${route===r.id}">
      <span class="routeIcon">${icon(r.id)}</span>
      <span><b>${r.name}</b><small>${r.description}</small></span>
      ${profile.badges.includes(r.id)?`<span class="gold" aria-label="${t('Badge','Lencana','徽章')}">★</span>`:''}
      <span class="marker" aria-hidden="true">${route===r.id?'✓':''}</span></button>`).join('')}</div>
    <button class="mainBtn" id="start" type="button">${ready?t('Play in 3D','Main dalam 3D','开始 3D 游戏'):t('Start delivery','Mula hantar','开始派送')}${icon('arrow')}</button>
    <p class="rule">${t('6 moves · 3 lives · 2 surprise incidents','6 langkah · 3 nyawa · 2 kejutan','6 步 · 3 条命 · 2 次突发事件')}</p>`;
 }
 function prompt(v){
   return `<div class="qbar"><b class="eyebrow ${v.incident?'alert':''}">${v.incident?t('Surprise!','Kejutan!','突发事件！'):t('Delivery in progress','Sedang menghantar','派送中')}</b><button id="quit">${exit()}</button></div>
    <h2 id="title" tabindex="-1">${safe(v.headline)}</h2>
    <p class="meter">${safe(v.meter)}</p><p class="question">${safe(v.prompt)}</p>
    <div class="choices">${v.choices.map((c,i)=>`<button data-action="${c.id}"><span>${i+1}</span>${safe(c.label)}</button>`).join('')}</div>
    <p class="feedback" role="status">${safe(v.feedback)}</p>`;
 }
 function result(v,districts){
   const unlocked=districts.filter(d=>d.xp>previous.xp && d.xp<=profile.xp);
   const badge=profile.badges.includes(route)&&!previous.badges.includes(route);
   return `<div class="finish"><div class="seal">${icon(v.won?'trophy':'gift')}</div>
    <h2 id="title" tabindex="-1">${v.won?t('Parcel delivered!','Hadiah sampai!','礼物送达！'):t('Out of lives','Nyawa habis','生命用完了')}</h2>
    <p>${safe(v.prompt)}</p><p>${safe(v.feedback)}</p><div class="points"><b>${v.score}</b> / 100 &nbsp; · &nbsp; +${v.xp} XP</div>
    <p>${t('Personal best','Skor terbaik','个人最高分')} · ${profile.best[route]} / 100</p>
    ${badge?`<p class="unlock">★ ${t('Route badge earned','Lencana laluan diperoleh','获得路线徽章')}</p>`:''}
    ${unlocked.map(d=>`<p class="unlock">${icon('pin')}${t('Unlocked','Dibuka','已解锁')} · ${d.name}</p>`).join('')}
    <p id="receipt" role="status">${receipt()}</p>
    <button class="mainBtn" id="start">${v.won?t('Play again','Main lagi','再玩一次'):retry()}${icon('arrow')}</button>
    <button id="menu">${t('Change route','Tukar laluan','更换路线')}</button></div>`;
 }
 function render(focus){
   document.documentElement.lang=lang;
   const {routes,districts}=catalog(region,lang);
   const v=state?view(state,lang):null;
   const area=districts.find(d=>d.id===city);
   const locationLabel=t('Delivery area','Kawasan penghantaran','派送地区');
   const name='Santa <em>vs.</em> '+(sg?'HDB':'Pangsapuri');
   root.innerHTML=`<header><div class="wrap top">${santa}<h1>${name}</h1>
     <a id="tracker" href="./#jejak-santa">${t("Track Santa","Jejak Santa","追踪圣诞老人")}</a>
     <a id="classic" href="./?mode=classic">${classic()}</a>
     <select id="language" aria-label="${t('Language','Bahasa','语言')}">${languages.map(([id,label])=>`<option value="${id}" ${lang===id?'selected':''}>${label}</option>`).join('')}</select>
     </div></header>
     <div class="wrap main">
     <div class="heading"><div><span class="eyebrow">${team(region)} · V2</span><h2>${heading()}</h2></div>
     <div class="area">${icon('pin')}${v?`<strong>${area.name}</strong>`:`<select id="city" aria-label="${locationLabel}">${districts.map(d=>`<option value="${d.id}" ${d.id===city?'selected':''} ${d.xp>profile.xp?'disabled':''}>${d.name}${d.xp>profile.xp?' · '+d.xp+' XP':''}</option>`).join('')}</select>`}</div></div>
     <div class="game">
      <div class="left"><div class="screen">${live?'<div id="port"><progress id="pace" max="1" value="1"></progress></div>':'<div class="art">'+scene({region,route,step:v?Math.min(v.step-1,5):0,city})+'</div>'}${hud(v)}</div>
      ${!v?`<div class="record"><b>★ ${profile.badges.length}/5 ${t('badges','lencana','徽章')}</b><b>${profile.wins}/${profile.plays} ${t('wins','menang','获胜')}</b><span>${t('Progress on this device','Kemajuan pada peranti ini','本机进度')}</span></div>`:''}</div>
      <section class="panel">${!v?menu(routes):v.done?result(v,districts):live?controls(v,t):prompt(v)}</section>
     </div><section id="cup"></section></div>
     <dialog aria-labelledby="confirm"><h2 id="confirm">${exit()}?</h2><p>${t('You’ll lose this run’s XP.','XP misi ini akan hilang.','本局经验将不会保留。')}</p><button class="mainBtn" id="resume">${t('Keep playing','Teruskan','继续游戏')}</button><button id="menuQuit">${exit()}</button></dialog>`;
   drawBoard();
   if(live){
     live.update(state,lang,complete);
     if(focus==='#title')root.querySelector('.game').scrollIntoView({block:'start'});
     return;
   }
   if(focus){
     const el=root.querySelector(focus);
     el?.focus({preventScroll:true});
     if(focus==='#title'){
       const game=root.querySelector('.game');
       const anchor=game.offsetHeight>innerHeight?root.querySelector('.hud'):game;
       if(anchor.getBoundingClientRect().top<0 || root.querySelector('.panel').getBoundingClientRect().bottom>innerHeight)
         anchor.scrollIntoView({block:'start'});
     }
   }
 }
 function complete(id){
     state=move(state,id);
     if(state.done){
       live?.dispose();live=null;
       previous=profile;
       profile=finish(state);
       status='sending';
     }
     render('#title');
     if(state.done) send(state);
 }
 async function play(){
   if($('start').disabled)return;
   $('start').disabled=true;
   const trigger=$('start');
   const assets=ready&&await ready;
   if(!trigger.isConnected)return;
   if(assets){
     const canvas=document.createElement('canvas');
     try{
       const [module,actors]=assets;
       const world=module.theatre(canvas,actors,region,city,route);
       live=session(world,actors,t,region,canvas);
       canvas.addEventListener('webglcontextlost',()=>{
         if(canvas.isConnected&&live){live?.dispose();live=null;ready=null;render('#title')}
       });
     }catch(e){console.warn('Illustrated mode',e);live=null}
   }

   state=start(region,route,city);
   try { Promise.resolve(begin(state.id,region,route,state.seed)).catch(()=>{}); } catch { /* Offline play is always available. */ }
   render('#title');
 }
 root.addEventListener('change',e=>{
   if(e.target.id==='language'){
     lang=e.target.value;
     try{localStorage.setItem(storageKey,lang)}catch{}
     render('#language');
   }else if(e.target.id==='city'){
     city=e.target.value;
     render('#city');
   }
 });
 root.addEventListener('click',e=>{
   const b=e.target.closest('button');
   if(!b || b.disabled || !root.contains(b)) return;
   if(b.dataset.route){
     route=b.dataset.route;
     render('[data-route="'+route+'"]');
   }else if(b.dataset.action && state && !state.done){
     complete(b.dataset.action);
   }else if(b.id==='start') play();
   else if(b.id==='menu'||b.id==='menuQuit'){
     live?.dispose();live=null;state=null;
     render('#title');
   }else if(b.id==='quit') root.querySelector('dialog').showModal();
   else if(b.id==='resume') root.querySelector('dialog').close();
   else if(b.id==='refresh') refresh();
 });
 render();
 refresh();
}
