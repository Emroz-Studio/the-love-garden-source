import * as THREE from 'three';
import { gsap } from 'gsap';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { lovePhrases } from './languages.js';

const phrases = lovePhrases.map(p=>p.text);

const first = ['English','Urdu','Spanish','French','Arabic','Italian','Japanese','German','Hindi','Portuguese','Korean','Turkish']
  .map(language=>lovePhrases.find(p=>p.language===language));
const featured=[...first,...lovePhrases.filter(p=>!first.includes(p))];
const slots=12;
export const petalStep=Math.PI*2/slots;
const wrap=THREE.MathUtils.euclideanModulo;
export function petalAt(orbit){
  return Math.round(orbit/petalStep);
}
export function visiblePetals(orbit){
  const front=petalAt(orbit);
  // Reuse the twelve textures, changing only the petal opposite the viewer.
  return Array.from({length:slots},(_,slot)=>{
    const offset=wrap(slot-front+5,slots)-5;
    return featured[wrap(front+offset,featured.length)];
  });
}
export function facingPhrase(orbit) {
  return featured[THREE.MathUtils.euclideanModulo(petalAt(orbit),featured.length)];
}

function writePhrase(canvas,{text}) {
  const ctx=canvas.getContext('2d');
  ctx.save();
  ctx.globalAlpha=1;
  ctx.clearRect(0,0,1024,280);
  ctx.textAlign='center';
  ctx.direction=/[\u0590-\u08ff]/.test(text)?'rtl':'ltr';
  ctx.strokeStyle='#46142d';ctx.lineWidth=6;ctx.lineJoin='round';
  const draw=(text,x,y,width)=>{ctx.strokeText(text,x,y,width);ctx.fillText(text,x,y,width);};
  const font=size=>{ctx.font='bold '+size+'px Georgia, "Noto Serif", serif';};
  // Fine rows continue across the featured line, keeping the petal entirely typographic.
  ctx.fillStyle='#fff';
  ctx.font='600 31px Georgia, "Noto Serif", serif';
  ctx.globalAlpha=.98;
  for(const y of [15,34,53,72,218,237,256,275]) {
    draw(text+'  ·  '+text,512,y,950);
  }
  ctx.globalAlpha=1;
  font(98);
  const words=text.split(' ');
  if(ctx.measureText(text).width>940 && words.length>1){
    font(73);
    let split=1, best=Infinity;
    for(let i=1;i<words.length;i++){
      const widest=Math.max(...[words.slice(0,i),words.slice(i)].map(line=>ctx.measureText(line.join(' ')).width));
      if(widest<best){best=widest;split=i;}
    }
    draw(words.slice(0,split).join(' '),512,86,680);
    draw(words.slice(split).join(' '),512,198,680);
  }else draw(text,512,142,680);
  ctx.restore();
}

function textTexture(kind, variant=0) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1024;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#fff';
  ctx.textBaseline = 'middle';
  ctx.strokeStyle='#42152d';ctx.lineWidth=5;ctx.lineJoin='round';
  if(kind==='petal'){ctx.shadowColor='#ffb0d1';ctx.shadowBlur=5;}
  const rows = kind === 'stem' ? 24 : 16;
  for (let row = 0; row < rows; row++) {
    const y = (row + .5) * 1024 / rows;
    const fontSize = kind==='petal'?74:row % 4 === 0 ? 52 : 42;
    ctx.font = (row % 4 === 0 ? 'italic ' : '600 ') + fontSize + 'px Georgia, "Noto Serif", serif';
    ctx.globalAlpha = row % 4 === 0 ? 1 : .94;
    let x = -((row * 79) % 240), n = row * 3 + variant*5;
    while (x < 1024) {
      const phrase = phrases[n % phrases.length] + '  ·  ';
      const width = ctx.measureText(phrase).width;
      const lineY=y+Math.sin(x*.009+row*.3)*2.5;
      ctx.strokeText(phrase,x,lineY);ctx.fillText(phrase,x,lineY);
      x += width; n++;
    }
  }
  if(kind==='petal') writePhrase(canvas,featured[variant]);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

