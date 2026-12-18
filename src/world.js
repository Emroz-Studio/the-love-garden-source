import * as THREE from 'three';
import { coloredGeometry, segmentPart, addMeadow, addFlowerBeds } from './botany.js';
import { addBlossomTree } from './trees.js';
import { addFireworks } from './fireworks.js';
import { addWaterLilies } from './lilies.js';
import { addUnderstory } from './understory.js';
import { glowTexture } from './rose.js';
import { streamX } from './navigation.js';
import { batchStatic } from './batch.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const standard = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: .78, ...extra });
function object(parent, geometry, material, x = 0, y = 0, z = 0, shadow = false) {
  const m = new THREE.Mesh(geometry, material);
  m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; parent.add(m); return m;
}
function box(parent, mat, x, y, z, a, b, c, shadow = true) {
  return object(parent, new THREE.BoxGeometry(a, b, c), mat, x, y, z, shadow);
}
function sphere(parent, mat, x, y, z, a, b, c, shadow = false) {
  const m = object(parent, new THREE.SphereGeometry(1, 16, 10), mat, x, y, z, shadow);
  m.scale.set(a, b, c); return m;
}
function tube(parent, points, radius, mat, segments = 24, shadow = false) {
  return object(parent, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), segments, radius, 6, false), mat, 0, 0, 0, shadow);
}
function cylinder(parent, mat, x, y, z, top, bottom, h, sides = 12) {
  return object(parent, new THREE.CylinderGeometry(top, bottom, h, sides), mat, x, y, z, true);
}
const pathPoints = [V(-3,0,27),V(-2.8,0,13),V(-3,0,3),V(-2.4,0,-4),V(0,0,-7),V(2,0,-11),V(7,0,-11),V(12,0,-14),V(15,0,-23)];
const pathCurve = new THREE.CatmullRomCurve3(pathPoints);
const pathSamples = pathCurve.getPoints(180);
function pathDistance(x, z) {
  let d = Infinity;
  for (const p of pathSamples) d = Math.min(d, (p.x-x)**2 + (p.z-z)**2);
  return Math.sqrt(d);
}
function isClear(x,z) {
  if ((x+15)**2+(z+8)**2<2.4) return false;
  if ((x+9)**2+(z-2)**2 < 2.1 || (Math.abs(x+8)<2.2 && Math.abs(z+7)<1.8)) return false;
  if (x > 7 && x < 23 && z < -21 && z > -34) return false;
  if (z > -22 && z < 34 && Math.abs(x - streamX(z)) < 2.35) return false;
  if (pathDistance(x,z) < 1.05) return false;
  if ((x+.3)**2 + (z+1.5)**2 < 2.2) return false;
  return true;
}

function groundTexture(random) {
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const ctx = c.getContext('2d'); ctx.fillStyle = '#728b43'; ctx.fillRect(0,0,512,512);
  const colors = ['#607b39','#829a49','#8b9d50','#536e35','#9aa45c','#6a803c'];
  for (let i=0;i<42000;i++) {
    const x=random()*512, y=random()*512;
    ctx.fillStyle=colors[Math.floor(random()*colors.length)];
    ctx.globalAlpha=.18+random()*.55;
    ctx.fillRect(x,y, .5+random()*2.5, .5+random()*3.5);
  }
  ctx.globalAlpha=1;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS=tex.wrapT=THREE.RepeatWrapping;
  tex.repeat.set(19,19); tex.anisotropy=4; return tex;
}
function pathTexture(random) {
  const c=document.createElement('canvas'); c.width=c.height=512;
  const ctx=c.getContext('2d');ctx.fillStyle='#c5a576';ctx.fillRect(0,0,512,512);
  const colors=['#b29168','#e0c497','#cdaa7a','#a98b67','#d6b78a'];
  for(let i=0;i<39000;i++) {
    ctx.globalAlpha=.25+random()*.5;ctx.fillStyle=colors[i%colors.length];
    const x=random()*512,y=random()*512,r=.35+random()*1.7;
    ctx.beginPath();ctx.ellipse(x,y,r*1.5,r,random()*3.14,0,6.28);ctx.fill();
  }
  const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;
  tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.anisotropy=4;return tex;
}
function pathStones(scene,random) {
  const geom=new THREE.IcosahedronGeometry(1,0);
  const m=new THREE.InstancedMesh(geom,standard('#ffffff',{flatShading:true}),540);
  const dummy=new THREE.Object3D(), colors=['#b39b76','#d1b38a','#b6a283','#dbc095'];
  for(let i=0;i<540;i++) {
    const t=random(), p=pathCurve.getPoint(t), d=pathCurve.getTangent(t);
    const side=V(-d.z,0,d.x).normalize();
    const off=(random()<.72 ? (random()<.5?-1:1)*(1.04+random()*.34) : (random()-.5)*2);
    p.addScaledVector(side,off);
    dummy.position.set(p.x,.036,p.z);dummy.rotation.set(0,random()*6.28,0);
    const r=.018+random()*.048;dummy.scale.set(r*1.3,r*.33,r);dummy.updateMatrix();
    m.setMatrixAt(i,dummy.matrix);m.setColorAt(i,new THREE.Color(colors[i%4]));
  }
  scene.add(m);
}
function ribbon(points, width, y, material, scene) {
  const curve = new THREE.CatmullRomCurve3(points);
  const p=[],uv=[],idx=[];
  for (let i=0;i<=180;i++) {
    const t=i/180, c=curve.getPoint(t), d=curve.getTangent(t);
    const side=V(-d.z,0,d.x).normalize();
    const w=width*(1+.04*Math.sin(i*.53));
    for (const s of [-1,1]) {
      const q=c.clone().addScaledVector(side,w*s); p.push(q.x,y,q.z); uv.push(s===-1?0:1,t*18);
    }
    if(i<180) { const a=i*2; idx.push(a,a+1,a+2,a+1,a+3,a+2); }
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2)); g.setIndex(idx); g.computeVertexNormals();
  return object(scene,g,material);
}

