import { language, mountLanguage, onLanguage, say, tr } from './language.js';
import { createClient } from '@supabase/supabase-js';
import { ENDINGS, STAMPS, ROUND_SECONDS, readRoom, roundPhase } from './story.js';
import { mountRide } from './ride.js';
import { showLanding } from './landing.js';
import { mountTracker } from './trackerUI.js';
import { mountCctv } from './cctv.js';
import { mountFireworks } from './fireworks.js';
import { mountFlyover } from './flyover.js';
import { sound } from './audio.js';
import './style.css';
import { paintEstate } from './illustration.js';

mountLanguage();
const $ = (id) => document.getElementById(id);
const room = readRoom(new URLSearchParams(location.search).get('room'));
const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
const buttons = [...document.querySelectorAll('[data-choice]')];
let voter, voted = null, busy = false, ready = false, refreshVersion = 0, live = false;
let round = null, revealSeen = null, db = null;
let refresh = async () => {};
function showRoom(){ $('roomName').textContent = tr('Bilik')+' · '+room; }
showRoom();
onLanguage(showRoom);
paintEstate($('estateArt'));

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const flyover = mountFlyover({ reducedMotion, onFly: () => sound.bells() });
mountCctv(document.getElementById('cctv'));

// Sound stays off until asked for. A saved "on" waits for the first tap, since browsers block audio before a gesture.
const soundBtn = $('soundToggle');
const soundButtons = [soundBtn, $('filmSound')];
$('filmSound').append(soundBtn.querySelector('svg').cloneNode(true));
const musicBtn = $('musicToggle');
let score = true;
try { score = localStorage.getItem('santa-my-music') !== 'off'; } catch {}
sound.setMusic(score);
function showSound(on) {
  musicBtn.setAttribute('aria-pressed',String(on && score));
  musicBtn.title = tr(on && score ? 'Jeda muzik' : 'Mainkan muzik');
  for (const button of soundButtons) {
    button.setAttribute('aria-pressed', String(on));
    button.title = tr(on ? "Matikan bunyi" : "Hidupkan bunyi");
  }
  if (on && !reducedMotion) sound.warmFilm(language);
}
musicBtn.addEventListener('click', () => {
  score = musicBtn.getAttribute('aria-pressed') !== 'true';
  sound.setMusic(score);
  if (score && !sound.enabled) sound.setEnabled(true);
  showSound(sound.enabled);
  try {
    localStorage.setItem('santa-my-music',score ? 'on' : 'off');
    localStorage.setItem('santa-my-sound',sound.enabled ? 'on' : 'off');
  } catch {}
});
$('ride').addEventListener('click', () => sound.bells());
showSound(false);
onLanguage(()=>showSound(soundBtn.getAttribute('aria-pressed')==='true'));
for (const button of soundButtons) button.addEventListener('click', () => {
  const on = sound.setEnabled(soundBtn.getAttribute('aria-pressed') !== 'true');
  showSound(on);
  sound.click();
  try { localStorage.setItem('santa-my-sound', on ? 'on' : 'off'); } catch {}
});
try {
  if (localStorage.getItem('santa-my-sound') === 'on') {
    showSound(true);
    addEventListener('pointerdown', (e) => { if (e.target.closest('#soundToggle,#filmSound,#musicToggle') || soundBtn.getAttribute('aria-pressed') !== 'true') return; showSound(sound.setEnabled(true)); }, { once: true });
  }
} catch {}

