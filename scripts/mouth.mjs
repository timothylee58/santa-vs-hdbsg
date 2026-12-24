// Run node scripts/mouth.mjs with ffmpeg installed after replacing a voice track.
// A..Z encode closed..fully open, sampled at 40 Hz from speech alone.
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { scripts, duration } from '../src/finale.js';

const tracks = {};
for (const route of Object.keys(scripts)) {
  for (const lang of ['ms','en','zh']) {
    const key = route + '-' + lang;
    const pcm = execFileSync('ffmpeg', ['-v','error','-i','public/voice/'+key+'.mp3',
      '-ac','1','-ar','16000','-f','s16le','-']);
    if (pcm.length !== duration * 32000) throw Error('Unexpected duration for ' + key);
    const rms = [];
    for (let offset = 0; offset < pcm.length; offset += 800) {
      let power = 0;
      for (let j = 0; j < 800; j += 2) power += (pcm.readInt16LE(offset+j)/32768)**2;
      rms.push(Math.sqrt(power/400));
    }
    const ref = [...rms].sort((a,b)=>a-b)[Math.floor(.94*rms.length)];
    let jaw = 0;
    tracks[key] = rms.map(level => {
      const open = Math.sqrt(Math.min(1,Math.max(0,(level-.008)/ref)));
      jaw = Math.max(open, jaw*.46);
      return String.fromCharCode(65 + Math.round(25*jaw));
    }).join('');
  }
}
writeFileSync('src/mouth.json', JSON.stringify(tracks,null,2)+'\n');
