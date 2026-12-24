import { areaFor, places, arrivalAt } from './arrival.js';
import { trackSanta, formatCountdown, formatMalaysiaTime, HOME_STOP } from './tracker.js';

const $ = (id) => document.getElementById(id);

export function mountTracker({ now = () => Date.now(), onFlyover }) {
  const route = $('route');
  let built = false;
  const town = $('town');
  const locate = $('locate');
  const note = $('locationNote');
  const defaultNote = note.textContent;
  const localTime = new Intl.DateTimeFormat('ms-MY',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',hourCycle:'h23',timeZoneName:'short'});
  const malaysiaTime = new Intl.DateTimeFormat('ms-MY',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',hourCycle:'h23',timeZone:'Asia/Kuala_Lumpur'});
  let stop = null;
  let selectedTown = '';
  for (const [name] of places) town.add(new Option(name,name));
  function selectArea(coords,name='') {
    stop = coords ? areaFor(coords) : null;
    selectedTown = name;
    note.textContent = !stop ? defaultNote : stop.east || stop.distance<=600
      ? 'Simulasi dari ' + (stop.name===HOME_STOP?'KL':stop.name) + ' · sekitar ' + stop.distance + ' km. Lokasi tidak disimpan.'
      : 'Di luar laluan Santa. Anggaran ikut zon waktu peranti.';
    tick();
  }
  town.addEventListener('change',()=>{
    const place=places.find(([name])=>name===town.value);
    selectArea(place ? {latitude:place[1],longitude:place[2]} : null, town.value);
  });
  locate.addEventListener('click',()=>{
    if(stop && !selectedTown) { selectArea(null); return; }
    locate.disabled = town.disabled = true;
    note.textContent='Mencari kawasan anda…';
    function done(coords) {
      locate.disabled = town.disabled = false;
      if(!coords) {
        note.textContent='Lokasi tidak tersedia. Pilih bandar atau guna zon waktu peranti.';
        return;
      }
      town.value='';
      selectArea(coords);
    }
    if (!navigator.geolocation) return done(null);
    navigator.geolocation.getCurrentPosition(p=>done(p.coords),()=>done(null),{timeout:8000, maximumAge:300000,enableHighAccuracy:false});
  });

  function build(state) {
    const n = state.stops.length - 1;
    state.stops.forEach((s, i) => {
      const dot = document.createElement('span');
      dot.className = 'routeDot' + (s.name === HOME_STOP ? ' home' : '');
      dot.style.left = (i / n) * 100 + '%';
      route.append(dot);
    });
    const homeIndex = state.stops.indexOf(state.home);
    $('routeHome').style.left = (homeIndex / n) * 100 + '%';
    built = true;
  }

  function tick() {
    const time=now();
    const s = trackSanta(time);
    const arrival=arrivalAt(new Date(s.home.at).getUTCFullYear(),stop);
    const personal=!!stop && !selectedTown;
    const area=selectedTown || stop?.area || 'kawasan anda';
    $('arrivalTitle').textContent='Santa ke '+area;
    $('arrivalCount').textContent=arrival>time ? formatCountdown(arrival-time) : 'Santa dah sampai!';
    const useMYT = selectedTown || stop?.area || stop?.name===HOME_STOP;
    $('arrivalTime').textContent='Anggaran · '+(useMYT ? malaysiaTime.format(arrival)+' MYT' : localTime.format(arrival));
    locate.querySelector('span').textContent=personal?'Padam lokasi':'Guna lokasi';
    const option = personal?'Lokasi saya':'Zon waktu peranti';
    if(town.options[0].textContent!==option) town.options[0].textContent=option;
    if (!built) build(s);
    const dots = route.querySelectorAll('.routeDot');
    dots.forEach((d, i) => d.classList.toggle('passed', i <= s.index));
    $('routeFill').style.width = s.progress * 100 + '%';
    $('routeSleigh').style.left = s.progress * 100 + '%';
    $('routeHome').textContent = `${HOME_STOP} · ${formatMalaysiaTime(s.home.at)}`;

    let title, label, count, next;
    if (s.phase === 'before') {
      title = 'Santa masih membungkus hadiah';
      label = 'Berlepas dalam';
      count = formatCountdown(s.msToNext);
      next = `Destinasi pertama ialah ${s.stops[1].name}. Santa tiba di KL pada tengah malam.`;
    } else if (s.phase === 'flying') {
      const here = s.stops[s.index].name;
      const overHome = here === HOME_STOP;
      title = overHome ? 'Selamat Hari Krismas! Santa dah tiba di KL.' : s.msToHome > 0 ? `Santa baru bertolak dari ${here}` : `Selepas KL, Santa kini berlepas dari ${here}`;
      label = s.msToHome > 0 ? 'Tiba di KL dalam' : `${s.next.name} dalam`;
      count = formatCountdown(s.msToHome > 0 ? s.msToHome : s.msToNext);
      next = `Seterusnya, ${s.next.name} pada ${formatMalaysiaTime(s.next.at)}`;
    } else {
      title = 'Santa dah balik!';
      label = 'Perjalanan selesai';
      count = 'Semua dah sampai';
      next = 'Semua hadiah telah dihantar.';
    }
    $('trackerTitle').textContent = title;
    $('trackerLabel').textContent = label;
    $('trackerCount').textContent = count;
    $('trackerNext').textContent = next;
    route.dataset.phase = s.phase;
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
  setInterval(tick, 1000);
}
