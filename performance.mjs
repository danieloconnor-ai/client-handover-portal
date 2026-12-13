import assert from 'node:assert/strict';
import {reviewClosure} from './reviewer/closure.mjs';

const start = performance.now();
for (let i = 0; i < 10000; i++) {
  assert.equal(reviewClosure('The atrium is closed.'), true);
  assert.equal(reviewClosure('The atrium is closed until tomorrow.'), false);
}
const elapsed = performance.now() - start;
console.log('20,000 local closure checks in %d ms', elapsed);
assert.ok(elapsed < 2000);