// 3D is the default view; the flat illustration holds the layout while Three.js loads and stays as the fallback.
let scene3d = null;
const stage = $('stage');
const fireworks=mountFireworks(stage, $('previewFireworks'));
const showTime=fireworks.elapsed;
const ride=mountRide(stage,fireworks);
mountTracker({
  onFlyover: () => { sound.click(); flyover.fly(); },
  canChase:ride.available,
  onApproach:()=>{if(ride.available()) showLanding({stage,ride});},
  onArrival:preview=>{
    if(ride.available()) showLanding({stage,ride,preview});
    else showLanding({stage,preview,fireworks,scene:scene3d});
  }
});
const toggle = stage.querySelector('.viewToggle');
function setView(view) {
  if(view==='flat' && stage.hasAttribute('data-ride')) ride.end();
  stage.dataset.view = view;
  for (const b of toggle.querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.view === view));
  scene3d?.setPaused(view !== '3d');
  if (view === 'flat' && STAMPS[stage.dataset.route] && $('stamp').hidden) showStamp(stage.dataset.route);
  try { localStorage.setItem('santa-my-view', view); } catch {}
}
toggle.addEventListener('click', (e) => { const v = e.target.closest('button')?.dataset.view; if (v) { sound.click(); setView(v); } });
import('./scene3d.js').then(({ mountScene }) => {
  scene3d = mountScene(stage, { reducedMotion, showTime, ride, onLiftFloor: (f) => sound.ding(f), onEnding: showStamp });
  scene3d.setRoute(stage.dataset.route, { instant: true });
  if (STAMPS[stage.dataset.route]) showStamp(stage.dataset.route);
  toggle.hidden = false;
  let saved = null;
  try { saved = localStorage.getItem('santa-my-view'); } catch {}
  setView(saved === 'flat' ? 'flat' : '3d');
}).catch((error) => {
  console.warn('3D view unavailable, showing the flat illustration.', error);
});
const voteLink = () => {
  const link = new URL(location.pathname, location.origin);
  link.searchParams.set('room', room);
  return link;
};
// Projector helper: a big QR of this room's link so the audience joins in one scan.
$('showQr').addEventListener('click', async () => {
  sound.click();
  const trigger = $('showQr');
  trigger.disabled = true;
  trigger.setAttribute('aria-busy', 'true');
  try {
  const { toCanvas } = await import('qrcode');
  const href = voteLink().href;
  await toCanvas($('qrCanvas'), href, { width: 320, margin: 4, color: { dark: '#1d2a44', light: '#ffffff' } });
  $('qrLink').textContent = href.replace(/^https?:\/\//, '');
  $('qrDialog').showModal();
  } catch {
    window.prompt(tr('QR gagal dimuat. Salin link undi ini:'), voteLink().href);
  } finally {
    trigger.disabled = false;
    trigger.removeAttribute('aria-busy');
  }
});
$('qrClose').addEventListener('click', () => $('qrDialog').close());
$('share').addEventListener('click', async () => {
  const link = voteLink();
  try {
    await navigator.clipboard.writeText(link.href);
    say($('share').querySelector('span'),'Link disalin!');
    setTimeout(() => say($('share').querySelector('span'),'Salin link undi'), 1800);
  } catch {
    window.prompt(tr('Salin link undi ini:'), link.href);
  }
});

// Badge colour follows connection health so a stale screen is obvious at a glance.
function status(text, state) {
  say($('connection'),text);
  $('connection').dataset.state = state;
}
// Compact big tallies (128K) so a busy room never breaks the button layout.
const fmt = (n) => n >= 10000 ? new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 }).format(n) : String(n);
function controls() {
  const open = roundPhase(round, Date.now()) === 'open';
  for (const b of buttons) {
    b.disabled = busy || !ready || !open || !!voted;
    b.setAttribute('aria-pressed', String(voted === b.dataset.choice));
  }
  const phase = roundPhase(round, Date.now());
  const start = $('startRound');
  start.disabled = stage.hasAttribute('data-finale') || busy || !ready || phase === 'open' || phase === 'closing';
  start.hidden = phase === 'open' || phase === 'closing';
  start.setAttribute('aria-busy', String(busy && !start.hidden));
  const label = tr(busy ? 'Memulakan…' : round ? 'Main lagi' : 'Mula pusingan');
  if (start.querySelector('span').textContent !== label) start.querySelector('span').textContent = label;
}

