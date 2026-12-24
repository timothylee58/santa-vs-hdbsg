import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readRoom, leadingRoute, roundPhase } from './story.js';
test('room URLs only accept simple bounded room names', () => {
  assert.equal(readRoom('demo-24'), 'demo-24');
  for (const v of [null,'','party.room','a'.repeat(33),'this=that']) assert.equal(readRoom(v), 'block-1225');
});
test('outcomes are determined by persisted totals', () => {
  assert.equal(leadingRoute(0,0), 'empty');
  assert.equal(leadingRoute(1,1), 'tie');
  assert.equal(leadingRoute(3,1), 'lift');
  assert.equal(leadingRoute(1,3), 'pole');
});
import { liftFloorAt, liftClimbDuration, floorY, LIFT_TARGET, VOID_DECK } from './routes.js';
test('the lift stops at every floor before reaching the wrong one', () => {
  assert.equal(liftFloorAt(0), 0);
  assert.equal(liftFloorAt(0.5), 1);
  assert.equal(liftFloorAt(1.1), 2);
  assert.equal(liftFloorAt(liftClimbDuration() + 5), LIFT_TARGET);
  assert.equal(floorY(1), VOID_DECK);
  assert.ok(floorY(0.5) > 0 && floorY(0.5) < VOID_DECK);
});
import { trackSanta, formatCountdown, HOME_STOP, schedule, formatSingaporeTime } from './tracker.js';
test('Santa tracker follows local midnight and reaches HDB Block 1225 at 00:00 SGT', () => {
  const before = trackSanta(Date.UTC(2026, 11, 10, 12));
  assert.equal(before.phase, 'before');
  assert.equal(before.home.name, HOME_STOP);
  assert.equal(before.home.at, Date.UTC(2026, 11, 24, 16));
  const flying = trackSanta(Date.UTC(2026, 11, 24, 15, 30));
  assert.equal(flying.phase, 'flying');
  assert.equal(flying.stops[flying.index].name, 'Tokyo');
  assert.ok(flying.progress > 0 && flying.progress < 1);
  assert.equal(trackSanta(Date.UTC(2026, 11, 25, 12)).phase, 'done');
  assert.equal(trackSanta(Date.UTC(2026, 11, 26)).phase, 'before');
  assert.equal(formatCountdown(90061000), '1d 01h 01m');
  assert.equal(formatCountdown(65000), '1m 05s');
});
test('round phase follows the server deadline and outcome', () => {
  const ends_at = '2026-12-24T16:00:12Z';
  assert.equal(roundPhase(null, 0), 'none');
  assert.equal(roundPhase({ ends_at, outcome: null }, Date.parse('2026-12-24T16:00:05Z')), 'open');
  assert.equal(roundPhase({ ends_at, outcome: null }, Date.parse('2026-12-24T16:00:13Z')), 'closing');
  assert.equal(roundPhase({ ends_at, outcome: 'tie' }, Date.parse('2026-12-24T16:00:05Z')), 'closed');
});

test('Singapore route is ordered and Changi precedes home', () => {
  const stops = schedule(2026);
  assert.ok(stops.every((s,i) => i===0 || s.at > stops[i-1].at));
  const home = stops.findIndex(s=>s.name===HOME_STOP);
  assert.deepEqual(stops.slice(home-8,home).map(s=>s.name),
    ['Kota Kinabalu','Miri','Kuching','Changi','Tampines','Bedok','East Coast','Marina Bay']);
  assert.equal(trackSanta(stops[home].at).msToHome, 0);
});

test('home arrival is rendered at midnight Singapore time regardless of viewer timezone', () => {
  assert.equal(formatSingaporeTime(Date.UTC(2026,11,24,16)), 'Fri 00:00 SGT');
});

import { trainX } from './mrt.js';
test('the MRT starts beside the block and crosses the scene without jumping', () => {
  assert.ok(trainX(0,0) < -10 && trainX(0,0) > -22);
  assert.ok(trainX(5,0) > 10 && trainX(5,0) < 22);
  for (let train=0; train<4; train++) {
    for(let frame=1; frame<=60*60; frame++) {
      const before = trainX((frame-1)/60,train);
      const after = trainX(frame/60,train);
      if (after < before) assert.ok(before > 80 && after < -80);
      else assert.ok(Math.abs((after-before)*60 - 6.4) < 1e-8);
    }
  }
});

