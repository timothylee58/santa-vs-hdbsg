import { trackSanta, formatCountdown, formatMalaysiaTime, HOME_STOP } from './tracker.js';

const $ = (id) => document.getElementById(id);

export function mountTracker({ now = () => Date.now(), onFlyover }) {
  const route = $('route');
  let built = false;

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
    const s = trackSanta(now());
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
      title = overHome ? 'Santa dah sampai di Pangsapuri Seri KL!' : s.msToHome > 0 ? `Santa baru bertolak dari ${here}` : `Selepas KL, Santa kini berlepas dari ${here}`;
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
