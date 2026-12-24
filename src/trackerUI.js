import { language, onLanguage, say, tr } from './language.js';
import { areaFor, places, arrivalAt } from './arrival.js';
import { trackSanta, formatCountdown, HOME_STOP } from './tracker.js';
import { watchingGlobe } from './landing.js';
import { CHASE_SECONDS, flightAt, KL, distanceKm, PREVIEW_MS, previewTime, crossedMidnight } from './flight.js';

const $ = id => document.getElementById(id);
const cityName = name => tr(name === 'North Pole' ? 'Kutub Utara' : name === HOME_STOP ? 'Kuala Lumpur' : name);
const clockOptions = {day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',hourCycle:'h23'};
function countdown(ms){
  const value=formatCountdown(ms);
  if(language!=='zh-Hans') return value;
  return value.replace('d','天').replace('h','时').replace('m','分').replace('s','秒');
}
const integer = new Intl.NumberFormat('en-MY',{maximumFractionDigits:0});

export function mountTracker({ now = () => Date.now(), onFlyover, onArrival, onApproach, canChase }) {
  const town = $('town'), locate = $('locate'), note = $('locationNote');
  const defaultNote = 'Pilih bandar atau guna lokasi anda. Lokasi kekal pada peranti ini.';
  let localTime,malaysiaTime,failed=false;
  const own = new Option('Lokasi saya','gps');
  let destination = KL, stop = null, personal = false, globe;
  for (const [name] of places.slice(1)) town.add(new Option(name,name));

  function selectArea(coords, gps = false) {
    personal = gps;
    // Only this page keeps the chosen point. Never put it into storage, room links or requests.
    destination = coords ? [coords.longitude, coords.latitude] : KL;
    stop = coords ? areaFor(coords) : null;
    if (gps) {
      town.add(own);
      town.value='gps';
    } else own.remove();
    failed=false;
    updateLocation();
    tick(true);
  }
  function updateLocation(){
    locate.querySelector('span').textContent=tr(personal?'Padam lokasi':'Guna lokasi');
    if(locate.disabled) note.textContent=tr('Mencari kawasan anda…');
    else if(failed) note.textContent=tr('Lokasi tidak tersedia. Pilih bandar untuk melihat jarak dan masa tiba.');
    else note.textContent = !stop ? tr(defaultNote) : stop.distance <= 600
      ? tr('Jarak garis lurus. Anggaran tiba melalui {0}. Lokasi tidak disimpan.',cityName(stop.name))
      : tr('Di luar laluan Santa. Anggaran ikut zon waktu peranti.');
  }
  town.addEventListener('change',()=>{
    const place=places.find(([name])=>name===town.value);
    selectArea(place ? {latitude:place[1],longitude:place[2]} : null);
  });
  locate.addEventListener('click',()=>{
    if (personal) { town.value=''; selectArea(null); return; }
    locate.disabled = town.disabled = true;
    updateLocation();
    function done(coords) {
      locate.disabled = town.disabled = false;
      if(!coords) {
        failed=true;updateLocation();
        return;
      }
      selectArea(coords,true);
    }
    if (!navigator.geolocation) return done(null);
    navigator.geolocation.getCurrentPosition(p=>done(p.coords),()=>done(null),{timeout:8000,maximumAge:300000,enableHighAccuracy:false});
  });

  const planet=$('planet'), preview=$('previewRoute');
  const still=matchMedia('(prefers-reduced-motion: reduce)');
  let timer,previous=null,started=null,holdUntil=0;
  function stopPreview(){
    started=null;
    holdUntil=0;
  }
  preview.addEventListener('click',()=>{
    if(started!==null) stopPreview();
    else {
      planet.scrollIntoView({block:'center',behavior:'instant'});
      started=performance.now();
      globe.follow();
    }
    tick();
  });
  document.addEventListener('keydown',event=>{
    if(event.key==='Escape' && started!==null){stopPreview();tick();}
  });
  function tick(changed = false) {
    clearTimeout(timer);
    const live=now(), current=trackSanta(live), homeTime=current.home.at;
    const approach=crossedMidnight(previous,live,homeTime-CHASE_SECONDS*1000);
    const crossing=crossedMidnight(previous,live,homeTime);
    previous=live;
    const watching=watchingGlobe(planet);
    if(changed || crossing || approach || (started!==null && (!watching || !globe.following()))) stopPreview();
    const elapsed=started===null ? 0 : performance.now()-started;
    const complete=started!==null && elapsed>=PREVIEW_MS;
    if(complete){started=null;holdUntil=performance.now()+2300;}
    const holding=performance.now()<holdUntil;
    const showing=started!==null || holding;
    const cutTime=homeTime-(canChase()?CHASE_SECONDS*1000:0);
    const time=showing ? Math.min(cutTime,previewTime(homeTime,holding?PREVIEW_MS:elapsed)) : live;
    const label=preview.querySelector('span');
    const action=tr(showing?'Hentikan pratonton':'Pratonton perjalanan ke KL');
    if(label.textContent!==action) label.textContent=action;
    preview.setAttribute('aria-pressed',String(showing));
    preview.disabled=!globe || holding || (live>=homeTime && live<homeTime+120000);
    const caption=showing ? tr('Pratonton · {0} MYT',new Date(time+28800000).toISOString().slice(11,19)) : tr('Simulasi penerbangan');
    const sim=document.querySelector('.simLabel');
    if(sim.textContent!==caption) sim.textContent=caption;
    const s=showing ? trackSanta(time) : current;
    const flight=flightAt(s);
    const arrival=stop ? arrivalAt(new Date(s.home.at).getUTCFullYear(),stop) : s.home.at;
    const area=personal ? (stop.area || 'lokasi anda') : town.value || 'Kuala Lumpur';
    $('arrivalTitle').textContent=tr('Santa ke {0}',tr(area));
    $('arrivalCount').textContent=arrival>time ? countdown(arrival-time) : tr('Dah tiba!');
    $('etaLabel').textContent=tr(arrival>time ? 'Tiba dalam' : 'Status');
    const useMYT = !personal || stop?.area || stop?.name===HOME_STOP;
    $('arrivalTime').textContent=tr('Anggaran')+' · '+(useMYT ? malaysiaTime.format(arrival)+' MYT' : localTime.format(arrival));
    const km=distanceKm(flight.point,destination);
    $('distance').textContent=(km>0.001 && km<1 ? '< 1' : integer.format(km))+' '+tr('km');
    if(time>=homeTime && time<homeTime+12000){
      $('trackerTitle').textContent=tr('Kuala Lumpur');
      $('trackerNext').textContent=tr('Santa terbang di atas pangsapuri · 25 Dis, 00:00 MYT');
    } else if(s.phase==='flying'){
      $('trackerTitle').textContent=cityName(s.stops[s.index].name)+' → '+cityName(s.next.name);
      $('trackerNext').textContent=tr('Tiba di {0} pada {1}',cityName(s.next.name),malaysiaTime.format(s.next.at)+' MYT');
    } else {
      $('trackerTitle').textContent=tr('Kutub Utara');
      $('trackerNext').textContent=tr(s.phase==='before' ? 'Santa sedang membungkus hadiah. Destinasi pertama ialah Kiritimati.' : 'Semua hadiah dah sampai. Santa balik ke bengkel!');
    }
    const home = time>=s.home.at;
    $('trackerLabel').textContent=tr(s.phase==='before' ? 'Berlepas dalam' : home ? 'Selamat Hari Krismas!' : 'Kuala Lumpur');
    $('trackerCount').textContent=s.phase==='before' ? countdown(s.msToNext) : tr(home ? 'Santa dah singgah di KL' : '25 Dis, 00:00 MYT');
    globe?.update(flight,destination,changed,tr(personal ? 'Lokasi saya' : area));
    if(watching && globe?.following()){
      if(approach) onApproach();
      else if(complete || crossing) onArrival(complete);
    }
    const close=flight.phase==='flying' && flight.toKL<=900 && flight.toKL>=-95;
    const delay=watching && !still.matches ? (started!==null ? 55 : close ? 180 : 1000) : 1000;
    timer=setTimeout(tick,Math.min(delay,1000-live%1000));
  }

  let waveTimer;
  $('wave').addEventListener('click', () => {
    onFlyover?.();
    const s = trackSanta(now());
    say($('waveBack'),s.phase === 'flying' ? 'Santa lambai balik dari atas kereta luncur!' : 'Santa nampak! Dia lambai balik dari bengkel.');
    clearTimeout(waveTimer);
    waveTimer = setTimeout(() => say($('waveBack'),''), 3000);
  });

  function translateTracker(){
    const locale=language==='ms'?'ms-MY':language==='en'?'en-GB':'zh-Hans';
    localTime=new Intl.DateTimeFormat(locale,{...clockOptions,timeZoneName:'short'});
    malaysiaTime=new Intl.DateTimeFormat(locale,{...clockOptions,timeZone:'Asia/Kuala_Lumpur'});
    own.text=tr('Lokasi saya');
    places.forEach(([name],i)=>town.options[i].text=tr(name));
    updateLocation();
    tick();
  }
  onLanguage(translateTracker);
  translateTracker();

  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){clearTimeout(timer);previous=null;stopPreview();}
    else tick();
  });
  const lazy = new IntersectionObserver(([entry])=>{
    if(!entry.isIntersecting) return;
    lazy.disconnect();
    import('./globe.js').then(({mountGlobe})=>{
      globe=mountGlobe($('planet'));
      tick();
    }).catch(error=>{
      say($('globeLoading'),'Glob tidak tersedia. Masa dan jarak masih dikemas kini.');
      document.querySelector('.planetSide').classList.add('offline');
      console.warn('Globe unavailable',error);
    });
  },{rootMargin:'400px'});
  lazy.observe($('planet'));
}