import { christmasElapsed } from './fireworks.js';
import { areaFor, arrivalAt, places, hubs } from './arrival.js';
import { trafficPose, ROAD_Z } from './street.js';

test('Christmas fireworks start at midnight SGT and run for two minutes every year', () => {
  for(const year of [2026,2027,2028]){
    const start = Date.UTC(year,11,24,16);
    assert.equal(christmasElapsed(start-1), null);
    assert.equal(christmasElapsed(start), 0);
    assert.equal(christmasElapsed(start+119999), 119.999);
    assert.equal(christmasElapsed(start+120000), null);
    assert.equal(christmasElapsed(Date.UTC(year,11,25)), null);
  }
});
test('personal ETA follows the nearest stop, with device midnight as fallback', () => {
  const midnight=Date.UTC(2026,11,24,16);
  assert.equal(arrivalAt(2026,null),new Date(2026,11,25).getTime());
  assert.equal(arrivalAt(2026,areaFor({latitude:1.333,longitude:103.849})),midnight);
  const jurong=areaFor({latitude:1.353,longitude:103.945});
  assert.equal(jurong.area,'Tampines');
  assert.equal(arrivalAt(2026,jurong),midnight-4*60000);
  for(const [name,latitude,longitude] of places) {
    const stop=areaFor({latitude,longitude});
    assert.ok(stop.distance<=600,name);
    assert.ok(Math.abs(arrivalAt(2026,stop)-midnight)<=12*60000,name);
    assert.equal('latitude' in stop || 'longitude' in stop,false);
  }
});
test('vehicles stay on the left, move continuously and maintain headway',()=>{
  for(const lane of [-1,1]){
    for(let t=0;t<45;t+=.25){
      const traffic=Array.from({length:6},(_,i)=>trafficPose(t,lane,i));
      traffic.forEach(({x,z},i)=>{
        assert.equal(Math.sign(ROAD_Z-z),lane);
        if(Math.abs(x)<42) assert.equal(Math.sign(trafficPose(t+.1,lane,i).x-x),lane);
        assert.ok(Math.abs(traffic[(i+1)%6].x-x)>15.9);
      });
    }
  }
});

import { along, approachCamera, crossedMidnight, previewTime, PREVIEW_MS, flightAt, distanceKm, SG, routePoints, sgIndex } from './flight.js';
test('the globe visits each scheduled city and stays at the pole outside the flight',()=>{
  const stops=schedule(2026);
  assert.equal(stops.length,routePoints.length);
  for (const [i,stop] of stops.entries()) {
    assert.ok(distanceKm(flightAt(trackSanta(stop.at)).point,routePoints[i])<1e-6,stop.name);
  }
  assert.equal(flightAt(trackSanta(stops[0].at-1000)).point[1],90);
  assert.equal(flightAt(trackSanta(stops.at(-1).at+1000)).point[1],90);
});
test('Changi to SG goes via Bedok and East Coast before reaching zero at midnight',()=>{
  const atSG=Date.UTC(2026,11,24,16);
  const start=distanceKm(flightAt(trackSanta(atSG-300000)).point,SG);
  assert.ok(start>15 && start<17);
  const mid=flightAt(trackSanta(atSG-150000));
  const melaka=[103.93,1.324], seremban=[103.91,1.302];
  assert.ok(distanceKm(mid.point,along(melaka,seremban,.5))<1e-5);
  assert.ok(distanceKm(flightAt(trackSanta(atSG)).point,SG)<1e-5);
  const jurong=distanceKm(SG,[103.742,1.333]);
  assert.ok(jurong>11 && jurong<13);
});
test('spherical interpolation crosses the date line instead of passing through Greenwich',()=>{
  const mid=along([179,0],[-179,0],.5);
  assert.ok(Math.abs(mid[0])>179.99);
  assert.equal(mid[1],0);
  for(let i=1;i<routePoints.length;i++){
    const a=routePoints[i-1], b=routePoints[i];
    assert.ok(Math.abs(distanceKm(a,along(a,b,.33))-distanceKm(a,b)*.33)<1e-5);
  }
});

