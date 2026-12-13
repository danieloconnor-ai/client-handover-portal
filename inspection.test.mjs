import test from 'node:test';
import assert from 'node:assert/strict';
import {inspectionDemo} from './inspection-policy.mjs';
import {matchRule as classify} from './reviewer/claim-language.js';
test('publication uses the checked draft and latest inspection; client sees only the published copy', () => {
  const gate=inspectionDemo(classify), initial='The atrium can reopen now.', update='The atrium is closed.';
  assert.equal(gate.check(initial),true);
  gate.closeRoom();
  assert.equal(gate.publish(initial),false);
  assert.equal(gate.publish(update),false);
  assert.equal(gate.published,null);
  for(const bad of [initial,update+' Visitors may use it.', 'The hall is closed.', 'The atrium is closed tomorrow.','']) assert.equal(gate.check(bad),false);
  assert.equal(gate.check(update),true);
  assert.equal(gate.publish(initial),false);
  assert.equal(gate.publish(update),true);
  assert.deepEqual(gate.published,{text:update,id:'R2',time:'11:59'});
  assert.equal(gate.check(initial),false);
  assert.equal(gate.publish(initial),false);
  assert.equal(gate.published.text,update);
});

test('closure wording preserves room, timing and scope', () => {
  const gate = inspectionDemo(classify);
  gate.closeRoom();
  for (const text of ['The atrium is currently closed.', 'Visitors can’t enter the atrium yet.', 'Atrium is closed for now.']) {
    assert.equal(gate.check(text), true);
    assert.equal(gate.publish(text), true);
    assert.equal(gate.publish(text), false);
  }
  for (const text of ['The atrium is not closed.', 'The atrium is closed until Friday.', 'Atrium is closed. We called.', 'The lobby is closed.', 'The atrium is closed?' ]) {
    assert.equal(gate.check(text), false);
  }
});
