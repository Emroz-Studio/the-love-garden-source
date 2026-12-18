import * as THREE from 'three';
import { gsap } from 'gsap';

// Keep the bloom and lighting timelines tied to elapsed time on slower GPUs.
gsap.ticker.lagSmoothing(0);
import { seededRandom } from './botany.js';
import { addWordRose, facingPhrase, petalAt, petalStep } from './rose.js';
import { createWorld } from './world.js';
import { addSunflower } from './sunflower.js';
import { addTreeView, treeAngle } from './tree-view.js';
import { createGardenAudio } from './garden-audio.js';
import { addGardenBench, createRainRetreat } from './rain-retreat.js';
import { createCharacter } from './character.js';
import { lovePhrases } from './languages.js';
import { places, inWater, floorHeight, canWalk, forward, heading, angleDelta } from './navigation.js';
import './style.css';

const $ = selector => document.querySelector(selector);
const sceneHost = $('#scene');
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
} catch (error) {
  $('#fallback').hidden = false;
  console.error('WebGL unavailable', error);
}
if (renderer) start();

function start() {
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.65));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate=false;
  renderer.shadowMap.needsUpdate=true;
  const gl=renderer.getContext();
  const debugInfo=gl.getExtension('WEBGL_debug_renderer_info');
  const software=debugInfo && /swiftshader|llvmpipe|software/i.test(gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL));
  if(software) {
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, .7));
    renderer.shadowMap.enabled=false;
  }
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.03;
  sceneHost.append(renderer.domElement);
  renderer.domElement.setAttribute('aria-hidden', 'true');

  if (import.meta.env.DEV) window.gardenRenderStats = () => ({
    ...renderer.info.render, memory: {...renderer.info.memory}, pixelRatio: renderer.getPixelRatio(),
    largest: (()=>{const a=[];scene.traverse(o=>{if(o.isMesh){const g=o.geometry;
      const n=(g.index?.count||g.attributes.position?.count||0)/3*(o.isInstancedMesh?o.count:1);
      a.push({name:o.name||o.type,triangles:Math.round(n)})}});return a.sort((a,b)=>b.triangles-a.triangles).slice(0,12)})()
  });
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(49, 1, .08, 310);
  const random = seededRandom(284);
  const growthTime = { value: reduced ? 8 : 0 };
  // The isolated flower and tree views can skip the meadow's render traversal.
  const worldGroup=new THREE.Group();scene.add(worldGroup);
  const world = createWorld(worldGroup, random, growthTime, Boolean(software));
  scene.fog=worldGroup.fog;
  const updateWorldMatrices=worldGroup.updateMatrixWorld.bind(worldGroup);
  worldGroup.updateMatrixWorld=function(force){if(this.visible) updateWorldMatrices(force);};
  const rose = addWordRose(scene, random);
  rose.group.traverse(object=>object.layers.enable(1));
  const stageCanvas=document.createElement('canvas');
  stageCanvas.width=stageCanvas.height=512;
  const stageCtx=stageCanvas.getContext('2d');
  const stageGradient=stageCtx.createRadialGradient(256,200,8,256,250,370);
  stageGradient.addColorStop(0,'#392132');
  stageGradient.addColorStop(.55,'#211620');
  stageGradient.addColorStop(1,'#100e18');
  stageCtx.fillStyle=stageGradient;stageCtx.fillRect(0,0,512,512);
  const roseBackdrop=new THREE.CanvasTexture(stageCanvas);
  roseBackdrop.colorSpace=THREE.SRGBColorSpace;
  const sunflower = addSunflower(scene);
  sunflower.group.traverse(object=>object.layers.enable(2));
  const treeView=addTreeView(scene);
  addGardenBench(scene);
  const audio=createGardenAudio();
  let gardenSound=false, benchSound=false;
  let retreat = null;
  const retreatDialog = $('#retreat-dialog');
  const seatButton = $('#sit-bench');
  const avatar = createCharacter(scene);
  const player = avatar.root;
  player.position.set(places.meadow.x, 0, places.meadow.z);

  const keys = new Set();
  let previousFrame = performance.now();
  let growthStart = previousFrame;
  const state = { yaw: 0, pitch: .17, wheel: 0, target: null, auto: !reduced, phase: 0, cycle: 0, elapsed: 0, cameraSnap: true };
  const light = { phase: 0 };
  const forwardVector = new THREE.Vector3(), rightVector = new THREE.Vector3();
  const cameraGoal = new THREE.Vector3(), focusGoal = new THREE.Vector3(), focus = new THREE.Vector3();
  const pointer = { down: false, x: 0, y: 0, distance: 0, id: null };
  const raycaster = new THREE.Raycaster();
  const groundPlane = new THREE.Plane(new THREE.Vector3(0,1,0), 0);
  const hit = new THREE.Vector3();
  const hoverNdc = new THREE.Vector2();
  const hoverPoint = new THREE.Vector3();
  let hoverActive = false;
  const ripple = new THREE.Mesh(
    new THREE.RingGeometry(.16,.18,36),
    new THREE.MeshBasicMaterial({color:'#baf8e9', transparent:true, opacity:0, side:THREE.DoubleSide, depthWrite:false})
  );
  ripple.rotation.x = -Math.PI/2; scene.add(ripple);
  const targetMarker = new THREE.Mesh(new THREE.RingGeometry(.20,.23,32),
    new THREE.MeshBasicMaterial({color:'#ffe1a0',transparent:true,opacity:.8,side:THREE.DoubleSide,depthWrite:false}));
  targetMarker.rotation.x = -Math.PI/2; targetMarker.visible = false; scene.add(targetMarker);
  let lastPlace = '', lastTime = '', phaseTween;
  const controlsDialog = $('#controls-dialog'), placesDialog = $('#places-dialog'), wordsDialog = $('#words-dialog');
  const audioDialog=$('#audio-dialog');
  const welcomeDialog=$('#welcome-dialog');
  $('#enter-garden').addEventListener('click',()=>welcomeDialog.close());
  $('#about').addEventListener('click',()=>{clearMovement();welcomeDialog.showModal();});
  welcomeDialog.addEventListener('close',()=>{clearMovement();});
  welcomeDialog.showModal();
  const dialogOpen = () => welcomeDialog.open || controlsDialog.open || placesDialog.open || wordsDialog.open || retreatDialog.open || audioDialog.open;
  for(const {language,text} of lovePhrases) {
    const row=document.createElement('li'), label=document.createElement('span'), phrase=document.createElement('bdi');
    label.textContent=language;phrase.textContent=text;phrase.dir='auto';
    row.dataset.search=(language+' '+text).toLocaleLowerCase();
    row.append(label,phrase);$('#words-list').append(row);
  }
  $('#word-search').addEventListener('input', event => {
    const query=event.target.value.trim().toLocaleLowerCase();
    let count=0;
    $('#words-list').querySelectorAll('li').forEach(row=>{
      row.hidden=!row.dataset.search.includes(query); if(!row.hidden) count++;
    });
    $('#word-count').textContent=count+' matching languages';
  });
  $('#word-search').addEventListener('keydown', event => { if(event.key==='Enter') event.preventDefault(); });
  function clearMovement() { keys.clear(); state.wheel = 0; state.target = null; targetMarker.visible = false; }
  let closeUp=false, orbit=0, elevation=.55, treeCameraAngle=0, previousTreeValue=0;
  let zoom=1, caption='';
  const tools=$('#rose-tools');
  const sunflowerTools=$('#sunflower-tools'), treeTools=$('#tree-tools'), treeSlider=$('#tree-slider');
  function syncTreeSlider(fromOrbit=true){
    if(fromOrbit) treeSlider.value=String(Math.round(((orbit*180/Math.PI)%360+360)%360));
    const value=Number(treeSlider.value), label=treeAngle(value).label;
    previousTreeValue=value;
    $('#tree-angle').textContent=label+' · '+value+'°';
    treeSlider.setAttribute('aria-valuetext',label+', '+value+' degrees');
  }
  treeSlider.addEventListener('input',()=>{
    const value=Number(treeSlider.value);
    orbit+=(value-previousTreeValue)*Math.PI/180;syncTreeSlider(false);
  });
  function leaveTree(){
    if(closeUp!=='tree') return;
    treeTools.hidden=true;closeUp=false;state.cameraSnap=true;showPlace();
  }
  $('#leave-tree').onclick=leaveTree;
  const chooser=$('#rose-language');
  const languages=Array.from({length:lovePhrases.length},(_,i)=>facingPhrase(i*petalStep));
  languages.forEach(({language},i)=>chooser.add(new Option(language,i)));
  chooser.onchange=()=>{
    const current=petalAt(orbit);
    const target=Number(chooser.value);
    orbit=(target+Math.round((current-target)/languages.length)*languages.length)*petalStep;
  };
  function leaveRose(){
    if(closeUp!=='rose') return;
    rose.leaveDetail();
    tools.hidden=true;
    $('#location-name').removeAttribute('dir');
    closeUp=false;
    state.cameraSnap=true;
    showPlace();
  }
  function leaveSunflower(){
    if(closeUp!=='sunflower') return;
    sunflowerTools.hidden=true;closeUp=false;state.cameraSnap=true;showPlace();
  }
  $('#leave-sunflower').onclick=leaveSunflower;
  $('#sunflower-zoom-in').onclick=()=>zoomRose(.85);
  $('#sunflower-zoom-out').onclick=()=>zoomRose(1/.85);
  function zoomRose(factor){zoom=THREE.MathUtils.clamp(zoom*factor,.63,1.55);}
  $('#leave-rose').onclick=leaveRose;
  $('#zoom-in').onclick=()=>zoomRose(.85);
  $('#zoom-out').onclick=()=>zoomRose(1/.85);
  for(const direction of [-1,1]){
    $(direction<0?'#prev-petal':'#next-petal').onclick=()=>{
      orbit=(petalAt(orbit)+direction)*petalStep;
    };
  }
  function showPlace() {
    if(closeUp) { seatButton.hidden=true; return; }
    let name = 'meadow';
    if (Math.hypot(player.position.x+8,player.position.z+7)<3.6) name='bench';
    else if (Math.hypot(player.position.x+9,player.position.z-2)<2.8) name='sunflower';
    else if (Math.hypot(player.position.x+15,player.position.z+8)<3.2) name='tree';
    else if (player.position.x > 9 && player.position.z < -21) name = 'palace';
    else if (Math.abs(player.position.x - (8 + 2.7*Math.sin((player.position.z+4)/7))) < 5 && player.position.z < 18) name = 'water';
    seatButton.hidden=name!=='bench';
    if (name === lastPlace) return;
    lastPlace = name;
    const p = places[name];
    $('#location-index').textContent = p.index;
    $('#location-name').textContent = p.name;
    $('#location-description').textContent = p.description;
  }
  function syncTime() {
    const mode = light.phase < .25 ? '0' : light.phase < .75 ? '0.5' : '1';
    if (mode !== lastTime) {
      lastTime = mode;
      document.querySelectorAll('[data-time]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.time === mode)));
    }
    $('#cycle').setAttribute('aria-pressed', String(state.auto));
  }
  document.querySelectorAll('[data-time]').forEach(button => button.addEventListener('click', () => {
    state.auto = false; phaseTween?.kill();
    phaseTween = gsap.to(light, { phase: Number(button.dataset.time), duration: reduced ? 0 : 2.3, ease: 'sine.inOut', onUpdate: syncTime });
    syncTime();
  }));
  $('#cycle').addEventListener('click', () => {
    state.auto = !state.auto; phaseTween?.kill();
    if (state.auto) state.cycle = Math.acos(1 - 2*light.phase) / (Math.PI*2) * 150;
    syncTime();
  });
  $('#bloom').addEventListener('click', () => {
    if(closeUp==='tree'){
      orbit=0;elevation=.23;zoom=1;syncTreeSlider();
      $('#announcement').textContent='Tree view reset.';
      return;
    }
    if(closeUp==='sunflower'){
      orbit=Math.atan2(-.49,-1);elevation=.26;zoom=1;state.cameraSnap=true;
      $('#announcement').textContent='Sunflower view reset.';
      return;
    }
    if(closeUp==='rose'){
      rose.replay(reduced,true);
      $('#announcement').textContent='Word rose bloom replayed.';
      return;
    }
    if(closeUp){
      world.lilies.replay(reduced ? -8 : state.elapsed);
      $('#announcement').textContent='Water lily bloom replayed.';
      return;
    }
    world.lilies.reset();
    rose.replay(reduced);
    growthTime.value = reduced ? 8 : 0;
    growthStart = performance.now();
    $('#announcement').textContent = 'Rose bloom replayed.';
  });
  $('#fireworks').addEventListener('click',()=>{
    state.auto=false; phaseTween?.kill();
    phaseTween=gsap.to(light,{phase:1,duration:reduced?0:1.2,onUpdate:syncTime});
    world.fireworks.launch(state.elapsed);
    syncTime();
    $('#announcement').textContent='Fireworks show started.';
  });
  $('#words').addEventListener('click', () => { clearMovement(); wordsDialog.showModal(); });
  $('#help').addEventListener('click', () => { clearMovement(); controlsDialog.showModal(); });
  $('#places').addEventListener('click', () => { clearMovement(); placesDialog.showModal(); });
  document.querySelectorAll('[data-place]').forEach(button => button.addEventListener('click', () => {
    leaveRose();leaveSunflower();leaveTree();
    const destination=button.dataset.place;
    closeUp=['rose','lily','sunflower','tree'].includes(destination)?destination:false;
    const p=places[closeUp==='rose'?'meadow':closeUp==='lily'?'water':destination];
    clearMovement(); player.position.set(p.x, floorHeight(p.x,p.z), p.z);
    state.yaw = heading(p.lookX-p.x, p.lookZ-p.z);
    player.rotation.y = state.yaw; state.pitch = .17; state.cameraSnap = true;
    placesDialog.close();
    if(closeUp==='tree'){
      seatButton.hidden=true;lastPlace='';orbit=0;treeCameraAngle=0;elevation=.23;zoom=1;
      treeTools.hidden=false;syncTreeSlider();
      $('#location-index').textContent='06 / Blossom tree';
      $('#location-name').textContent='Blossom Tree';
      $('#location-description').textContent='Slide to rotate · Drag to explore';
      $('#announcement').textContent='Blossom tree view.';
      return;
    }
    if(closeUp==='sunflower'){
      seatButton.hidden=true;lastPlace='';
      orbit=Math.atan2(-.49,-1);elevation=.26;zoom=1;
      sunflowerTools.hidden=false;
      $('#location-index').textContent='04 / Sunflower';
      $('#location-name').textContent='Sunflower Grove';
      $('#location-description').textContent='Drag to orbit · Scroll to zoom';
      $('#announcement').textContent='Sunflower close-up.';
      return;
    }
    if(closeUp==='rose'){
      seatButton.hidden=true;
      orbit=0; elevation=.17; zoom=1; caption=''; lastPlace='';
      tools.hidden=false;
      $('#location-name').dir='auto';
      $('#location-description').textContent='Drag to orbit · Scroll to zoom';
      $('#announcement').textContent='Word rose close-up.';
      rose.replay(reduced,true);
      return;
    }
    if(closeUp){
      seatButton.hidden=true;
      orbit=0; elevation=.55; lastPlace='';
      world.lilies.replay(reduced ? -8 : state.elapsed);
      $('#location-index').textContent='02 / Stream';
      $('#location-name').textContent='Water Lily';
      $('#location-description').textContent='Drag to orbit · Walk to return';
      $('#announcement').textContent='Water lily close-up.';
      return;
    }
    showPlace();
    $('#announcement').textContent = 'Arrived at ' + p.name + '.';
  }));

  function syncSound() {
    $('#audio-toggle').textContent=gardenSound?'♫ Sound on':'♫ Sound off';
    $('#audio-toggle').setAttribute('aria-pressed',String(gardenSound));
    $('#rain-sound').textContent=benchSound?'Nature sound on':'Nature sound off';
    $('#rain-sound').setAttribute('aria-pressed',String(benchSound));
  }
  $('#audio-toggle').addEventListener('click',async()=>{
    gardenSound=await audio.setEnabled(!gardenSound);
    syncSound();
  });
  $('#audio-settings').addEventListener('click',()=>{clearMovement();audioDialog.showModal();});
  const updateVolumes=()=>audio.setVolumes(Number($('#music-volume').value)/100,Number($('#nature-volume').value)/100);
  $('#music-volume').addEventListener('input',updateVolumes);
  $('#nature-volume').addEventListener('input',updateVolumes);
  $('#music-file').addEventListener('change',event=>{
    const file=event.target.files[0];
    if(file && audio.loadFile(file)) $('#music-status').textContent='Selected: '+file.name;
  });
  $('#original-music').addEventListener('click',()=>{
    audio.useDefault();$('#music-file').value='';$('#music-status').textContent='Garden piano · synthesized';
  });
  seatButton.addEventListener('click',()=>{
    if(retreatDialog.open) return;
    clearMovement(); pointer.down=false; hoverActive=false;
    if(!retreat) retreat=createRainRetreat();
    retreat.resize(sceneHost.clientWidth,sceneHost.clientHeight);
    retreat.enter();
    audio.setMode('bench');
    audio.setEnabled(true).then(ok=>{benchSound=ok;syncSound();});
    retreatDialog.showModal();
    $('#stand-bench').focus();
  });
  function standUp() {
    retreat?.exit();
    audio.setEnabled(gardenSound);audio.setMode('garden');benchSound=false;syncSound();
    if(retreatDialog.open) retreatDialog.close();
    clearMovement(); state.cameraSnap=true;
    seatButton.focus();
  }
  $('#stand-bench').addEventListener('click',standUp);
  retreatDialog.addEventListener('cancel',event=>{event.preventDefault();standUp();});
  $('#rain-sound').addEventListener('click',async()=>{benchSound=await audio.setEnabled(!benchSound);syncSound();});
  window.addEventListener('pagehide',()=>audio.dispose());
  window.addEventListener('garden-audio-error',event=>{$('#music-status').textContent=event.detail;});
  let rainPointer=null;
  retreatDialog.addEventListener('pointerdown',event=>{
    if(event.target.closest('button') || event.button!==0) return;
    rainPointer={id:event.pointerId,x:event.clientX,y:event.clientY};
    retreatDialog.setPointerCapture(event.pointerId);
  });
  retreatDialog.addEventListener('pointermove',event=>{
    if(!rainPointer || event.pointerId!==rainPointer.id) return;
    retreat?.look(event.clientX-rainPointer.x,event.clientY-rainPointer.y);
    rainPointer.x=event.clientX;rainPointer.y=event.clientY;
  });
  for(const type of ['pointerup','pointercancel','lostpointercapture']) {
    retreatDialog.addEventListener(type,()=>{rainPointer=null;});
  }
  retreatDialog.addEventListener('keydown',event=>{
    const delta={ArrowLeft:[-25,0],ArrowRight:[25,0],ArrowUp:[0,-25],ArrowDown:[0,25]}[event.key];
    if(delta){event.preventDefault();retreat?.look(...delta);}
  });

  const movementKeys = { KeyW:'w',KeyA:'a',KeyS:'s',KeyD:'d',ArrowUp:'w',ArrowLeft:'a',ArrowDown:'s',ArrowRight:'d' };
  window.addEventListener('keydown', event => {
    if (dialogOpen() || event.ctrlKey || event.metaKey || event.altKey) return;
    if(closeUp==='rose' && event.key==='Escape'){leaveRose(); return;}
    if(closeUp==='sunflower' && event.key==='Escape'){leaveSunflower(); return;}
    if(closeUp==='tree' && event.key==='Escape'){leaveTree(); return;}
    if (event.target===chooser || event.target===treeSlider) return;
    const key = movementKeys[event.code];
    if (key) {
      event.preventDefault(); keys.add(key); state.target = null; targetMarker.visible = false;
    }
  });
  window.addEventListener('keyup', event => { const key = movementKeys[event.code]; if (key) keys.delete(key); });
  window.addEventListener('blur', clearMovement);
  document.querySelectorAll('[data-move]').forEach(button => {
    const key=button.dataset.move;
    button.addEventListener('pointerdown', event => {
      event.preventDefault(); button.setPointerCapture(event.pointerId);
      keys.add(key); state.target = null; targetMarker.visible = false;
    });
    for (const type of ['pointerup','pointercancel','lostpointercapture']) button.addEventListener(type, () => keys.delete(key));
  });
  sceneHost.addEventListener('pointerdown', event => {
    if (event.button !== 0 || dialogOpen()) return;
    pointer.down = true; pointer.id = event.pointerId; pointer.x = event.clientX; pointer.y = event.clientY; pointer.distance = 0;
    sceneHost.setPointerCapture(event.pointerId);
  });
  sceneHost.addEventListener('pointermove', event => {
    if (event.pointerType === 'mouse') {
      const rect=sceneHost.getBoundingClientRect();
      hoverNdc.set((event.clientX-rect.left)/rect.width*2-1, -(event.clientY-rect.top)/rect.height*2+1);
      hoverActive=true;
    }
    if (!pointer.down || event.pointerId !== pointer.id) return;
    const dx = event.clientX-pointer.x, dy = event.clientY-pointer.y;
    pointer.distance += Math.abs(dx)+Math.abs(dy);
    pointer.x=event.clientX; pointer.y=event.clientY;
    if (pointer.distance > 4) {
      if(closeUp) {
        orbit-=dx*.006;
        if(closeUp==='tree') syncTreeSlider();
        elevation=THREE.MathUtils.clamp(elevation+dy*.004,.25,1.43);
        return;
      }
      state.yaw -= dx*.005;
      state.pitch = THREE.MathUtils.clamp(state.pitch + dy*.003, -.12, .62);
    }
  });
  sceneHost.addEventListener('pointerup', event => {
    if (!pointer.down || event.pointerId !== pointer.id) return;
    pointer.down=false;
    if (pointer.distance < 5) {
      const rect=sceneHost.getBoundingClientRect();
      raycaster.setFromCamera(new THREE.Vector2((event.clientX-rect.left)/rect.width*2-1, -(event.clientY-rect.top)/rect.height*2+1),camera);
      if (raycaster.ray.intersectPlane(groundPlane,hit) && canWalk(hit.x,hit.z) && hit.distanceTo(player.position)<35) {
        state.target = {x:hit.x,z:hit.z}; targetMarker.visible=true;
        targetMarker.position.set(hit.x,floorHeight(hit.x,hit.z)+.055,hit.z);
      }
    }
  });
  sceneHost.addEventListener('pointercancel', () => { pointer.down=false; });
  sceneHost.addEventListener('pointerleave', () => { hoverActive=false; });
  sceneHost.addEventListener('wheel', event => {
    if (dialogOpen()) return;
    event.preventDefault();
    const amount = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 500 : 1);
    if(closeUp==='rose' || closeUp==='sunflower' || closeUp==='tree'){zoomRose(Math.exp(amount*.001));return;}
    state.wheel = THREE.MathUtils.clamp(state.wheel + -amount*.012,-5,5);
    state.target=null; targetMarker.visible=false;
  }, {passive:false});

  function resize() {
    const w=sceneHost.clientWidth, h=sceneHost.clientHeight;
    camera.aspect=w/h; camera.updateProjectionMatrix(); renderer.setSize(w,h,false);
    retreat?.resize(w,h);
  }
  window.addEventListener('resize',resize); resize();
  rose.replay(reduced);
  showPlace(); syncTime();
  function tryMove(dx,dz) {
    const steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.12));
    for(let i=0;i<steps;i++) {
      if(canWalk(player.position.x+dx/steps,player.position.z)) player.position.x+=dx/steps;
      if(canWalk(player.position.x,player.position.z+dz/steps)) player.position.z+=dz/steps;
    }
  }
  let lastShadow=-1;
  function frame() {
    requestAnimationFrame(frame);
    const now=performance.now();
    if(software && now-previousFrame<50) return;
    const realDt=(now-previousFrame)/1000; previousFrame=now;
    const dt=Math.min(realDt, software ? .35 : .05);
    state.elapsed+=realDt;
    if(retreat?.active) {
      retreat.update(state.elapsed,reduced);
      renderer.render(retreat.scene,retreat.camera);
      return;
    }
    if (!reduced) growthTime.value=Math.min(60,(now-growthStart)/1000);
    if (state.auto) {
      state.cycle=(state.cycle+realDt)%150;
      light.phase=.5-.5*Math.cos(state.cycle/150*Math.PI*2);
    }
    syncTime();
    const f=forward(state.yaw);
    forwardVector.set(f.x,0,f.z); rightVector.set(Math.cos(state.yaw),0,-Math.sin(state.yaw));
    let vx=0,vz=0;
    if (!dialogOpen()) {
      const longitudinal=(keys.has('w')?1:0)-(keys.has('s')?1:0);
      const lateral=(keys.has('d')?1:0)-(keys.has('a')?1:0);
      vx=f.x*longitudinal + rightVector.x*lateral;
      vz=f.z*longitudinal + rightVector.z*lateral;
      if (state.target && !longitudinal && !lateral) {
        const dx=state.target.x-player.position.x, dz=state.target.z-player.position.z, d=Math.hypot(dx,dz);
        if (d<.23) { state.target=null; targetMarker.visible=false; }
        else {
          vx=dx/d; vz=dz/d;
          state.yaw += angleDelta(state.yaw,heading(dx,dz))*Math.min(1,dt*4);
        }
      }
    }
    const length=Math.hypot(vx,vz);
    if(length>1) { vx/=length; vz/=length; }
    const speed=inWater(player.position.x,player.position.z)&&!world.bridgeHeight(player.position.x,player.position.z) ? 2.1 : 4.1;
    const beforeX=player.position.x,beforeZ=player.position.z;
    if(length>0) tryMove(vx*speed*dt,vz*speed*dt);
    if (Math.abs(state.wheel)>.015 && !dialogOpen()) {
      const step=state.wheel*dt*4;
      tryMove(f.x*step,f.z*step); state.wheel*=Math.exp(-dt*4);
    }
    const dx=player.position.x-beforeX, dz=player.position.z-beforeZ, moving=Math.hypot(dx,dz)>.0001;
    if (moving) player.rotation.y += angleDelta(player.rotation.y,heading(dx,dz))*Math.min(1,dt*12);
    player.position.y=floorHeight(player.position.x,player.position.z);
    avatar.animate(dt,moving);
    const wet=inWater(player.position.x,player.position.z)&&!world.bridgeHeight(player.position.x,player.position.z);
    ripple.visible=wet;
    if(wet) {
      const p=(state.elapsed*1.3)%1;
      ripple.position.set(player.position.x,.065,player.position.z);
      ripple.scale.setScalar(1+p*3);
      ripple.material.opacity=(1-p)*.5;
    }
    if(closeUp && (moving || length || state.target || state.wheel)) {
      leaveRose();leaveSunflower();leaveTree();
      closeUp=false; state.cameraSnap=true;
    }
    showPlace();
    // Bring the camera closer inside the palace so it stays in the room.
    const indoors=player.position.z < -20 && player.position.z > -31 && player.position.x > 9 && player.position.x < 21;
    const portrait=camera.aspect<.85;
    const distance=indoors ? 3.3 : portrait ? 12.5 : 8.4;
    const offset=indoors ? .45 : portrait ? .65 : 1.85;
    cameraGoal.copy(player.position).addScaledVector(rightVector,offset).addScaledVector(forwardVector,-distance);
    cameraGoal.y += indoors ? 2.15 : 3.0+state.pitch*5.0;
    focusGoal.copy(player.position).addScaledVector(rightVector,indoors ? .15 : portrait ? .65 : 1.85).addScaledVector(forwardVector,indoors ? 2.6 : 5.5);
    focusGoal.y += indoors ? 1.55 : 2.9;
    if(closeUp) {
      let range=2.15/Math.min(1,camera.aspect);
      if(closeUp==='rose'){
        const rise=THREE.MathUtils.smoothstep(rose.gather.value,.06,.95);
        const open=rose.bloom.value;
        focusGoal.copy(rose.group.position);
        focusGoal.y=1.42+rise*5.08-1.12*open;
        range=(5.1+rise*.6+open*5.7)*zoom/Math.min(1,camera.aspect*1.04);
        rose.readAt(orbit);
        const phrase=facingPhrase(orbit);
        const index=languages.indexOf(phrase);
        if(chooser.selectedIndex!==index) chooser.selectedIndex=index;
        const label=open>.38?phrase.text:'Word Rose';
        if(caption!==label+phrase.language){
          caption=label+phrase.language;
          $('#location-name').textContent=label;
          $('#location-index').textContent=open>.38?phrase.language+' · '+(index+1)+' / '+languages.length:'01 / Meadow';
        }
      }else if(closeUp==='tree'){
        focusGoal.copy(treeView.focus);
        range=12.8*zoom/Math.min(1,camera.aspect*1.04);
      }else if(closeUp==='sunflower'){
        focusGoal.copy(sunflower.focus);
        range=5.9*zoom/Math.min(1,camera.aspect*1.04);
      }else{
        focusGoal.copy(world.lilies.focus); focusGoal.y=.38;
      }
      if(closeUp==='tree') treeCameraAngle+=(orbit-treeCameraAngle)*(reduced?1:1-Math.exp(-dt*8));
      const cameraOrbit=closeUp==='tree'?treeCameraAngle:orbit;
      cameraGoal.set(Math.sin(cameraOrbit)*Math.cos(elevation),Math.sin(elevation),Math.cos(cameraOrbit)*Math.cos(elevation))
        .multiplyScalar(range).add(focusGoal);
    }
    if(state.cameraSnap) { camera.position.copy(cameraGoal); focus.copy(focusGoal); state.cameraSnap=false; }
    else if(closeUp==='tree') {
      // Keep the camera on its orbit so large slider moves never pass through the trunk.
      camera.position.copy(cameraGoal);focus.lerp(focusGoal,1-Math.exp(-dt*8));
    } else {
      const smooth=1-Math.exp(-dt*8);
      camera.position.lerp(cameraGoal,smooth); focus.lerp(focusGoal,smooth);
    }
    camera.lookAt(focus);
    if(closeUp==='rose'){
      camera.layers.set(1); scene.background=roseBackdrop;
    }else if(closeUp==='tree'){
      camera.layers.set(3); scene.background=treeView.backdrop;
    }else if(closeUp==='sunflower'){
      camera.layers.set(2); scene.background=roseBackdrop;
    }else{
      camera.layers.set(0); scene.background=null;
    }
    const t=reduced ? 0 : state.elapsed;
    let focusPoint=null;
    if (hoverActive) {
      raycaster.setFromCamera(hoverNdc,camera);
      if (raycaster.ray.intersectPlane(groundPlane,hoverPoint) && hoverPoint.distanceTo(player.position)<25) focusPoint=hoverPoint;
    }
    const isolated=closeUp==='rose' || closeUp==='sunflower' || closeUp==='tree';
    worldGroup.visible=!isolated;
    const night=isolated ? THREE.MathUtils.smoothstep(light.phase,.53,1) : world.update(t,light.phase,player,focusPoint);
    if(!isolated || closeUp==='rose'){rose.setNight(night);rose.update();}
    if(!isolated || closeUp==='sunflower') sunflower.update(light.phase,night,dt,reduced);
    if(!isolated || closeUp==='tree') treeView.update(night,closeUp==='tree');
    if(!software && state.elapsed-lastShadow>.4) {
      renderer.shadowMap.needsUpdate=true;lastShadow=state.elapsed;
    }
    renderer.render(scene,camera);
  }
  frame();
}
