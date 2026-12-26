import test from 'node:test';
import assert from 'node:assert/strict';
import {classicLocation} from './mode.js';
import {begin,submit,standings} from './competition.js';

test('classic links keep working while the root opens V2',()=>{
  for(const path of ['?room=group','?mode=classic','#jejak-santa','#kamera','#stage'])
    assert.ok(classicLocation(new URL('https://example.org/'+path)));
  assert.equal(classicLocation(new URL('https://example.org/?utm_source=chat')),false);
});
test('one submission per ticket, sending only moves and anonymous IDs',async t=>{
  const calls=[];
  t.mock.method(globalThis,'fetch',async(url,opts)=>{
    const data=JSON.parse(opts.body);
    calls.push(data);
    return {ok:true,json:async()=>url.endsWith('_begin')?true:{sg:{runs:1,average:100},my:{runs:0,average:0}}};
  });
  const state={done:true,score:100,region:'sg',history:Array(6).fill('0')};
  const id=crypto.randomUUID();
  begin(id,'sg','train',0);
  assert.equal((await submit('sg',100,id,state)).sg.average,100);
  assert.equal(await submit('sg',100,id,state),null);
  assert.equal(calls.length,2);
  assert.deepEqual(calls[1],{p_run:id,p_player:calls[0].p_player,p_moves:'000000'});
});
test('offline games never invent standings',async t=>{
  t.mock.method(globalThis,'fetch',async()=>{throw Error('offline')});
  assert.equal(await standings(),null);
  assert.equal(await begin(crypto.randomUUID(),'my','pole',3),null);
});
