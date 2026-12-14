import test from 'node:test';
import assert from 'node:assert/strict';
import {fixture} from './fixture.mjs';
import {decide} from './rules.mjs';

function setup() {
  const {db,fetch}=fixture();
  async function call(path,key='',expected=200,body=''){
    const response=await fetch(new Request('https://example.org/'+path,{
      method:'POST',body,headers:{Origin:'https://example.org',Authorization:'Bearer '+key,'Content-Length':String(body.length)}
    }));
    assert.equal(response.status,expected,path);
    return response.json();
  }
  return {db,call};
}

test('only complete, signed and dry records qualify for reopening',()=>{
  for (const complete of [true,false,undefined,'true']) {
    for (const inspection of ['passed','closed',null,'unknown']) {
      for (const floor of ['dry','wet',undefined]) {
        assert.equal(decide({complete,inspection,floor})==='ready',
          complete===true && inspection==='passed' && floor==='dry');
      }
    }
  }
});

test('routine publication, correction and overdue receipt require no draft',async()=>{
  const {call,db}=setup();
  const {operator,client}=await call('start-ready');
  assert.equal((await call('read',client)).note,'The atrium can reopen now.');
  await call('close',operator,409);
  await call('ack-r2',client,409);
  await call('reinspection',client,410);
  await call('reinspection',operator);
  const update=await call('read',client);
  assert.equal(update.note,'The atrium is closed.');
  assert.ok(update.corrected && update.withdrawn===update.corrected);
  await call('reinspection',operator,409);
  await call('signed-dry',operator,409);
  db.exec('UPDATE sessions SET withdrawn=withdrawn-61');
  assert.equal((await call('progress',operator)).callDue,true);
  await call('ack-r2',client);
  assert.equal((await call('progress',operator)).callDue,false);
  await call('end',operator);
  await call('read',client,410);
});

test('incomplete or conflicting evidence stays private and cannot be overridden by manual routes',async()=>{
  const {call}=setup();
  for (const scenario of ['missing','conflict']) {
    for (const result of ['dry','wet']) {
      const {operator,client}=await call('start-'+scenario);
      await call('open',operator,409);
      await call('close',operator,409);
      await call('publish',operator,409,'The atrium is closed.');
      await call('signed-dry',client,410);
      await call('reinspection',operator,409);
      const held=await call('read',client);
      assert.equal(held.note,null);
      assert.equal(held.automation,undefined);
      assert.equal((await call('progress',operator)).automation,scenario);
      await call('signed-'+result,operator);
      const r=await call('read',client);
      assert.equal(r.note,result==='dry'?'The atrium can reopen now.':'The atrium is closed.');
      assert.equal(r.corrected,null);
      if(result==='dry') {
        await call('reinspection',operator);
        assert.ok((await call('read',client)).corrected);
      }
    }
  }
});

test('one decision wins, separate, expired and manual sessions stay isolated',async()=>{
  const {db,call}=setup();
  const one=await call('start-missing');
  const two=await call('start-conflict');
  const manual=await call('start');
  await call('signed-dry',manual.operator,409);
  await Promise.all([call('signed-wet',one.operator),call('signed-dry',one.operator,409)]);
  assert.equal((await call('read',one.client)).note,'The atrium is closed.');
  assert.equal((await call('read',two.client)).note,null);
  db.exec('UPDATE sessions SET expires=0');
  await call('signed-dry',two.operator,410);
});