function pop(choice) {
  const b = $(choice);
  b.classList.remove('pop');
  void b.offsetWidth;
  b.classList.add('pop');
}

// Only decorate new endings and deliberate replays, never a page reload.
let celebrateEnding = false;
const ribbons = stage.querySelector('.ribbons');
function celebrate() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  for (let i = 0; i < 32; i++) {
    const piece = document.createElement('i');
    piece.style.left = (i * 37 % 100) + '%';
    piece.style.setProperty('--drift', (Math.random() * 110 - 55) + 'px');
    piece.style.animationDelay = (Math.random() * 0.55) + 's';
    piece.addEventListener('animationend', () => piece.remove(), { once: true });
    ribbons.append(piece);
  }
}

// The stamp lands when the scene finishes acting out the ending (or at once without 3D).
function showStamp(route) {
  if (!STAMPS[route] || stage.dataset.route !== route) return;
  const el = $('stamp');
  if (!el.hidden) return;
  if (celebrateEnding && route !== 'empty') celebrate();
  celebrateEnding = false;
  say(el, STAMPS[route]);
  say($('verdict'),ENDINGS[route][0]);
  say($('punchline'),ENDINGS[route][1]);
  if(route==='lift'||route==='pole'){
    say($('otherEnding'),route==='pole'?'Tonton babak lif':'Tonton babak ampaian');
    $('otherEnding').hidden=false;
  }
  el.hidden = false;
  el.classList.remove('in');
  void el.offsetWidth;
  el.classList.add('in');
  $('replay').hidden = false;
  sound.sting();
}
$('otherEnding').addEventListener('click',()=>{
  if(stage.hasAttribute('data-finale'))return;
  scene3d?.previewEnding(stage.dataset.route==='lift'?'pole':'lift');
});
function hideStamp() {
  $('otherEnding').hidden=true;
  ribbons.replaceChildren();
  $('stamp').hidden = true;
  $('replay').hidden = true;
}
$('replay').addEventListener('click', () => {
  sound.click();
  hideStamp();
  celebrateEnding = true;
  if (scene3d && stage.dataset.view === '3d') scene3d.replay();
  else {
    const route = stage.dataset.route;
    stage.dataset.route = 'waiting';
    void stage.offsetWidth;
    stage.dataset.route = route;
    showStamp(route);
  }
});

function setRoute(route, instant) {
  if (stage.dataset.route === route) return;
  stage.dataset.route = route;
  celebrateEnding = !instant;
  hideStamp();
  scene3d?.setRoute(route, { instant });
  if (!scene3d || stage.dataset.view !== '3d') setTimeout(() => showStamp(route), instant ? 0 : 900);
}

function show(lift, pole, total) {
  const phase = roundPhase(round, Date.now());
  const n = round ? '#' + round.round_no + ' ' : '';
  if (phase === 'open' || phase === 'closing') {
    if(stage.dataset.route!=='round') ride.end();
    // Suspense: the split stays hidden until the server closes the round.
    $('liftCount').textContent = '?';
    $('poleCount').textContent = '?';
    say($('turnout'),'{0} undi', total);
    scene3d?.setTurnout(total);
    paintEstate($('estateArt'), total);
    setRoute('round', false);
    say($('caseLabel'),'Pusingan {0}',n.trim());
    say($('verdict'),phase === 'open' ? ENDINGS.round[0] : 'Mengira undi…');
    say($('punchline'),ENDINGS.round[1]);
    return;
  }
  $('liftCount').textContent = round ? fmt(lift) : '';
  $('poleCount').textContent = round ? fmt(pole) : '';
  say($('turnout'),round ? '{0} undi' : '', lift + pole);
  scene3d?.setTurnout(-1);
  if (stage.dataset.route === 'round') paintEstate($('estateArt'));
  const route = round ? round.outcome : 'waiting';
  const fresh = revealSeen !== null && revealSeen !== round?.round_no;
  setRoute(route, !fresh);
  if (round) revealSeen = round.round_no;
  say($('caseLabel'),round ? 'Keputusan pusingan {0}' : 'Undian penghantaran',n.trim());
  if(stage.hasAttribute('data-finale') && $('stamp').hidden){
    say($('verdict'),route==='lift'?'Santa naik lif!':'Santa pilih ampaian!');
    say($('punchline'),'Sampai tak parcel ke 8B?');
  }else{
    say($('verdict'),ENDINGS[route][0]);
    say($('punchline'),ENDINGS[route][1]);
  }
}

