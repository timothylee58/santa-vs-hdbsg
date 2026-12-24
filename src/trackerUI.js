import { areaFor, places, arrivalAt } from './arrival.js';
import { trackSanta, formatCountdown, HOME_STOP } from './tracker.js';
import { flightAt, KL, distanceKm } from './flight.js';

const $ = id => document.getElementById(id);
const cityName = name => name === 'North Pole' ? 'Kutub Utara' : name === HOME_STOP ? 'Kuala Lumpur' : name;
const clockOptions = {day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',hourCycle:'h23'};
const localTime = new Intl.DateTimeFormat('ms-MY',{...clockOptions,timeZoneName:'short'});
const malaysiaTime = new Intl.DateTimeFormat('ms-MY',{...clockOptions,timeZone:'Asia/Kuala_Lumpur'});
const integer = new Intl.NumberFormat('en-MY',{maximumFractionDigits:0});

export function mountTracker({ now = () => Date.now(), onFlyover }) {
  const town = $('town'), locate = $('locate'), note = $('locationNote');
  const defaultNote = note.textContent;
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
    locate.querySelector('span').textContent = gps ? 'Padam lokasi' : 'Guna lokasi';
    note.textContent = !stop ? defaultNote : stop.east || stop.distance <= 600
      ? 'Jarak garis lurus. Anggaran tiba melalui ' + cityName(stop.name) + '. Lokasi tidak disimpan.'
      : 'Di luar laluan Santa. Anggaran ikut zon waktu peranti.';
    tick(true);
  }
  town.addEventListener('change',()=>{
    const place=places.find(([name])=>name===town.value);
    selectArea(place ? {latitude:place[1],longitude:place[2]} : null);
  });
  locate.addEventListener('click',()=>{
    if (personal) { town.value=''; selectArea(null); return; }
    locate.disabled = town.disabled = true;
    note.textContent='Mencari kawasan anda…';
    function done(coords) {
      locate.disabled = town.disabled = false;
      if(!coords) {
        note.textContent='Lokasi tidak tersedia. Pilih bandar untuk melihat jarak dan masa tiba.';
        return;
      }
      selectArea(coords,true);
    }
    if (!navigator.geolocation) return done(null);
    navigator.geolocation.getCurrentPosition(p=>done(p.coords),()=>done(null),{timeout:8000,maximumAge:300000,enableHighAccuracy:false});
  });

  function tick(changed = false) {
    const time=now();
    const s=trackSanta(time);
    const flight=flightAt(s);
    const arrival=stop ? arrivalAt(new Date(s.home.at).getUTCFullYear(),stop) : s.home.at;
    const area=personal ? (stop.area || 'lokasi anda') : town.value || 'Kuala Lumpur';
    $('arrivalTitle').textContent='Santa ke '+area;
    $('arrivalCount').textContent=arrival>time ? formatCountdown(arrival-time) : 'Dah tiba!';
    $('etaLabel').textContent=arrival>time ? 'Tiba dalam' : 'Status';
    const useMYT = !personal || stop?.area || stop?.name===HOME_STOP;
    $('arrivalTime').textContent='Anggaran · '+(useMYT ? malaysiaTime.format(arrival)+' MYT' : localTime.format(arrival));
    const km=distanceKm(flight.point,destination);
    $('distance').textContent=km>0.001 && km<1 ? '< 1 km' : integer.format(km)+' km';
    if(s.phase==='flying'){
      $('trackerTitle').textContent=cityName(s.stops[s.index].name)+' → '+cityName(s.next.name);
      $('trackerNext').textContent='Tiba di '+cityName(s.next.name)+' pada '+malaysiaTime.format(s.next.at)+' MYT';
    } else {
      $('trackerTitle').textContent='Kutub Utara';
      $('trackerNext').textContent=s.phase==='before' ? 'Santa sedang membungkus hadiah. Destinasi pertama ialah Kiritimati.' : 'Semua hadiah dah sampai. Santa balik ke bengkel!';
    }
    const home = time>=s.home.at;
    $('trackerLabel').textContent=s.phase==='before' ? 'Berlepas dalam' : home ? 'Selamat Hari Krismas!' : 'Kuala Lumpur';
    $('trackerCount').textContent=s.phase==='before' ? formatCountdown(s.msToNext) : home ? 'Santa dah singgah di KL' : '25 Dis, 00:00 MYT';
    globe?.update(flight,destination,changed,personal ? 'Lokasi saya' : area);
  }

  let waveTimer;
  $('wave').addEventListener('click', () => {
    onFlyover?.();
    const s = trackSanta(now());
    $('waveBack').textContent = s.phase === 'flying' ? 'Santa lambai balik dari atas kereta luncur!' : 'Santa nampak! Dia lambai balik dari bengkel.';
    clearTimeout(waveTimer);
    waveTimer = setTimeout(() => ($('waveBack').textContent = ''), 3000);
  });

  tick();
  setInterval(tick,1000);
  document.addEventListener('visibilitychange',()=>{ if(!document.hidden) tick(); });
  const lazy = new IntersectionObserver(([entry])=>{
    if(!entry.isIntersecting) return;
    lazy.disconnect();
    import('./globe.js').then(({mountGlobe})=>{
      globe=mountGlobe($('planet'));
      tick();
    }).catch(error=>{
      $('globeLoading').textContent='Glob tidak tersedia. Masa dan jarak masih dikemas kini.';
      document.querySelector('.planetSide').classList.add('offline');
      console.warn('Globe unavailable',error);
    });
  },{rootMargin:'400px'});
  lazy.observe($('planet'));
}
