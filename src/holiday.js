// The score and bell Foley are static recordings. Loading never unlocks audio.
export function holidayMixer(ctx, output) {
  const gain = ctx.createGain();
  gain.gain.value = .54;
  gain.connect(output);
  const assets = new Map();
  let enabled = false, music = true, speaking = false;
  let loop, bells, offset = 0, started = 0, generation = 0;
  function load(name) {
    if (!assets.has(name)) {
      assets.set(name, fetch('/holiday/'+name+'.mp3')
        .then(r => { if (!r.ok) throw Error(r.status); return r.arrayBuffer(); })
        .then(bytes => ctx.decodeAudioData(bytes))
        .catch(() => { assets.delete(name); return null; }));
    }
    return assets.get(name);
  }
  function update() {
    const current = ++generation;
    if (!enabled || document.hidden) {
      bells?.stop();
      bells = null;
    }
    if (!enabled || !music || document.hidden) {
      if (loop) {
        offset = (ctx.currentTime-started) % loop.buffer.duration;
        loop.stop();
        loop = null;
      }
      return;
    }
    if (!loop) load('carol').then(buffer => {
      if (!buffer || generation !== current || loop) return;
      loop = ctx.createBufferSource();
      loop.buffer = buffer;
      loop.loop = true;
      loop.connect(gain);
      started = ctx.currentTime-offset;
      loop.start(0,offset);
    });
  }
  let cue = 0;
  function ring() {
    if (!enabled || document.hidden) return;
    const id = ++cue;
    load('bells').then(buffer => {
      if (!buffer || cue !== id || !enabled || document.hidden) return;
      bells?.stop();
      bells = ctx.createBufferSource();
      bells.buffer = buffer;
      bells.connect(gain);
      bells.start();
    });
  }
  document.addEventListener('visibilitychange',update);
  return {
    set(on,score) {
      const opening = on && !enabled;
      enabled = on;
      music = score;
      update();
      if (opening) ring();
    },
    ring,
    duck(active) {
      if (active === speaking) return;
      speaking = active;
      gain.gain.setTargetAtTime(active ? .105 : .54,ctx.currentTime,active ? .055 : .35);
    }
  };
}