import { flyoverProgress } from './fireworks.js';
import { translate } from './language.js';
import { ENDINGS, STAMPS } from './story.js';

test('SG arrival and roof flight share the same midnight, including resumed tabs',()=>{
  for(const year of [2026,2027]){
    const home=schedule(year)[sgIndex].at;
    const at=ms=>flyoverProgress(christmasElapsed(home+ms),false);
    assert.equal(at(-1),null);
    assert.equal(at(0),0);
    assert.equal(at(6000),.5);
    assert.equal(at(114000),.5);
    assert.equal(at(120000),null);
    assert.equal(flyoverProgress(0,true),.5);
    assert.equal(flyoverProgress(null,true),null);
  }
});
test('every vote outcome and stamp is translated and retains its original Malay copy',()=>{
  for(const phrase of [...Object.values(ENDINGS).flat(),...Object.values(STAMPS)]){
    assert.equal(translate('ms',phrase),phrase);
    assert.notEqual(translate('en',phrase),phrase);
    assert.match(translate('zh-Hans',phrase),/\p{Script=Han}/u);
  }
  assert.equal(translate('zh-Hans','Tiba di {0} pada {1}','新加坡','00:00'),'预计于00:00抵达新加坡');
  for(const [name] of places) assert.match(translate('zh-Hans',name),/\p{Script=Han}/u);
});

test('city ETAs match the simulated flight over Borneo and the peninsula',()=>{
  const home=Date.UTC(2026,11,24,16);
  for(const [city,minutes] of Object.entries({'Kota Kinabalu':10,Miri:9,Kuching:7,'Tampines':4,'Bedok':3,'East Coast':2,'Marina Bay':1})){
    const [,latitude,longitude]=hubs.find(([name])=>name===city);
    const at=home-minutes*60000;
    assert.equal(arrivalAt(2026,areaFor({latitude,longitude})),at);
    assert.ok(distanceKm(flightAt(trackSanta(at)).point,[longitude,latitude])<.001,city);
  }
});
test('the approach zooms steadily, keeps the sleigh in frame and eases back to orbit',()=>{
  const midnight=Date.UTC(2026,11,24,16);
  const at=seconds=>flightAt(trackSanta(midnight+seconds*1000));
  assert.equal(approachCamera(at(-901)),null);
  let zoom=1;
  for(let t=-900;t<=0;t++){
    const flight=at(t),camera=approachCamera(flight);
    assert.ok(camera.zoom>=zoom);
    assert.ok(Math.sin(distanceKm(camera.center,flight.point)/6371)*camera.zoom<.6);
    zoom=camera.zoom;
  }
  assert.ok(zoom>80);
  assert.ok(approachCamera(at(45)).zoom<zoom);
  assert.equal(approachCamera(at(96)),null);
});
test('the midnight cut fires once, skips late loads, and preview ends at SG',()=>{
  const home=Date.UTC(2027,11,24,16);
  assert.ok(crossedMidnight(home-1,home,home));
  assert.equal(crossedMidnight(home,home+1,home),false);
  assert.equal(crossedMidnight(null,home,home),false);
  assert.equal(crossedMidnight(home-1,home+5000,home),false);
  assert.equal(previewTime(home,0),home-900000);
  assert.equal(previewTime(home,PREVIEW_MS),home);
  assert.equal(previewTime(home,PREVIEW_MS+2000),home);
});

import { CHASE_SECONDS, chaseTime } from './flight.js';
import { chasePose, landmark, ROOF_Y, SLEIGH_SCALE } from './chase.js';
import { VIEW_ANGLE } from './city.js';
import { Vector3 } from 'three';

