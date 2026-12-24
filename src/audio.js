import { holidayMixer } from './holiday.js';
import { createDub } from './dub.js';

// Unlock the shared mixer and load finale audio only after the visitor opts in.
let dub, holiday;
let music = true;
const FADE = 0.005;
let ctx = null;
let master, sfx, ambient;
let enabled = false;
let bedNodes = null;

function ensure() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.8;
  master.connect(ctx.destination);
  dub = createDub(ctx,master);
  holiday = holidayMixer(ctx,master);
  sfx = ctx.createGain();
  sfx.gain.value = 0.5;
  sfx.connect(master);
  ambient = ctx.createGain();
  ambient.gain.value = 0;
  ambient.connect(master);
  return ctx;
}

// One enveloped oscillator; the 5 ms fade on both ends stops clicks at the edges.
function tone({ type = 'sine', from, to = from, start = 0, dur, gain = 0.3, out = sfx }) {
  const t = ctx.currentTime + start;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from, t);
  if (to !== from) osc.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(gain, t + FADE);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(out);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

function noiseBuffer(seconds, brown) {
  const len = Math.floor(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1;
    if (brown) {
      last = Math.max(-1, Math.min(1, (last + 0.02 * white) / 1.02));
      data[i] = last * 3.5;
    } else data[i] = white;
  }
  // Fade the loop seam so the bed doesn't tick once per cycle.
  const edge = Math.floor(ctx.sampleRate * FADE);
  for (let i = 0; i < edge; i++) { data[i] *= i / edge; data[len - 1 - i] *= i / edge; }
  return buf;
}

function startBed() {
  if (bedNodes) return;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(6, true);
  src.loop = true;
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 420;
  src.connect(lp).connect(ambient);
  src.start();
  bedNodes = { src };
  ambient.gain.setTargetAtTime(0.12, ctx.currentTime, 0.8);
}

function stopBed() {
  if (!bedNodes) return;
  ambient.gain.setTargetAtTime(0, ctx.currentTime, 0.2);
  const { src } = bedNodes;
  bedNodes = null;
  setTimeout(() => src.stop(), 800);
}

const vary = (f) => f * (1 + (Math.random() - 0.5) * 0.16);
const play = (fn) => { if (enabled && ctx) fn(); };

export const sound = {
  get enabled() { return enabled; },
  setEnabled(on) {
    if (on && !ensure()) return false;
    enabled = on;
    if (!ctx) return enabled;
    if (on) { ctx.resume(); startBed(); } else { dub.stop(); stopBed(); }
    holiday.set(on,music);
    return enabled;
  },
  setMusic(on) { music = on; holiday?.set(enabled,music); },
  warmFilm: lang => play(() => dub.warm(lang)),
  film: (route,lang,t) => play(() => { holiday.duck(true); dub.frame(route,lang,t); }),
  filmTime: (route,lang,t) => enabled && dub ? dub.audibleTime(route,lang,t) : t,
  stopFilm() { holiday?.duck(false); dub?.stop(); },
  blip: () => play(() => tone({ from: vary(880), to: vary(1320), dur: 0.09, gain: 0.25 })),
  sting: () => play(() => [523.25, 659.25, 783.99].forEach((f, i) => tone({ type: 'triangle', from: f, start: i * 0.11, dur: 0.22, gain: 0.22 }))),
  ding: (floor) => play(() => tone({ from: 988 + floor * 18, dur: 0.18, gain: 0.12 })),
  click: () => play(() => {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer(0.02, false);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 2400;
    const g = ctx.createGain();
    g.gain.value = 0.18;
    src.connect(bp).connect(g).connect(sfx);
    src.start();
  }),
  bells: () => play(() => holiday.ring())
};
