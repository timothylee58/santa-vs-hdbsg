import test from 'node:test';
import assert from 'node:assert/strict';
import {catalog,start,move,view,replay,loadProfile,finish} from './engine.js';

// Same arithmetic as the public scoreboard, with a fresh seed for every round.
const correct=s=>String(Math.floor(s.seed/3**s.history.length)%3);
const miss=s=>String((Number(correct(s))+1)%3);
function play(s,errors=0) {
  while(!s.done) s=move(s,errors-->0?miss(s):correct(s));
  return s;
}

test('five playable routes, six local districts and three languages in each edition',()=>{
  for(const region of ['sg','my']) {
    for(const lang of ['en','ms','zh-Hans']){
      const {routes,districts}=catalog(region,lang);
      assert.deepEqual(routes.map(r=>r.id),['lift','pole','cats','rain','train']);
      assert.deepEqual(districts.map(d=>d.xp),[0,60,150,260,390,550]);
      assert.equal(new Set(districts.map(d=>d.id)).size,6);
      for(const {id} of routes) {
        for(const district of districts) {
          let s=start(region,id,district.id,2147483647);
          for(let i=1;i<=6;i++){
            const v=view(s,lang);
            assert.equal(v.step,i);
            assert.equal(v.incident,i===2||i===5);
            assert.equal(new Set(v.choices.map(c=>c.label)).size,3);
            assert.deepEqual(v.choices.map(c=>c.id),['0','1','2']);
            assert.ok(v.headline&&v.prompt&&v.meter);
            if(lang==='zh-Hans') assert.match(v.prompt,/\p{Script=Han}/u);
            s=move(s,correct(s));
          }
          assert.equal(s.score,100);
          assert.equal(view(s,lang).xp,80);
          assert.equal(view(s,lang).meter,district.name);
          assert.deepEqual(view(s,lang).choices,[]);
        }
      }
    }
  }
});

test('ten deterministic incidents, no repeat in a run and regional supper orders',()=>{
  const ids=new Set();
  for(let seed=0;seed<200;seed++){
    let s=start('my','pole',undefined,seed);
    s=move(s,correct(s));
    const first=view(s);
    ids.add(first.incidentId);
    assert.equal(first.incidentId,view(s,'ms').incidentId);
    if(first.incidentId===0){
      assert.match(first.prompt,/teh tarik/);
      assert.match(view({...s,region:'sg',district:'toa-payoh'}).prompt,/kopi O/);
    }
    for(let i=0;i<3;i++) s=move(s,correct(s));
    assert.notEqual(view(s).incidentId,first.incidentId);
  }
  assert.equal(ids.size,10);
});

test('the route rules agree with the displayed button labels',()=>{
  for(let seed=0;seed<100;seed++){
    for(const {id} of catalog('sg').routes){
      let s=start('sg',id,undefined,seed);
      while(!s.done) {
        const v=view(s);
        const answer=v.choices[Number(correct(s))].label;
        if(!v.incident){
          if(id==='train'){
            const now=Number(v.meter.split(':')[1]);
            const walk=Number(v.prompt.match(/\d+/)[0]);
            assert.equal(answer,'23:'+(now+walk));
          }
          if(id==='lift'){
            const offset=v.prompt.includes('LOWER')?-1:v.prompt.includes('HIGHER')?1:0;
            assert.equal(Number(answer)+offset,Number(v.meter.split('→ ')[1]));
          }
          if(id==='pole')assert.equal(v.prompt.includes(answer),false);
          if(id==='rain')assert.equal(answer,v.prompt.includes('left')?'Left':v.prompt.includes('right')?'Right':'Up');
          if(id==='cats')assert.equal(answer,v.prompt.includes('water')?'Water':v.prompt.includes('round')?'Ball':v.prompt.includes('bed')?'Cushion':'Kibble');
        }
        s=move(s,correct(s));
      }
    }
  }
});

test('all possible outcomes replay identically, including elimination on the final move',()=>{
  for(let bits=0;bits<64;bits++){
    let s=start('sg','train',undefined,19038221);
    let errors=0,hits=0;
    while(!s.done){
      const lost=bits&(1<<s.history.length);
      if(lost) errors++; else hits++;
      s=move(s,lost?miss(s):correct(s));
    }
    assert.deepEqual(replay(s.seed,s.route,s.history),{
      lives:3-errors,won:errors<3,done:true,score:hits*15+(errors<3?10:0)
    });
    assert.equal(move(s,'0'),s);
    assert.equal(view(s).won,errors<3);
  }
});

test('invalid round inputs cannot turn into scores',()=>{
  assert.throws(()=>start('my','lift','tampines'));
  assert.throws(()=>start('sg','rocket'));
  for(const seed of [-1,2147483648,1.5,NaN]) assert.throws(()=>replay(seed,'lift',[]));
  for(const moves of [['1','2','1','0'],['3'],[0],Array(7).fill('0')])
    assert.throws(()=>replay(0,'lift',moves));
});

test('XP and best scores persist by region and double finish is harmless',()=>{
  const data=new Map();
  const storage=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  try {
    Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
      getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)
    }});
    const s=start('sg','cats');
    assert.equal(finish(s).plays,0);
    const won=play(s);
    assert.equal(finish(won).xp,80);
    assert.equal(finish(won).plays,1);
    assert.equal(finish(play(start('sg','cats'),2)).best.cats,100);
    const p=loadProfile('sg');
    assert.deepEqual(p.badges,['cats']);
    assert.equal(p.level,2);
    assert.equal(p.xp,130);
    assert.equal(loadProfile('my').xp,0);
    for(const {id} of catalog('my').routes) finish(play(start('my',id)));
    for(let i=0;i<2;i++) finish(play(start('my','lift')));
    assert.equal(loadProfile('my').badges.length,5);
    assert.ok(loadProfile('my').xp>=catalog('my').districts.at(-1).xp);
    assert.equal(loadProfile('sg').xp,130);
  } finally {
    if(storage) Object.defineProperty(globalThis,'localStorage',storage);
    else delete globalThis.localStorage;
  }
});