let lastTotal = 0, voteFailed = false;
const timeLeft = document.querySelector('.timeLeft');
const wire = timeLeft.querySelector('.lightWire');
const lights = Array.from({ length: ROUND_SECONDS }, () => wire.appendChild(document.createElement('i')));
function showSeconds(seconds) {
  const clock = $('roundClock');
  const left = Math.min(seconds, ROUND_SECONDS);
  if (clock.textContent === String(left) && clock.dataset.lang===document.documentElement.lang) return;
  clock.dataset.lang=document.documentElement.lang;
  clock.textContent = left;
  clock.setAttribute('aria-label', tr('{0} saat lagi',left));
  clock.classList.toggle('hurry', left <= 3);
  $('seconds').textContent = tr('{0} saat',left);
  lights.forEach((light, i) => light.classList.toggle('lit', i < left));
}
function tickClock() {
  const phase = roundPhase(round, Date.now());
  $('roundClock').hidden = timeLeft.hidden = phase !== 'open' && phase !== 'closing';
  if (phase === 'open') {
    const left = Math.ceil((new Date(round.ends_at).getTime() - Date.now()) / 1000);
    showSeconds(left);
    const hint = tr(voted ? 'Dah masuk! Jom tengok Santa buat apa.' : 'Pilih satu cara untuk hantar parcel.');
    if (ready && !busy && !voteFailed && $('hint').textContent !== hint) $('hint').textContent = hint;
  } else if (phase === 'closing') {
    showSeconds(0);
    if (ready && $('hint').textContent !== tr('Mengira undi…')) say($('hint'),'Mengira undi…');
    closeRound();
  }
  controls();
}

let closing = 0;
async function closeRound() {
  if (!db || !round || Date.now() - closing < 1000) return;
  closing = Date.now();
  const { data, error } = await db.rpc('santa_my_close_round', { p_room: room, p_round: round.round_no });
  if (!error && data?.outcome) refresh();
}