test('the chase joins in progress and touches down at Christmas midnight SGT',()=>{
  for(const year of [2026,2027]){
    const home=trackSanta(Date.UTC(year,11,24,15)).home.at;
    const at=offset=>chaseTime(home+offset,home);
    assert.equal(at(-24001),null);
    assert.equal(at(-24000),0);
    assert.equal(at(-7500),16.5);
    assert.equal(at(0),CHASE_SECONDS);
    assert.equal(at(11999),35.999);
    assert.equal(at(12000),null);
    const {point,rest,orientation}=chasePose(at(0));
    assert.equal(rest,1);
    assert.ok(Math.abs(point.y-.852*SLEIGH_SCALE-ROOF_Y)<1e-6);
    assert.ok(Math.abs(orientation.z)<1e-6 && Math.abs(orientation.x)<1e-6);
    assert.ok(point.equals(chasePose(at(3000)).point));
    assert.ok(point.equals(chasePose(at(11999)).point));
  }
});
test('camera trails Santa past all three landmarks in order and clears each tower',()=>{
  const towers=[[-23.55,-36,2.12],[-17.75,-36,2.12],[20,-36,2.93],[29,-44,3.25]];
  const nearest=towers.map(()=>Infinity);
  const up=new Vector3(0,1,0),offset=new Vector3(1.2,0,0);
  const local=v=>v.clone().sub(offset).applyAxisAngle(up,-VIEW_ANGLE);
  const names=new Set();
  for(let frame=0;frame<24*30;frame++){
    const t=frame/30;
    names.add(landmark(t));
    const {point,eye,orientation}=chasePose(t);
    const nose=new Vector3(1,0,0).applyEuler(orientation);
    if(t<19) assert.ok(point.clone().sub(eye).dot(nose)>6);
    const camera=local(eye),center=local(point);
    nose.applyAxisAngle(up,-VIEW_ANGLE);
    towers.forEach(([x,z,r],i)=>{
      assert.ok(Math.hypot(camera.x-x,camera.z-z)>r);
      for(const shift of [-4,-2,0,2,4]){
        const p=center.clone().addScaledVector(nose,shift*SLEIGH_SCALE);
        const gap=Math.hypot(p.x-x,p.z-z)-r;
        assert.ok(gap>2);
        nearest[i]=Math.min(nearest[i],gap);
      }
    });
  }
  assert.deepEqual([...names],['Marina Bay Sands','Singapore Flyer','Supertree Grove','HDB Block 1225']);
  assert.ok(nearest.every(n=>n<6));
});
test('both runners clear the lift before settling within the roof',()=>{
  for(let frame=600;frame<=720;frame++){
    const {point,orientation,rest}=chasePose(frame/30);
    for(const z of [-.46,.46]){
      for(let x=-3.82;x<=-1;x+=.1){
        const foot=new Vector3(x,-.852-.052*(1-rest),z).multiplyScalar(SLEIGH_SCALE).applyEuler(orientation).add(point);
        if(foot.x>=6.66 && foot.x<=8.14 && Math.abs(foot.z)<=1.45) assert.ok(foot.y>14.86);
        if(frame===720) assert.ok(Math.abs(foot.z)<2.2 && foot.x<6 && foot.x>-2.3);
      }
    }
  }
});

import { rooftop } from './rooftop.js';
import { roofCaption } from './flight.js';
import { cameraCaptions } from './cctv.js';

test('Santa steps down, picks up the sack, carries it to the lift and calls it',()=>{
  assert.equal(rooftop(0).stand,0);
  assert.equal(rooftop(3.5).step,1);
  assert.ok(rooftop(4.5).bag.equals(rooftop(0).bag));
  assert.equal(rooftop(4.5).reach,1);
  assert.equal(rooftop(6.2).hoist,1);
  assert.equal(rooftop(6.2).walk,0);
  for(let frame=188;frame<360;frame++){
    const {hips,bag}=rooftop(frame/30);
    assert.ok(Math.abs(bag.x-hips.x-.91)<1e-6);
    assert.ok(Math.abs(bag.y-hips.y-.51)<1e-6);
    assert.ok(1.45-hips.x*SLEIGH_SCALE<6.3);
    assert.ok(Math.abs(-.47-hips.z*SLEIGH_SCALE)<1.2);
  }
  assert.equal(rooftop(10.2).button,1);
  assert.equal(rooftop(11).button,0);
  assert.equal(rooftop(11).walk,1);
});
test('the rooftop story has five distinct captions in each language',()=>{
  for(const locale of ['ms','en','zh-Hans']){
    const captions=[0,2,4,7,10].map(s=>translate(locale,roofCaption(s)));
    assert.equal(new Set(captions).size,5);
    if(locale==='zh-Hans')for(const text of captions)assert.match(text,/\p{Script=Han}/u);
  }
});
test('camera feeds track departure, SG touchdown and the return home',()=>{
  const home=Date.UTC(2026,11,24,16);
  const captions=offset=>cameraCaptions(trackSanta(home+offset));
  assert.equal(captions(-10*3600000).dock,'Sedang memuatkan hadiah');
  assert.equal(captions(-1).dock,'Santa dah berlepas');
  assert.equal(captions(-1).home,'Menunggu parcel…');
  assert.equal(captions(0).home,'Santa dah tiba di SG!');
  assert.equal(captions(20*3600000).workshop,'Semua dah tidur.');
});

