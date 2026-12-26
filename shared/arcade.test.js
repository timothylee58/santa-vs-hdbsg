import test from 'node:test';
import assert from 'node:assert/strict';
import {stage,act,advance,frame,lane} from './arcade.js';
import {start,move} from './engine.js';
test('every route can reach 100 through the same cup history, including both detours',()=>{
 for(const route of ['lift','pole','cats','rain','train']){
  let run=start('my',route,null,844);
  while(!run.done){
   const s=stage(run);
   let id=null;
   for(let n=0;n<700&&id===null;n++){
    const dx=frame(s).target-s.x;
    id=advance(s,1/60,Math.max(-1,Math.min(1,dx*2)),true);
    if(id===null&&frame(s).ready)id=act(s);
   }
   run=move(run,id);
  }
  assert.equal(run.score,100,route);
 }
});
test('real time movement, door timing, protection and timeout',()=>{
 const s=stage(start('sg','lift',null,1));
 s.age=3;assert.notEqual(act(s),'1');
 for(let i=0;i<80;i++)advance(s,.04,-1,false);
 assert.equal(s.x,-4.55);
 s.age=11.99;assert.notEqual(advance(s,.05,0,false),'1');
 const rain=stage(start('my','rain',null,0));
 assert.equal(act(rain),null);
 advance(rain,.05,0,false);assert.equal(rain.held,0);
 for(let i=0;i<3;i++){s.incident=true;s.x=lane(i);assert.equal(act(s),String(i));}
});
