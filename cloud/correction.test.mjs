import test from 'node:test';
import assert from 'node:assert/strict';
import {fixture} from './fixture.mjs';

test('R1 withdrawal, R2 receipt, escalation and revocation',async()=>{
  const {db,fetch}=fixture();
  async function call(path,key,body='',expected=200){
    const response=await fetch(new Request('https://example.org/'+path,{
      method:'POST',body,headers:{Origin:'https://example.org',Authorization:'Bearer '+key,'Content-Length':String(body.length)}
    }));
    assert.equal(response.status,expected,path);
    return response.json();
  }
  const {operator:o,client:c}=await call('start');
  const other=await call('start');
  await call('open',c,'',410);
  await call('open',o);
  assert.equal((await call('read',c)).note,'The atrium can reopen now.');
  await call('close',o);
  assert.equal((await call('read',c)).note,null);
  await call('open',o,'',409);
  await call('ack-r2',c,'',409);
  await call('publish',o,'The atrium can reopen now.',422);
  await call('publish',o,'The atrium is closed.');
  assert.equal((await call('read',c)).note,'The atrium is closed.');
  await call('ack-r2',o,'',409);
  await call('ack-r2',other.client,'',409);
  await call('progress',c,'',410);
  assert.equal((await call('progress',o)).callDue,false);
  db.exec('UPDATE sessions SET withdrawn=withdrawn-61');
  assert.equal((await call('progress',o)).callDue,true);
  const receipt=await call('ack-r2',c);
  db.exec('UPDATE sessions SET acknowledged=acknowledged-1');
  assert.equal((await call('ack-r2',c)).acknowledged,receipt.acknowledged-1);
  assert.equal((await call('progress',o)).callDue,false);
  await call('end',o);
  await call('read',c,'',410);
  await call('ack-r2',c,'',409);
  await call('close',other.operator);
  await call('publish',other.operator,'The atrium is closed.');
  await call('ack-r2',other.client,'',409);
  db.exec('UPDATE sessions SET expires=0');
  await call('progress',other.operator,'',410);
});
