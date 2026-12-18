import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { addWaterLilies } from '../src/lilies.js';

test('water lilies rise and unfold as growth progresses', () => {
  const scene=new THREE.Scene(), time={value:0};
  const lilies=addWaterLilies(scene,()=>.5,time,()=>8);
  const flowers=[];
  scene.traverse(o=>{if(o.isMesh && o.morphTargetInfluences) flowers.push(o);});
  assert.ok(flowers.length>5);
  lilies.update(0,0);
  assert.ok(flowers.every(f=>f.morphTargetInfluences[0]===1));
  const start=flowers[0].parent.position.y;
  time.value=8;
  lilies.update(1,5);
  assert.ok(flowers.every(f=>f.morphTargetInfluences[0]===0));
  assert.ok(flowers[0].parent.position.y>start);
  for(const f of flowers) {
    const g=f.geometry;
    assert.equal(g.attributes.position.count,g.morphAttributes.position[0].count);
    assert.ok(g.attributes.position.array.every(Number.isFinite));
  }
});

test('close-up replay raises the entire blossom and opens outer petals first',()=>{
  const scene=new THREE.Scene();
  const lilies=addWaterLilies(scene,()=>.5,{value:8},()=>8);
  const plant=scene.children.find(o=>o.position===lilies.focus);
  const bloom=plant.children[0], petals=bloom.children[0];
  lilies.replay(10);
  lilies.update(0,10);
  assert.ok(bloom.position.y<0);
  lilies.update(0,12.7);
  assert.ok(bloom.position.y>0);
  const [inner,middle,outer]=petals.morphTargetInfluences;
  assert.ok(inner>middle && middle>outer);
  lilies.update(1,17);
  assert.ok(bloom.position.y>0);
  assert.deepEqual(petals.morphTargetInfluences,[0,0,0]);
});
