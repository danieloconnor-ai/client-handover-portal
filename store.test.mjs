import {DatabaseSync} from 'node:sqlite';
import test from 'node:test';
import assert from 'node:assert/strict';
import {inspectionStore} from './inspection-store.mjs';

test('only a current closure reaches the assigned client once', t => {
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  const store = inspectionStore(db);
  db.exec(`INSERT INTO participants VALUES ('a','s','supervisor'), ('a','o','operator'),
    ('a','c','client'), ('b','other','client')`);
  const note = 'Visitors can’t enter the atrium yet.';
  assert.equal(store.inspect('a','o','closed'), undefined);
  assert.equal(store.inspect('a','s','ready'), 1);
  assert.equal(store.publish('a','o',1,note), false);
  assert.equal(store.inspect('a','s','closed'), 2);
  assert.equal(store.publish('a','c',2,note), false);
  assert.equal(store.publish('a','o',1,note), false);
  assert.equal(store.publish('a','o',2,'The atrium can reopen now.'), false);
  assert.equal(store.latest('a','c'), undefined);
  assert.equal(store.publish('a','o',2,note), true);
  assert.equal(store.publish('a','o',2,note), false);
  assert.equal(store.latest('a','other'), undefined);
  assert.equal(store.latest('a','c').note, note);
  store.inspect('a','s','ready');
  assert.equal(store.latest('a','c'), undefined);
  assert.equal(store.publish('a','o',2,note), false);
});
