import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3, Scene } from 'three';
import { sunflowerDirection } from '../src/sunflower.js';
import { addGardenBench, createRainRetreat, benchPosition } from '../src/rain-retreat.js';
import { canWalk, places } from '../src/navigation.js';
import { treeAngle, treePosition } from '../src/tree-view.js';

test('sunflower tracks the sky and stays above the horizon at night',()=>{
  const target=new Vector3();
  assert.equal(sunflowerDirection(0,target),target);
  assert.ok(Math.abs(target.length()-1)<1e-10);
  assert.ok(target.z<0 && target.y>0);
  assert.ok(sunflowerDirection(1).y>0);
});

test('bench is placed beside its reachable seat interaction',()=>{
  const scene=new Scene(), bench=addGardenBench(scene);
  assert.equal(bench.position.x,benchPosition.x);
  assert.equal(bench.position.z,benchPosition.z);
  assert.equal(canWalk(benchPosition.x,benchPosition.z),false);
  assert.equal(canWalk(places.bench.x,places.bench.z),true);
  assert.equal(canWalk(-9,2),false);
});

test('rain retreat supports resize, look and exit',()=>{
  const retreat=createRainRetreat();
  retreat.resize(800,600);
  retreat.look(100,30);
  retreat.update(3,true);
  assert.equal(retreat.camera.aspect,4/3);
  assert.ok(retreat.camera.rotation.y<0);
  retreat.exit();
  assert.equal(retreat.active,false);
  retreat.enter();
  assert.equal(retreat.active,true);
  retreat.exit();
  assert.equal(retreat.active,false);
});

test('tree viewpoints wrap around the canopy and remain reachable',()=>{
  assert.equal(treeAngle(0).label,'Front');
  assert.equal(treeAngle(90).label,'Right side');
  assert.equal(treeAngle(180).label,'Back');
  assert.equal(treeAngle(-90).label,'Left side');
  assert.equal(treeAngle(360).angle,0);
  assert.equal(canWalk(places.tree.x,places.tree.z),true);
  assert.equal(canWalk(treePosition.x,treePosition.z),false);
});