import { dialogue, duration, levelHeight, liftBeat, poleBeat, scripts } from './finale.js';
test('lift doors close before travel and reopen for the level-eight handoff',()=>{
  assert.equal(liftBeat(0).floor,11);
  assert.equal(liftBeat(6.8).floor,9);
  assert.equal(liftBeat(6.8).doors,1);
  for(let i=0;i<=duration*60;i++){
    const {floor,y,doors,enter,exit,grab,leave}=liftBeat(i/60);
    assert.ok(y>=0 && y<=3*levelHeight);
    if(floor<11) assert.equal(enter,1);
    if(floor!==Math.round(floor))assert.ok(doors<.05);
    if(exit>0)assert.equal(floor,8);
    if(grab>0)assert.equal(exit,1);
    if(leave>0)assert.equal(grab,1);
  }
  assert.equal(liftBeat(duration).leave,1);
});
test('Santa overshoots to seven and climbs back to eight before the basket catch',()=>{
  assert.equal(poleBeat(0).y,3*levelHeight);
  assert.equal(poleBeat(4).y,-levelHeight);
  let previous=-levelHeight;
  for(let i=4*60;i<duration*60;i++){
    const {y,progress,grip,toss,snag}=poleBeat(i/60);
    assert.ok(y>=previous-1e-8);
    previous=y;
    if(progress>0 && progress<1)assert.equal(grip,1);
    if(toss>0)assert.equal(progress,1);
    if(snag>0)assert.equal(toss,1);
  }
  assert.ok(Math.abs(previous)<1e-6);
  assert.equal(poleBeat(duration).snag,1);
});
test('both resident scripts have timed Malay, English and Mandarin punchlines',()=>{
  for(const route of ['lift','pole']){
    const beats=scripts[route];
    assert.equal(beats[0][0],0);
    for(const [i,[at,speaker,ms,en,zh]] of beats.entries()){
      const end=beats[i+1]?.[0]??duration;
      assert.ok(end-at>=2.4);
      for(const [lang,line] of [['ms',ms],['en',en],['zh-Hans',zh]]){
        assert.deepEqual(dialogue(route,at,lang),[translate(lang,speaker),line]);
        assert.equal(dialogue(route,end-.001,lang)[1],line);
      }
      assert.match(zh,/\p{Script=Han}/u);
      assert.notEqual(ms,en);
    }
  }
});

import { createDub, mouthAt } from './dub.js';
import { readFileSync, statSync } from 'node:fs';

test('all 36 performances animate only the captioned character and close between lines',()=>{
  for(const [route,beats] of Object.entries(scripts)){
    for(const lang of ['ms','en','zh-Hans']){
      for(const [i,[start,who]] of beats.entries()){
        const end=beats[i+1]?.[0]??duration;
        let peak=0;
        for(let frame=Math.round(start*40);frame<Math.round(end*40);frame++){
          const lips=mouthAt(route,frame/40,lang);
          for(const [role,value] of Object.entries(lips)){
            assert.ok(value>=0 && value<=1);
            if(role!==who) assert.equal(value,0);
          }
          peak=Math.max(peak,lips[who]);
        }
        assert.ok(peak>.5,route+' '+lang+' '+who+' at '+start);
        assert.ok(mouthAt(route,start,lang)[who]<.05);
      }
      assert.deepEqual(mouthAt(route,duration,lang),{Santa:0,Uncle:0,Auntie:0});
    }
    for(const stem of ['ms','en','zh','fx']){
      assert.ok(statSync(new URL('../public/voice/'+route+'-'+stem+'.mp3',import.meta.url)).size>10000);
    }
  }
});

