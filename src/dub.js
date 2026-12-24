import envelopes from './mouth.json' with { type: 'json' };
import { scripts, duration } from './finale.js';

const voiceKey = (route, lang) => route + '-' + (lang === 'zh-Hans' ? 'zh' : lang);

// Captions, animation and both audio stems follow the same cinematic clock.
// Precomputed envelopes also work muted, without loading any audio.
export function mouthAt(route, seconds, lang) {
  const lips = { Santa: 0, Auntie: 0, Uncle: 0 };
  if (seconds < 0 || seconds >= duration) return lips;
  const data = envelopes[voiceKey(route,lang)];
  const frame = seconds * data.length / duration;
  const i = Math.floor(frame);
  const a = data.charCodeAt(i), b = data.charCodeAt(i+1) || 65;
  const [,speaker] = scripts[route].findLast(([time]) => time <= seconds);
  lips[speaker] = (a - 65 + (b-a)*(frame-i))/25;
  return lips;
}

export function createDub(ctx, output) {
  const cache = new Map();
  const playing = new Map();
  function load(key) {
    if (!cache.has(key)) {
      const track = {};
      cache.set(key,track);
      fetch('/voice/' + key + '.mp3?edition=sg&v=2')
        .then(response => {
          if (!response.ok) throw Error(response.status);
          return response.arrayBuffer();
        })
        .then(bytes => ctx.decodeAudioData(bytes))
        .then(buffer => { track.buffer = buffer; })
        .catch(() => { track.failed = true; }); // Captions still carry the scene.
    }
    return cache.get(key).buffer;
  }
  const keys = (route,lang) => [voiceKey(route,lang), route+'-fx'];
  function stop(key) {
    const {source} = playing.get(key);
    source.stop();
    source.disconnect();
    playing.delete(key);
  }
  return {
    warm(lang) {
      for (const route of Object.keys(scripts)) {
        for (const key of keys(route,lang)) {
          if (cache.get(key)?.failed) cache.delete(key);
          load(key);
        }
      }
    },
    frame(route,lang,seconds) {
      const wanted = keys(route,lang);
      const now = ctx.currentTime;
      for (const [key, {origin}] of playing) {
        if (!wanted.includes(key) || Math.abs(now-origin-seconds) > .18) stop(key);
      }
      if (ctx.state !== 'running') return;
      // Only a visible, unmuted frame may start a source. A late download
      // joins at the current offset and can never restart a skipped scene.
      for (const key of wanted) {
        if (playing.has(key)) continue;
        const buffer = load(key);
        if (!buffer || seconds >= buffer.duration) continue;
        const source = ctx.createBufferSource();
        source.buffer = buffer;
        source.connect(output);
        source.start(now,seconds);
        playing.set(key,{source,origin:now-seconds});
      }
    },
    // Use the sample reaching the speakers, not the one entering the output queue.
    audibleTime(route,lang,seconds) {
      const track = playing.get(voiceKey(route,lang));
      if (!track || ctx.state !== 'running') return seconds;
      const now = ctx.currentTime;
      const stamp = ctx.getOutputTimestamp?.();
      const age = stamp ? (performance.now()-stamp.performanceTime)/1000 : Infinity;
      const delay = stamp?.contextTime > 0 && age >= 0 && age < .25
        ? now - stamp.contextTime - age
        : (ctx.baseLatency || 0) + (ctx.outputLatency || 0);
      const heard = now - track.origin - Math.max(0,Math.min(.4,delay));
      return Number.isFinite(heard) ? Math.max(0,heard) : seconds;
    },
    stop() { for (const key of playing.keys()) stop(key); }
  };
}