const skyVertex = `
varying vec3 vWorld;
void main() {
  vec4 p = modelMatrix * vec4(position, 1.0);
  vWorld = p.xyz;
  gl_Position = projectionMatrix * viewMatrix * p;
}`;
const skyFragment = `
uniform float phase;
uniform vec3 sunDir;
uniform vec3 moonDir;
varying vec3 vWorld;
float hash(vec2 p) { return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float noise(vec2 p) {
  vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.0),f.x),f.y);
}
float fbm(vec2 p) {
  return .53*noise(p)+.27*noise(p*2.02)+.13*noise(p*4.03)+.07*noise(p*8.1);
}
void main() {
  vec3 d=normalize(vWorld-cameraPosition);
  float dusk=sin(phase*3.14159);
  float night=smoothstep(.57,1.0,phase);
  vec3 horizon=mix(mix(vec3(.96,.72,.47),vec3(1.,.32,.13),dusk),vec3(.035,.055,.14),night);
  vec3 zenith=mix(mix(vec3(.12,.43,.75),vec3(.30,.18,.39),dusk),vec3(.006,.012,.052),night);
  vec3 col=mix(horizon,zenith,pow(clamp(d.y*3.4,0.,1.),.62));
  float sd=max(dot(d,sunDir),0.);
  col+=vec3(1.,.55,.22)*pow(sd,34.)*(1.-night)*.42;
  col+=vec3(1.,.79,.46)*pow(sd,450.)*(1.-night)*.48;
  col=mix(col,vec3(1.,.88,.60),smoothstep(.99928,.99948,sd)*(1.-night));
  float md=max(dot(d,moonDir),0.);
  col+=vec3(.37,.54,1.)*pow(md,90.)*night*.25;
  float craters= .85+.15*noise(d.xy*180.);
  col=mix(col,vec3(.78,.86,1.)*craters,smoothstep(.99938,.99955,md)*night);
  if(d.y>0.03) {
    vec2 q=d.xz/max(d.y+.14,.12)*2.3;
    float clouds=smoothstep(.52,.79,fbm(q*vec2(.7,2.4)));
    col=mix(col,mix(vec3(1.,.83,.67),vec3(.10,.13,.25),night),clouds*.28);
    vec2 uv=vec2(atan(d.z,d.x),asin(d.y))*330.;
    vec2 cell=floor(uv), f=fract(uv)-.5;
    float h=hash(cell);
    float star=(1.-smoothstep(.035,.14,length(f)))*step(.992,h);
    col+=vec3(.8,.89,1.)*star*night*1.8;
  }
  gl_FragColor=vec4(col,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

function addSky(scene) {
  const uniforms={phase:{value:0},sunDir:{value:V(-.4,.7,-1).normalize()},moonDir:{value:V(-.4,.5,-1).normalize()}};
  const mat=new THREE.ShaderMaterial({uniforms,vertexShader:skyVertex,fragmentShader:skyFragment,side:THREE.BackSide,depthWrite:false,toneMapped:false});
  const sky=object(scene,new THREE.SphereGeometry(220,48,24),mat); sky.frustumCulled=false; sky.renderOrder=-10;
  return uniforms;
}
function addHills(scene,random) {
  const positions=[],colors=[],indices=[];
  const low=new THREE.Color('#698663'), high=new THREE.Color('#748b79');
  const count=240, rings=12;
  for(let j=0;j<=rings;j++) {
    const u=j/rings, radius=48+u*58;
    for(let i=0;i<=count;i++) {
      const a=i/count*Math.PI*2;
      const ridge=6+2.3*Math.sin(a*5+.7)+1.5*Math.sin(a*11)+.75*Math.sin(a*23+.2)+.35*Math.sin(a*47);
      const y=-1+Math.pow(Math.sin(u*Math.PI),1.4)*ridge*(.88+.22*Math.sin(a*8+u*9));
      positions.push(Math.sin(a)*radius,y,Math.cos(a)*radius);
      const c=low.clone().lerp(high,Math.max(0,y/12)).multiplyScalar(.94+random()*.06);
      colors.push(c.r,c.g,c.b);
      if(i<count&&j<rings){const n=j*(count+1)+i;indices.push(n,n+count+1,n+1,n+1,n+count+1,n+count+2);}
    }
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));g.setIndex(indices);g.computeVertexNormals();
  object(scene,g,new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,side:THREE.DoubleSide}));
}

const waterVertex = `
varying vec3 p;
void main(){vec4 w=modelMatrix*vec4(position,1.);p=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
const waterFragment = `
uniform float t;
uniform float phase;
varying vec3 p;
float hash21(vec2 q) {
  q=fract(q*vec2(123.34,456.21));
  q+=dot(q,q+45.32);
  return fract(q.x*q.y);
}
float noise21(vec2 q) {
  vec2 i=floor(q), f=fract(q);
  f=f*f*(3.-2.*f);
  return mix(mix(hash21(i),hash21(i+vec2(1.,0.)),f.x),
             mix(hash21(i+vec2(0.,1.)),hash21(i+1.),f.x),f.y);
}
void main(){
  vec2 q=p.xz;
  float broad=noise21(q*vec2(.75,1.4)+vec2(t*.035,0.));
  float ripple=noise21(q*vec2(2.2,8.5)+vec2(t*.10,t*.20)+broad*.8);
  float fine=noise21(q*vec2(5.5,19.)+vec2(-t*.12,t*.27));
  float height=broad*.52+ripple*.35+fine*.13;
  vec3 view=normalize(cameraPosition-p);
  float fres=pow(1.-clamp(view.y,0.,1.),3.);
  float night=smoothstep(.55,1.,phase);
  float dusk=sin(phase*3.14159);
  vec3 day=mix(vec3(.055,.23,.19),vec3(.18,.42,.35),height);
  vec3 evening=mix(vec3(.19,.12,.18),vec3(.47,.27,.21),height);
  vec3 dark=mix(vec3(.014,.047,.081),vec3(.04,.12,.17),height);
  vec3 col=mix(mix(day,evening,dusk*.75),dark,night);
  vec3 skyTint=mix(vec3(.43,.64,.63),vec3(.18,.23,.42),night);
  col=mix(col,skyTint,fres*.26);
  float glint=smoothstep(.72,.92,ripple*.7+fine*.3);
  col+=mix(vec3(.45,.53,.38),vec3(.34,.40,.68),night)*glint*(.14+fres*.44);
  gl_FragColor=vec4(col,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
function addWater(scene) {
  const pts=[];
  for(let z=34;z>=-22;z-=2) pts.push(V(streamX(z),0,z));
  ribbon(pts,2.52,.018,standard('#9c9762',{side:THREE.DoubleSide}),scene);
  const uniforms={t:{value:0},phase:{value:0}};
  const mat=new THREE.ShaderMaterial({uniforms,vertexShader:waterVertex,fragmentShader:waterFragment,side:THREE.DoubleSide});
  ribbon(pts,2.16,.035,mat,scene);
  return uniforms;
}
function addBridge(scene) {
  const group=new THREE.Group();scene.add(group);
  const stone=standard('#d9bf98'), light=standard('#f0d6b0'), gold=standard('#b39159',{metalness:.3});
  const z=-11, x0=1.1, x1=11.2, n=24;
  const height=x=>.23+1.2*Math.sin(Math.PI*(x-x0)/(x1-x0));
  for(let i=0;i<n;i++) {
    const x=x0+(i+.5)/n*(x1-x0), h=height(x), dx=(x1-x0)/n;
    const slab=box(group, i%4===0?light:stone,x,h-.12,z,dx+.018,.24,2.65);
    slab.rotation.z=Math.atan(1.2*Math.PI/(x1-x0)*Math.cos(Math.PI*(x-x0)/(x1-x0)));
    for(const side of [-1,1]) {
      const zz=z+side*1.29;
      box(group,stone,x,h-.31,zz,dx+.02,.38,.23);
      if(i%3===0) {
        cylinder(group,light,x,h+.35,zz,.07,.085,.72,8);
        sphere(group,gold,x,h+.74,zz,.095,.095,.095);
      }
    }
  }
  for(const side of [-1,1]) {
    const pts=[];
    for(let i=0;i<=12;i++){const x=x0+(x1-x0)*i/12;pts.push(V(x,height(x)+.71,z+side*1.29));}
    tube(group,pts,.072,light,36,true);
  }
  batchStatic(group);
  return (x,z)=> x>=x0&&x<=x1&&Math.abs(z+11)<1.3 ? height(x) : 0;
}

function archPath(x,y,z,w,h) {
  return [V(x-w/2,y,z),V(x-w/2,y+h*.56,z),V(x-w*.42,y+h*.84,z),V(x,y+h,z),
    V(x+w*.42,y+h*.84,z),V(x+w/2,y+h*.56,z),V(x+w/2,y,z)];
}
function stainedGlassTexture() {
  const c=document.createElement('canvas');c.width=256;c.height=512;
  const ctx=c.getContext('2d');
  const grad=ctx.createLinearGradient(0,0,256,512);
  grad.addColorStop(0,'#e4ad78');grad.addColorStop(.5,'#9c788a');grad.addColorStop(1,'#658f9c');
  ctx.fillStyle=grad;ctx.fillRect(0,0,256,512);
  const colors=['#d5a079','#ab7985','#8e899e','#6c9b9d','#e0bd88'];
  for(let y=-24;y<540;y+=28) for(let x=-24;x<290;x+=28) {
    ctx.fillStyle=colors[Math.abs(Math.floor(x/28)+Math.floor(y/28)*3)%colors.length];
    ctx.globalAlpha=.65;ctx.beginPath();ctx.moveTo(x,y-14);ctx.lineTo(x+14,y);ctx.lineTo(x,y+14);ctx.lineTo(x-14,y);ctx.closePath();ctx.fill();
    ctx.globalAlpha=1;ctx.strokeStyle='#625247';ctx.lineWidth=2;ctx.stroke();
  }
  ctx.save();ctx.translate(128,220);
  for(let i=0;i<8;i++) {
    ctx.save();ctx.rotate(i*Math.PI/4);
    ctx.fillStyle=i%2?'#d794a4':'#f3bb9f';ctx.strokeStyle='#73584b';ctx.lineWidth=3;
    ctx.beginPath();ctx.ellipse(0,-39,14,30,0,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.restore();
  }
  ctx.fillStyle='#f5d58d';ctx.beginPath();ctx.arc(0,0,15,0,Math.PI*2);ctx.fill();
  ctx.restore();
  const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;return tex;
}
function archWindow(scene,x,y,z,w,h,frame,glass) {
  const shape=new THREE.Shape();
  shape.moveTo(-w/2,0); shape.lineTo(-w/2,h*.57);
  shape.quadraticCurveTo(-w/2,h*.88,0,h); shape.quadraticCurveTo(w/2,h*.88,w/2,h*.57);
  shape.lineTo(w/2,0); shape.closePath();
  const pane=new THREE.ShapeGeometry(shape);
  const pos=pane.attributes.position, uv=pane.attributes.uv;
  for(let i=0;i<uv.count;i++) uv.setXY(i,(pos.getX(i)+w/2)/w,pos.getY(i)/h);
  object(scene,pane,glass,x,y,z);
  tube(scene,archPath(x,y,z+.035,w,h),.075,frame,20);
  box(scene,frame,x,y+.03,z+.05,w+.13,.09,.13,false);
  box(scene,frame,x,y+h*.45,z+.06,.045,h*.85,.08,false);
}
function addPalace(scene) {
  const group=new THREE.Group(); scene.add(group);
  const wall=standard('#e4cbaa'), trim=standard('#f5dfbb'), gold=standard('#c5a15c',{metalness:.45,roughness:.37});
  const roof=standard('#598b86',{metalness:.28,roughness:.44});
  const dark=standard('#515e54'), glass=standard('#dcae6a',{emissive:'#ffb957',emissiveIntensity:.4,side:THREE.DoubleSide});
  const x=15,z=-27;
  box(group,trim,x,.16,z,13,.32,9);
  box(group,wall,x,.38,z,11.8,.18,7.8);
  // Open central doorway and a room behind the colonnade.
  box(group,wall,x,2.6,z-3.55,11.4,4.5,.35);
  box(group,wall,x-5.5,2.6,z, .4,4.5,7.2);
  box(group,wall,x+5.5,2.6,z, .4,4.5,7.2);
  box(group,wall,x-3.35,2.6,z+3.15,4.25,4.5,.35);
  box(group,wall,x+3.35,2.6,z+3.15,4.25,4.5,.35);
  box(group,trim,x,4.63,z+3.15,2.6,.5,.35);
  box(group,trim,x,4.95,z,12.1,.28,8);
  box(group,roof,x,5.15,z,11.5,.19,7.7);
  for(const xx of [-4.25,-2.55,2.55,4.25]) archWindow(group,x+xx,1.25,z+3.36,1.08,2.72,gold,glass);
  for(const xx of [-5.45,-1.45,1.45,5.45]) {
    cylinder(group,trim,x+xx,2.55,z+3.9,.18,.23,4.1,12);
    cylinder(group,gold,x+xx,.57,z+3.9,.29,.31,.15);
    cylinder(group,trim,x+xx,4.54,z+3.9,.31,.25,.22);
  }
  tube(group,archPath(x,.47,z+3.43,2.4,3.95),.14,trim);
  // Broad steps lead to the entrance.
  for(let i=0;i<3;i++) box(group,trim,x,.08+i*.095,z+5.1-i*.39,4.7-i*.23,.16,1.05);
  cylinder(group,trim,x,5.43,z,2.2,2.4,.56,24);
  const dome=object(group,new THREE.SphereGeometry(2.23,32,16,0,Math.PI*2,0,Math.PI/2),roof,x,5.68,z,true);
  dome.scale.y=1.07;
  cylinder(group,gold,x,8.1,z,.12,.34,.52);
  sphere(group,gold,x,8.46,z,.19,.22,.19);
  cylinder(group,gold,x,8.83,z,0,.055,.52);
  for(const dx of [-5.25,5.25]) {
    cylinder(group,wall,x+dx,5.53,z-1.1,.79,.87,1.25,16);
    cylinder(group,trim,x+dx,6.15,z-1.1,.91,.91,.16,16);
    object(group,new THREE.SphereGeometry(.88,20,10,0,Math.PI*2,0,Math.PI/2),roof,x+dx,6.2,z-1.1,true);
    cylinder(group,gold,x+dx,7.17,z-1.1,.02,.08,.45);
  }
  // The room has a tiled floor, illuminated arches and a suspended brass lantern.
  const tiles=new THREE.InstancedMesh(new THREE.BoxGeometry(.68,.018,.68),standard('#ffffff'),15*10);
  const tile=new THREE.Object3D();
  let ti=0;
  for(let ix=0;ix<15;ix++) for(let iz=0;iz<10;iz++) {
    tile.position.set(x-4.76+ix*.68,.479,z-3.06+iz*.68);
    tile.updateMatrix(); tiles.setMatrixAt(ti,tile.matrix);
    tiles.setColorAt(ti++,new THREE.Color((ix+iz)%2?'#d6b88d':'#ead3ac'));
  }
  tiles.receiveShadow=true; group.add(tiles);
  const stainedMap=stainedGlassTexture();
  const stained=standard('#ffffff',{map:stainedMap,emissiveMap:stainedMap,emissive:'#ffd7a0',emissiveIntensity:.8,side:THREE.DoubleSide});
  for(const dx of [-4.1,-2.05,0,2.05,4.1]) {
    archWindow(group,x+dx,1.03,z-3.34,1.46,3.38,gold,stained);
    box(group,trim,x+dx,.81,z-3.30,1.78,.17,.18);
  }
  for(const sx of [-1,1]) {
    for(const dz of [-2,0,2]) {
      cylinder(group,trim,x+sx*5.05,2.65,z+dz,.115,.14,4.1,10);
      cylinder(group,gold,x+sx*5.05,.63,z+dz,.2,.21,.16,10);
    }
    box(group,gold,x+sx*5.12,4.48,z,.11,.13,6.6);
  }
  for(const dz of [-1.9,1.5]) {
    cylinder(group,gold,x,4.45,z+dz,.028,.028,.83,8);
    const ring=object(group,new THREE.TorusGeometry(.46,.045,8,24),gold,x,3.99,z+dz);
    ring.rotation.x=Math.PI/2;
    for(let j=0;j<6;j++) {
      const a=j*Math.PI/3;
      sphere(group,stained,x+Math.cos(a)*.39,3.87,z+dz+Math.sin(a)*.39,.09,.16,.09);
    }
  }
  // Fine ribs follow the main dome.
  for(let j=0;j<12;j++) {
    const a=j*Math.PI/6, pts=[];
    for(let k=0;k<=10;k++) {
      const t=k/10*Math.PI/2, r=2.24*Math.cos(t);
      pts.push(V(x+r*Math.cos(a),5.69+2.40*Math.sin(t),z+r*Math.sin(a)));
    }
    tube(group,pts,.026,gold,18);
  }
  box(group,gold,x,4.81,z+4.01,12.0,.07,.12);
  const lamp=new THREE.PointLight('#ffd18a',14,10,2); lamp.position.set(x,2.7,z+1); group.add(lamp);
  batchStatic(group);
  return group;
}

function addGardenLife(scene,random) {
  const glow=glowTexture(), gold='#ffe087';
  const flies=[], butterflies=[];
  for(let i=0;i<95;i++) {
    const x=(random()-.5)*40,z=20-random()*49;
    if(x>9 && x<21 && z < -21) continue;
    flies.push({x,z,y:.35+random()*2.1,seed:random()*30});
  }
  const flyGeometry=new THREE.BufferGeometry();
  const flyPositions=new Float32Array(flies.length*3), flyColors=new Float32Array(flies.length*3);
  flyGeometry.setAttribute('position',new THREE.BufferAttribute(flyPositions,3));
  flyGeometry.setAttribute('color',new THREE.BufferAttribute(flyColors,3));
  const flyMat=new THREE.PointsMaterial({map:glow,color:'#ffe6a0',size:.65,vertexColors:true,
    transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false});
  const flyGlow=new THREE.Points(flyGeometry,flyMat);flyGlow.frustumCulled=false;scene.add(flyGlow);
  const cores=new THREE.InstancedMesh(new THREE.SphereGeometry(1,6,4),
    new THREE.MeshBasicMaterial({color:'#ffe6a0',toneMapped:false}),flies.length);
  cores.frustumCulled=false; scene.add(cores);
  const trailGeometry=new THREE.BufferGeometry();
  const trailPositions=new Float32Array(flies.length*4*2*3);
  trailGeometry.setAttribute('position',new THREE.BufferAttribute(trailPositions,3));
  const trailMat=new THREE.LineBasicMaterial({color:'#ffcf77',transparent:true,opacity:0,
    blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false});
  const trails=new THREE.LineSegments(trailGeometry,trailMat);trails.frustumCulled=false;scene.add(trails);
  const coreTransform=new THREE.Object3D();
  const glows=[];
  for(let i=0;i<130;i++) {
    const x=(random()-.5)*34,z=19-random()*42;
    if(isClear(x,z)) glows.push({position:V(x,.55+random()*.32,z),color:new THREE.Color(i%2?'#e976ff':'#67dfff')});
  }
  const glowGeometry=new THREE.BufferGeometry();
  const glowPositions=new Float32Array(glows.length*3), glowColors=new Float32Array(glows.length*3);
  glows.forEach((g,i)=>g.position.toArray(glowPositions,i*3));
  glowGeometry.setAttribute('position',new THREE.BufferAttribute(glowPositions,3));
  glowGeometry.setAttribute('color',new THREE.BufferAttribute(glowColors,3));
  const glowMat=new THREE.PointsMaterial({map:glow,size:.95,vertexColors:true,transparent:true,
    blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false});
  const flowerGlow=new THREE.Points(glowGeometry,glowMat);flowerGlow.frustumCulled=false;scene.add(flowerGlow);
  const wingShape=new THREE.Shape();
  wingShape.moveTo(0,0); wingShape.bezierCurveTo(.11,.19,.36,.32,.42,.24);
  wingShape.bezierCurveTo(.49,.12,.25,.015,.09,-.015);
  wingShape.bezierCurveTo(.31,-.04,.29,-.22,.17,-.20);
  wingShape.quadraticCurveTo(.05,-.14,0,0);
  const wingGeo=new THREE.ShapeGeometry(wingShape,12);
  const wingMats=[standard('#f4a74f',{side:THREE.DoubleSide}),standard('#ad86f2',{side:THREE.DoubleSide}),standard('#f58caa',{side:THREE.DoubleSide})];
  const body=standard('#4f3b2a');
  for(let i=0;i<12;i++) {
    const g=new THREE.Group(), wings=[];
    sphere(g,body,0,0,0,.035,.035,.14);
    for(const side of [-1,1]) {
      const w=object(g,wingGeo,wingMats[i%3]); w.rotation.x=-Math.PI/2; w.scale.x=side; wings.push(w);
    }
    scene.add(g); butterflies.push({g,wings,x:(random()-.5)*31,z:13-random()*35,y:1.2+random()*2,seed:random()*20});
  }
  const rabbit=new THREE.Group(), fur=standard('#c39b71'), light=standard('#e8c8a3'), ear=standard('#c48983'), eye=standard('#241b16');
  sphere(rabbit,fur,0,.27,0,.28,.25,.40,true);
  sphere(rabbit,light,0,.39,-.30,.23,.22,.23,true);
  sphere(rabbit,light,0,.29,.34,.13,.13,.13);
  for(const side of [-1,1]) {
    const e=sphere(rabbit,fur,side*.105,.70,-.31,.075,.25,.085); e.rotation.z=-side*.16;
    sphere(rabbit,ear,side*.105,.72,-.38,.043,.18,.025);
    sphere(rabbit,eye,side*.16,.44,-.46,.035,.04,.035);
    sphere(rabbit,fur,side*.18,.11,.19,.15,.11,.24);
  }
  rabbit.position.set(-6,0,5); scene.add(rabbit);
  const followerLight=new THREE.PointLight('#ffc76e',0,5,2); scene.add(followerLight);
  return { update(t,night,character,focusPoint) {
    flies.forEach(({x,z,y,seed},i)=>{
      const p=V(x+Math.sin(t*.7+seed)*1.1,y+Math.sin(t*1.4+seed)*.25,z+Math.cos(t*.6+seed)*1.1);
      const nearPointer=focusPoint ? Math.max(0,1-p.distanceTo(focusPoint)/5) : 0;
      if (focusPoint) p.lerp(focusPoint, nearPointer*.12);
      const pulse=.35+.65*Math.pow(Math.sin(t*2+seed)*.5+.5,2);
      p.toArray(flyPositions,i*3);
      const brightness=night*pulse*(1+nearPointer*.6);
      flyColors[i*3]=brightness;flyColors[i*3+1]=brightness;flyColors[i*3+2]=brightness;
      coreTransform.position.copy(p);coreTransform.scale.setScalar(Math.max(.00001,night*pulse*.043));
      coreTransform.updateMatrix();cores.setMatrixAt(i,coreTransform.matrix);
      for(let k=0;k<4;k++) {
        for(let end=0;end<2;end++) {
          const dt=(k+end)*.035, tt=t-dt, off=((i*4+k)*2+end)*3;
          trailPositions[off]=x+Math.sin(tt*.7+seed)*1.1;
          trailPositions[off+1]=y+Math.sin(tt*1.4+seed)*.25;
          trailPositions[off+2]=z+Math.cos(tt*.6+seed)*1.1;
        }
      }
    });
    cores.visible=night>.01;trails.visible=night>.01;followerLight.visible=night>.01;
    flyGlow.visible=night>.01;flowerGlow.visible=night>.01;
    flyGeometry.attributes.position.needsUpdate=true;flyGeometry.attributes.color.needsUpdate=true;
    cores.instanceMatrix.needsUpdate=true;
    trailGeometry.attributes.position.needsUpdate=true;trailMat.opacity=night*.38;
    glows.forEach((g,i)=>{
      const d=Math.min(g.position.distanceTo(character.position),focusPoint ? g.position.distanceTo(focusPoint) : Infinity);
      const strength=night*(.22+Math.max(0,1-d/4)*.9)*(.8+.2*Math.sin(t*1.5+i));
      glowColors[i*3]=g.color.r*strength;glowColors[i*3+1]=g.color.g*strength;glowColors[i*3+2]=g.color.b*strength;
    });
    glowGeometry.attributes.color.needsUpdate=true;
    butterflies.forEach(({g,wings,x,z,y,seed})=>{
      g.position.set(x+Math.sin(t*.56+seed)*1.5,y+Math.sin(t*1.3+seed)*.27,z+Math.cos(t*.47+seed)*1.2);
      g.rotation.y=t*.45+seed;
      const f=Math.sin(t*13+seed)*.65;
      wings[0].rotation.z=f; wings[1].rotation.z=-f;
    });
    rabbit.position.x=-6+Math.sin(t*.37)*1.5;
    rabbit.position.z=5+Math.cos(t*.37)*1.1;
    rabbit.position.y=Math.abs(Math.sin(t*3.2))*.055;
    rabbit.rotation.y=-t*.37;
    followerLight.position.copy(focusPoint || character.position).add(V(0,1.4,0));
    followerLight.intensity=night*3.2;
  }};
}

function addNightMessage(scene) {
  const canvas=document.createElement('canvas'); canvas.width=500; canvas.height=140;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#fff'; ctx.font='italic 94px Georgia, serif'; ctx.textAlign='center'; ctx.textBaseline='middle';
  ctx.fillText('For you',250,70);
  const data=ctx.getImageData(0,0,500,140).data, points=[];
  for(let y=0;y<140;y+=6) for(let x=0;x<500;x+=6) {
    if(data[(y*500+x)*4+3]>100) points.push(16+(x-250)*.023,11.7+(70-y)*.023,-25);
  }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
  const dot=document.createElement('canvas');dot.width=dot.height=64;
  const dctx=dot.getContext('2d'), gradient=dctx.createRadialGradient(32,32,0,32,32,32);
  gradient.addColorStop(0,'white');gradient.addColorStop(.34,'white');gradient.addColorStop(1,'rgba(255,255,255,0)');
  dctx.fillStyle=gradient;dctx.fillRect(0,0,64,64);
  const mat=new THREE.PointsMaterial({color:'#ffd275',size:.13,map:new THREE.CanvasTexture(dot),transparent:true,
    opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,fog:false,toneMapped:false});
  scene.add(new THREE.Points(g,mat));
  const halo=mat.clone();halo.size=.42;halo.opacity=0;
  scene.add(new THREE.Points(g,halo));
  return {mat,halo};
}
export function createWorld(scene,random,time,lowPower=false) {
  const sky=addSky(scene);
  const fireworks=addFireworks(scene,random,window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  scene.fog=new THREE.FogExp2('#c4d7b6',.012);
  const hemisphere=new THREE.HemisphereLight('#fff0ce','#759a77',2.05); scene.add(hemisphere);
  const sun=new THREE.DirectionalLight('#ffe0a2',2.6);
  sun.position.set(-18,28,-26); sun.castShadow=true;
  sun.shadow.mapSize.set(1024,1024);
  Object.assign(sun.shadow.camera,{left:-30,right:30,top:30,bottom:-30,near:1,far:100});
  sun.shadow.bias=-.0005; sun.shadow.normalBias=.055; scene.add(sun);
  const fill=new THREE.DirectionalLight('#adcffa',.55); fill.position.set(15,12,10); scene.add(fill);
  const ground=object(scene,new THREE.PlaneGeometry(260,260),standard('#ffffff',{map:groundTexture(random),roughness:1}),0,0,0);
  ground.rotation.x=-Math.PI/2;
  const pathMat=standard('#ffffff',{map:pathTexture(random),side:THREE.DoubleSide,roughness:1});
  ribbon(pathPoints,1.12,.024,pathMat,scene); pathStones(scene,random);
  addHills(scene,random);
  const water=addWater(scene), bridgeHeight=addBridge(scene);
  addPalace(scene);
  const lilies=addWaterLilies(scene,random,time,streamX);
  const trees=[], plantNight={value:0};
  for(const [x,z,s,c] of [
    [-18,0,1.9,'#efa7bd'],[-17,-17,2.1,'#e5a1ba'],[26,-8,1.8,'#c2a5e6'],
    [-24,15,1.6,'#e8a4b2'],[28,-28,1.8,'#e5a7c7'],[-14,-32,1.8,'#e5a1ba'],
    [29,-34,1.6,'#e7b0ca']
  ]) trees.push(addBlossomTree(scene,x,z,s,random,c));
  // Two warm uplights follow the nearest trees as the visitor explores.
  const treeLights=[new THREE.PointLight('#ffbc76',0,20,2),new THREE.PointLight('#ff92a9',0,18,2)];
  treeLights.forEach(light=>scene.add(light));
  addMeadow(scene,isClear,random,time,lowPower,plantNight);
  addUnderstory(scene,isClear,random,time,streamX,lowPower);
  const bedMaterial=addFlowerBeds(scene,isClear,random,time);
  const life=addGardenLife(scene,random), message=addNightMessage(scene);
  if(lowPower) {
    const shade=new THREE.MeshBasicMaterial({map:glowTexture(),color:'#263719',transparent:true,opacity:.55,depthWrite:false});
    for(const [x,z,s] of [[-18,0,1.9],[-17,-17,2.1],[26,-8,1.8],[-24,15,1.6],[28,-28,1.8],[-14,-32,1.8],[29,-34,1.6],[15,-27,3]]) {
      const patch=object(scene,new THREE.PlaneGeometry(s*4,s*4),shade,x,.04,z);
      patch.rotation.x=-Math.PI/2;
    }
  }
  const dayFog=new THREE.Color('#c4d7b6'), duskFog=new THREE.Color('#e4ad8a'), nightFog=new THREE.Color('#27385b');
  const dayLight=new THREE.Color('#ffe0a2'), duskLight=new THREE.Color('#ff9866'), nightLight=new THREE.Color('#a1baff');
  const dayHemi=new THREE.Color('#fff0ce'), nightHemi=new THREE.Color('#8294d9');
  const sunDir=V(0,0,0);
  function update(t,phase,character,focusPoint) {
    const dusk=Math.sin(phase*Math.PI), night=THREE.MathUtils.smoothstep(phase,.53,1);
    plantNight.value=night;
    sky.phase.value=phase;
    sunDir.set(-.49,.29-phase*.67,-1).normalize(); sky.sunDir.value.copy(sunDir);
    sky.moonDir.value.set(-.43,.28,-1).normalize();
    sun.position.copy(sunDir).multiplyScalar(40);
    sun.color.copy(dayLight).lerp(duskLight,dusk*.85).lerp(nightLight,night);
    sun.intensity=2.6*(1-night*.77)+dusk*.1;
    hemisphere.color.copy(dayHemi).lerp(nightHemi,night);
    hemisphere.intensity=2.05-night*.98;
    fill.intensity=.55+night*.22;
    scene.fog.color.copy(dayFog).lerp(duskFog,dusk*.8).lerp(nightFog,night);
    scene.fog.density=.012+night*.004;
    water.t.value=t; water.phase.value=phase;
    life.update(t,night,character,focusPoint);
    lilies.update(night,t);
    fireworks.update(t,night);
    trees.forEach(tree=>tree.update(night));
    const nearest=trees.slice().sort((a,b)=>a.position.distanceToSquared(character.position)-b.position.distanceToSquared(character.position));
    treeLights.forEach((light,i)=>{
      const p=nearest[i].position;
      light.position.set(p.x+1.15,1.35,p.z+.8);
      light.intensity=night*(i===0?150:110);
    });
    bedMaterial.color.setRGB(1-night*.12,1-night*.2,1);

    message.mat.opacity=night;message.halo.opacity=night*.24;
    return night;
  }
  return { update, bridgeHeight, lilies, fireworks };
}