function connect() {
  if (!url || !key) {
    status('Luar talian', 'down');
    say($('hint'),'Undian belum disediakan.');
    return;
  }
  try {
    db = createClient(url, key);
    voter = localStorage.getItem('santa-my-voter');
    if (!voter || !/^[0-9a-f-]{36}$/.test(voter)) {
      voter = crypto.randomUUID();
      localStorage.setItem('santa-my-voter', voter);
    }
  } catch (error) {
    status('Luar talian', 'down');
    say($('hint'),'Gunakan HTTPS dan benarkan storan pelayar.');
    console.error(error);
    return;
  }

  const count = (r, choice) => db.from('santa_my_votes').select('choice', { count: 'exact', head: true }).eq('room', room).eq('round_no', r).eq('choice', choice);
  refresh = async function () {
    const version = ++refreshVersion;
    try {
      const latest = await db.from('santa_my_rounds').select('*').eq('room', room).order('round_no', { ascending: false }).limit(1).maybeSingle();
      if (latest.error) throw latest.error;
      const r = latest.data;
      let lift = r?.lift_votes ?? 0, pole = r?.pole_votes ?? 0, mine = null;
      if (r) {
        const q = [db.from('santa_my_votes').select('choice').eq('room', room).eq('round_no', r.round_no).eq('voter', voter).maybeSingle()];
        if (!r.outcome) q.push(count(r.round_no, 'lift'), count(r.round_no, 'pole'));
        const [m, l, p] = await Promise.all(q);
        for (const x of [m, l, p]) if (x?.error) throw x.error;
        mine = m.data?.choice ?? null;
        if (!r.outcome) { lift = l.count ?? 0; pole = p.count ?? 0; }
      }
      if (version !== refreshVersion) return;
      if (round?.round_no !== r?.round_no || mine) voteFailed = false;
      round = r;
      voted = mine;
      if (revealSeen === null) revealSeen = r?.outcome ? r.round_no : -1;
      ready = true;
      status(live ? 'Live' : 'Menyelaras', live ? 'live' : 'sync');
      const total = lift + pole;
      if (round && !round.outcome && total > lastTotal && lastTotal >= 0) { sound.blip(); scene3d?.burst('any'); }
      lastTotal = total;
      if (roundPhase(round, Date.now()) !== 'open') say($('hint'),round ? 'Mula lagi apabila semua dah bersedia.' : 'Ajak kawan imbas QR untuk undi bersama.');
      show(lift, pole, total);
      tickClock();
    } catch (error) {
      if (version !== refreshVersion) return;
      status('Terputus', 'down');
      say($('hint'),'Sambungan terputus. Mencuba semula…');
      ready = false;
      controls();
      console.error(error);
    }
  }

  $('startRound').addEventListener('click', async () => {
    if(stage.hasAttribute('data-finale'))return;
    sound.click();
    busy = true;
    controls();
    const previousRound=round?.round_no;
    try {
      if(!await ride.beforeVote())return;
      if(!ready || previousRound!==round?.round_no || (round && !round.outcome))return;
      const { error } = await db.rpc('santa_my_start_round', { p_room: room });
      if (error) throw error;
      lastTotal = 0;
      await refresh();
    } catch (error) {
      say($('hint'),'Pusingan gagal dimulakan. Cuba lagi.');
      console.error(error);
    } finally {
      busy = false;
      controls();
      if(!$('lift').disabled){
        $('lift').scrollIntoView({behavior:'instant',block:'center'});
        $('lift').focus({preventScroll:true});
      }
    }
  });

  for (const b of buttons) b.addEventListener('click', async () => {
    if (busy || voted || !ready || roundPhase(round, Date.now()) !== 'open') return;
    busy = true;
    voteFailed = false;
    b.setAttribute('aria-busy','true');
    pop(b.dataset.choice);
    controls();
    say($('hint'),'Menghantar undi…');
    try {
      const { error } = await db.rpc('santa_my_cast_vote', { p_room: room, p_voter: voter, p_choice: b.dataset.choice, p_round: round.round_no });
      if (error && error.code !== '23505') throw error;
      await refresh();
    } catch (error) {
      voteFailed = true;
      say($('hint'),roundPhase(round, Date.now()) === 'open' ? 'Undi gagal dihantar. Cuba lagi.' : 'Masa mengundi dah tamat.');
      console.error(error);
    } finally {
      b.removeAttribute('aria-busy');
      busy = false;
      controls();
    }
  });

  let pending;
  const soon = () => { clearTimeout(pending); pending = setTimeout(refresh, 100); };
  db.channel('santa-my:' + room)
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'santa_my_votes', filter: 'room=eq.' + room }, soon)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'santa_my_rounds', filter: 'room=eq.' + room }, soon)
    .subscribe((channelState) => {
      live = channelState === 'SUBSCRIBED';
      if (ready) status(live ? 'Live' : 'Menyelaras', live ? 'live' : 'sync');
      if (live) refresh();
    });
  // Polling backs up the socket; faster while a round is running so the reveal never lags.
  setInterval(() => { const ph = roundPhase(round, Date.now()); if (!live || !ready || ph === 'open' || ph === 'closing') refresh(); }, 2500);
  setInterval(tickClock, 250);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
  refresh();
}
onLanguage(()=>{
  controls();
  if(ready) tickClock();
});
connect();
