import test from 'node:test';
import assert from 'node:assert/strict';
import { streamX, inWater, bridgeHeight, floorHeight, canWalk, forward, heading, angleDelta, places } from '../src/navigation.js';

test('stream and bridge follow the garden layout', () => {
  assert.equal(inWater(streamX(0),0),true);
  assert.equal(inWater(-10,0),false);
  assert.ok(bridgeHeight(6,-11)>1);
  assert.equal(bridgeHeight(6,-8),0);
  assert.equal(floorHeight(6,-11),bridgeHeight(6,-11));
});
test('palace entrance is walkable and walls are blocked', () => {
  assert.equal(canWalk(15,-24),true);
  assert.equal(canWalk(12,-24),false);
  assert.equal(canWalk(15,-30.6),false);
  assert.equal(floorHeight(15,-25.5),.48);
  assert.equal(canWalk(50,0),false);
});
test('all destinations and headings are usable', () => {
  for(const p of Object.values(places)) {
    assert.equal(canWalk(p.x,p.z),true);
    const f=forward(heading(p.lookX-p.x,p.lookZ-p.z));
    assert.ok(f.x*(p.lookX-p.x)+f.z*(p.lookZ-p.z)>0);
  }
  assert.ok(Math.abs(angleDelta(Math.PI-.1,-Math.PI+.1)-.2)<1e-8);
});