function surface(nu, nv, fn) {
  const pos = [], uv = [], indices = [];
  for (let j = 0; j <= nv; j++) {
    for (let i = 0; i <= nu; i++) {
      const u = i / nu, v = j / nv;
      const p = fn(u, v);
      pos.push(p.x, p.y, p.z); uv.push(u, v);
      if (i < nu && j < nv) {
        const a = j * (nu + 1) + i, b = a + nu + 1;
        indices.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(indices); g.computeVertexNormals();
  return g;
}

function glowTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const ctx = c.getContext('2d'), g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(.18, 'rgba(255,255,255,.35)');
  g.addColorStop(.55, 'rgba(255,255,255,.08)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}
export { glowTexture };

export function addWordRose(scene, random) {
  const group = new THREE.Group();
  group.position.set(-.3, .02, -1.5); group.scale.set(1.65, 1.34, 1.65); scene.add(group);
  const petalTex = Array.from({length:slots},(_,i)=>textTexture('petal',i)), stemTex = textTexture('stem');
  const petalColors = ['#fff0f4', '#ffc6dc', '#ffa3c8', '#ff83b4', '#ff9fc6'];
  const mats = petalTex.map((_,i) => new THREE.MeshBasicMaterial({
    map: petalTex[i], color: petalColors[Math.min(i,4)], transparent: true, alphaTest: .075, side: THREE.DoubleSide,
    depthWrite: true, toneMapped: false, fog: false
  }));
  const roseMeshes = [];
  const reveal={value:1}, closeView={value:0};
  // Reveal each row in place. Flip the reverse side so scripts stay readable.
  for(const mat of mats) mat.onBeforeCompile=shader=>{
    shader.uniforms.uReveal=reveal;
    shader.uniforms.uClose=closeView;
    shader.fragmentShader='uniform float uClose; uniform float uReveal;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
      vec2 letters=vMapUv;
      // Orient the featured line in screen space on either side of the petal.
      float across=dFdx(vMapUv.x), upPage=dFdy(vMapUv.y);
      if(vMapUv.y>uReveal) discard;
      if(across<0.) letters.x=1.-letters.x;
      if(upPage<0. && letters.y>.7265625) letters.y=1.7265625-letters.y;
      vec4 glyph=texture2D(map,letters);
      if(vMapUv.y>.7265625 && uClose>.5){
        diffuseColor.rgb=vec3(1.,.77,.84);
        glyph.a=smoothstep(.1,.75,glyph.a);
      }
      diffuseColor*=glyph;
    `);
  };
  const head = new THREE.Group();
  head.position.y = 3.35;
  head.rotation.x = .83;
  head.rotation.z = -.055;
  group.add(head);
  const counts = [5, 7, 9, 11, 12, 12];
  const outerRing=counts.length-1;
  for (let ring = 0; ring < counts.length; ring++) {
    const count = counts[ring], petals=[];
    for (let k = 0; k < count; k++) {
      const angle = ring===outerRing ? Math.PI/2-k*petalStep-.27 : k/count*Math.PI*2+ring*1.19;
      function point(u, v, closed) {
        const s = u * 2 - 1;
        const theta = angle + v*.46 + s * (Math.PI * 1.72 / count) * Math.sin(v * Math.PI * .62);
        let radius, y;
        if (closed) {
          radius = (.05 + ring * .026 + .24 * Math.sin(v * Math.PI)) * (1 - .91 * Math.pow(v, 5));
          y = 3.35 + v * (2.9 - ring * .06) - .13 * s * s * v;
        } else {
          const reach = .38 + ring * .37;
          // Round the upper edge of each petal into its sides.
          const tipV=v*(1-.22*s*s*Math.pow(v,3));
          radius = .05 + ring * .035 + reach * Math.pow(Math.sin(tipV * Math.PI / 2), 1.18) * (1 - .12 * s * s);
          y = 3.35 + tipV * (2.95 - ring * .15) - (.12 + ring * .035) * s * s * Math.pow(v, 4)
            - ring * .018 * Math.pow(tipV, 7) + .05 * Math.sin(s * Math.PI) * v;
        }
        return new THREE.Vector3(Math.cos(theta) * radius, y, Math.sin(theta) * radius);
      }
      const open = surface(12, 16, (u, v) => point(u, v, false));
      const closed = surface(12, 16, (u, v) => point(u, v, true));
      open.morphAttributes.position = [closed.attributes.position];
      open.morphAttributes.normal = [closed.attributes.normal];
      petals.push(open);
    }
    const petalGeometry=mergeGeometries(petals,ring===outerRing);
    for(const g of petals) g.dispose();
    for(const [geometry,material,order] of [[petalGeometry,ring===outerRing?mats:mats[Math.min(ring,4)],2]]) {
      const mesh=new THREE.Mesh(geometry,material);
      mesh.position.y=-3.35;mesh.renderOrder=order;mesh.updateMorphTargets();
      head.add(mesh);roseMeshes.push({mesh,ring});
    }
  }
  const green = new THREE.MeshBasicMaterial({ map: stemTex, color: '#8ce5b5', transparent: true, alphaTest: .075, side: THREE.DoubleSide, toneMapped: false, fog: false });
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0), new THREE.Vector3(-.14, 1.1, 0),
    new THREE.Vector3(.09, 2.3, 0), new THREE.Vector3(0, 3.52, 0)
  ]);
  const stem = new THREE.TubeGeometry(curve, 30, .19, 12, false);
  const uv = stem.attributes.uv;
  for (let i = 0; i < uv.count; i++) { const x = uv.getX(i); uv.setXY(i, uv.getY(i), x * 1.7); }
  const stemWords = new THREE.Mesh(stem, green); stemWords.renderOrder = 2; group.add(stemWords);
  const growing=[{geometry:stem,base:0,length:3.52,rows:30}];
  for (const [side, height, z] of [[-1, 1.35, -.12], [1, 2.03, .12], [-1, 2.63, .1]]) {
    const leaf = surface(12, 16, (u, v) => {
      const w = (u * 2 - 1) * Math.sin(v * Math.PI) * .34;
      return new THREE.Vector3(side * v * (1.05 + height * .08), height + v * .66 + w, z + Math.sin(v * Math.PI) * .19 + w * .25);
    });
    growing.push({geometry:leaf,base:height,length:.78,rows:16});
    const leafWords=new THREE.Mesh(leaf,green); leafWords.renderOrder=2; group.add(leafWords);
  }
  const floaters = new THREE.Group(); group.add(floaters);
  const floatMats = [];
  for (let i = 0; i < 36; i++) {
    const c = document.createElement('canvas'); c.width = 512; c.height = 96;
    const ctx = c.getContext('2d');
    ctx.shadowColor='#351324';ctx.shadowBlur=7;ctx.fillStyle = '#fff3d4'; ctx.font = 'italic 52px Georgia, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(featured[i % featured.length].text, 256, 48, 495);
    const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.SpriteMaterial({ map, transparent: true, opacity: 0, depthWrite: false, toneMapped: false });
    const sprite = new THREE.Sprite(mat);
    const a = random() * Math.PI * 2, r = 3 + random() * 4;
    sprite.userData.start = new THREE.Vector3(Math.cos(a) * r, 1.3 + random() * 5.5, Math.sin(a) * r);
    sprite.scale.set(1.46, .31, 1); floaters.add(sprite); floatMats.push(mat);
  }
  const bloom={value:0}, gather={value:0};
  let timeline, detail=false;
  function replay(reduced=false, close=false) {
    timeline?.kill();
    detail=close;
    closeView.value=close?1:0;
    bloom.value=reduced?1:0;
    gather.value=reduced?1:0;
    if(!reduced) {
      const duration=close?6.4:2.6;
      timeline=gsap.timeline()
        .to(gather,{value:1,duration,ease:'none'})
        .to(bloom,{value:1,duration:close?7.2:3.3,ease:'sine.inOut'},duration+(close?.65:.1));
    }
    update();
  }
  function update() {
    const progress=gather.value;
    const height=Math.max(0,(progress-.13)*7.95);
    for(const {geometry,base,length,rows} of growing){
      const fraction=THREE.MathUtils.clamp((height-base)/length,0,1);
      geometry.setDrawRange(0,Math.round(rows*fraction)*geometry.index.count/rows);
    }
    reveal.value=THREE.MathUtils.clamp((height-3.35)/2.95,0,1);
    head.visible=reveal.value>0;
    head.rotation.x=detail?.04:.18;
    head.rotation.z=detail?0:-.055;
    for(const {mesh,ring} of roseMeshes){
      const delay=(outerRing-ring)*.065;
      mesh.morphTargetInfluences[0]=1-THREE.MathUtils.smoothstep(bloom.value,delay,delay+.62);
    }
    floaters.visible=progress<1;
    floaters.children.forEach((sprite,i)=>{
      const level=i/(floaters.children.length-1);
      const t=THREE.MathUtils.clamp((progress-.78*level)/.22,0,1);
      sprite.visible=t>0&&t<1;
      if(!sprite.visible) return;
      const angle=i*2.4+t*1.45, radius=.2+(1-t)*(1.9+level*.9);
      sprite.position.set(Math.sin(angle)*radius,.12+level*6.1-.85*(1-t),Math.cos(angle)*radius);
      floatMats[i].opacity=Math.sin(t*Math.PI);
    });
  }
  let lastFront;
  const labels=featured.slice(0,slots);
  function readAt(orbit){
    const front=petalAt(orbit);
    if(lastFront===front) return;
    lastFront=front;
    visiblePetals(orbit).forEach((entry,i)=>{
      if(labels[i]===entry) return;
      labels[i]=entry;
      writePhrase(petalTex[i].image,entry);
      petalTex[i].needsUpdate=true;
    });
  }
  function leaveDetail(){
    readAt(0);
    if(detail) replay(true,false);
  }
  const dayPetals=petalColors.map(c=>new THREE.Color(c));
  const nightPetals=['#f4eaff','#e7caff','#d9aeff','#f4bbff','#ffb4ef'].map(c=>new THREE.Color(c));
  const dayGreen=new THREE.Color('#aaf7c7'), nightGreen=new THREE.Color('#66e4ee');
  function setNight(amount) {
    mats.forEach((mat,i)=>mat.color.copy(dayPetals[Math.min(i,4)]).lerp(nightPetals[Math.min(i,4)],amount));
    green.color.copy(dayGreen).lerp(nightGreen,amount);
  }
  return { group, bloom, gather, readAt, replay, update, setNight, leaveDetail };
}