test('late loads cannot start a skipped film, and changing language keeps effects in sync',async t=>{
  t.mock.method(globalThis,'fetch',async path=>({ok:true,arrayBuffer:async()=>path}));
  const active=new Map();
  const ctx={
    state:'running',currentTime:10,
    decodeAudioData:async path=>({path,duration}),
    createBufferSource:()=>({
      connect(){},disconnect(){},
      start(now,offset){active.set(this.buffer.path,[now,offset]);},
      stop(){active.delete(this.buffer.path);}
    })
  };
  const dub=createDub(ctx,{});
  dub.frame('pole','ms',0);
  dub.stop();
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(active.size,0);
  dub.warm('zh-Hans');
  await new Promise(resolve=>setImmediate(resolve));
  dub.frame('pole','ms',2);
  assert.deepEqual(active.get('/voice/pole-ms.mp3?edition=sg&v=2'),[10,2]);
  ctx.currentTime++;
  dub.frame('pole','zh-Hans',3);
  assert.equal(active.size,2);
  ctx.outputLatency=.12;
  ctx.baseLatency=.01;
  assert.ok(Math.abs(dub.audibleTime('pole','zh-Hans',3)-2.87)<1e-6);
  assert.equal(dub.audibleTime('pole','ms',3),3);
  ctx.getOutputTimestamp=()=>({contextTime:10.9,performanceTime:performance.now()-20});
  assert.ok(Math.abs(dub.audibleTime('pole','zh-Hans',3)-2.92)<.02);
  assert.deepEqual(active.get('/voice/pole-fx.mp3?edition=sg&v=2'),[10,2]);
  assert.deepEqual(active.get('/voice/pole-zh.mp3?edition=sg&v=2'),[11,3]);
  dub.stop();
  assert.equal(active.size,0);
});

test('CAM 04 uses the Singapore skyline in the shared rooftop artwork',async()=>{
  const {feeds}=await import('./poleArt.js');
  const [id,,draw]=feeds[3];
  assert.equal(id,'home');
  const svg=draw();
  for(const label of ['marina-bay-sands','singapore-flyer','BLK 1225']) assert.ok(svg.includes(label));
});

test('local picker, camera feeds and dialogue stay in the SG edition',async()=>{
  const {feeds}=await import('./poleArt.js');
  assert.deepEqual(feeds.map(([id])=>id),['workshop','dock','sky','home']);
  const art=feeds.map(([, ,draw])=>draw());
  for(const marker of ['marina-bay-sands', 'singapore-flyer', 'BLK 1225']) assert.deepEqual(art.map(svg=>svg.includes(marker)),[false,false,false,true]);
  assert.doesNotMatch(art.join('')+JSON.stringify(scripts),/SERI KL|petronas-towers|kl-tower|mamak|roti|煎饼/i);
  for(const [name,lat,lon] of places) assert.ok(lat>1.2 && lat<1.5 && lon>103.6 && lon<104.1,name);
});

test('SG voice takes match their route and language',async()=>{
  const {createHash}=await import('node:crypto');
  // Update these fingerprints only when replacing the corresponding recordings.
  const takes={
    "lift-en": "b0695df80a8b9c4d574e22cce5c41ee08df4594cb736d0f43e184a965dda3b04",
    "lift-ms": "ffaaad868877fd8d870ee5d024cacf06d581e6b71ef687cbf300e39202f59e6e",
    "lift-zh": "50150c991929609f5a21830c18633c2db37f0fe08dc02fd20101b150d9ea9cf7",
    "pole-en": "14d6939925662f22ab0092c666e0782b1178bb813bba4fbe5695196d9da1dc84",
    "pole-ms": "af3ceeee310960eedd9c3fdb90316a584dc905928cf59585c43bb182f2067d28",
    "pole-zh": "5df3ac995e60216192440016286a555544352cbc2576f493c6de27566c36a0c1"
};
  for(const [key,expected] of Object.entries(takes)){
    const bytes=readFileSync(new URL('../public/voice/'+key+'.mp3',import.meta.url));
    assert.equal(createHash('sha256').update(bytes).digest('hex'),expected,key);
  }
});
