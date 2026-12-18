import test from 'node:test';
import assert from 'node:assert/strict';
import { facingPhrase, visiblePetals, petalStep } from '../src/rose.js';
import { lovePhrases } from '../src/languages.js';

test('every language reaches the front in both directions and matches its caption',()=>{
  for(const direction of [-1,1]){
    const seen=new Set();
    for(let i=0;i<lovePhrases.length;i++){
      const n=i*direction, orbit=n*petalStep;
      const petal=visiblePetals(orbit)[(n%12+12)%12];
      assert.equal(petal,facingPhrase(orbit));
      seen.add(petal);
    }
    assert.deepEqual(seen,new Set(lovePhrases));
    assert.equal(facingPhrase(direction*lovePhrases.length*petalStep),lovePhrases[0]);
  }
});
