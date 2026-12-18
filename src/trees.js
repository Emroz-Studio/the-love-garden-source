import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { seededRandom } from './botany.js';

const V=(x,y,z)=>new THREE.Vector3(x,y,z), TAU=Math.PI*2;
const foliageMaps=new Map();
let barkMap, haloMap;
function canvasTexture(canvas) {
  const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;return tex;
}
function barkTexture() {
  if(barkMap) return barkMap;
  const c=document.createElement('canvas');c.width=512;c.height=256;
  const ctx=c.getContext('2d'),r=seededRandom(573);
  ctx.fillStyle='#795744';ctx.fillRect(0,0,512,256);
  for(let i=0;i<1200;i++){
    const y=r()*256,x=r()*560-40,len=12+r()*130;
    ctx.strokeStyle=['#4b342c','#604438','#99765a','#ad8666'][i%4];
    ctx.globalAlpha=.18+r()*.43;ctx.lineWidth=.4+r()*2.3;
    ctx.beginPath();ctx.moveTo(x,y);ctx.bezierCurveTo(x+len*.3,y-2,x+len*.7,y+3,x+len,y+(r()-.5)*4);ctx.stroke();
  }
  barkMap=canvasTexture(c);barkMap.wrapS=barkMap.wrapT=THREE.RepeatWrapping;return barkMap;
}
function foliageTexture(tint) {
  if(foliageMaps.has(tint)) return foliageMaps.get(tint);
  const c=document.createElement('canvas');c.width=c.height=512;
  const ctx=c.getContext('2d'),r=seededRandom(783+tint.charCodeAt(2));
  // Overlapping, individually shaded leaf sprays leave small gaps around the silhouette.
  for(let i=0;i<95;i++){
    const a=r()*TAU,rad=Math.sqrt(r()),x=256+Math.cos(a)*rad*205,y=256+Math.sin(a)*rad*173;
    ctx.save();ctx.translate(x,y);ctx.rotate(r()*TAU);
    for(let j=0;j<5;j++){
      const side=j%2?1:-1,px=j*6,py=side*(4+j*1.1);
      ctx.save();ctx.translate(px,py);ctx.rotate(side*.65);
      const g=ctx.createLinearGradient(0,-5,0,5);
      g.addColorStop(0,'#a1af69');g.addColorStop(.5,['#63834b','#779457','#53764a'][i%3]);g.addColorStop(1,'#385c3b');
      ctx.fillStyle=g;ctx.beginPath();ctx.ellipse(0,0,10+r()*6,3.5+r()*2,0,0,TAU);ctx.fill();
      ctx.strokeStyle='#a6ad70';ctx.globalAlpha=.45;ctx.lineWidth=.6;ctx.beginPath();ctx.moveTo(-8,0);ctx.lineTo(9,0);ctx.stroke();ctx.restore();
    }
    ctx.restore();
  }
  for(let i=0;i<120;i++){
    const a=r()*TAU,rad=Math.sqrt(r()),x=256+Math.cos(a)*rad*203,y=256+Math.sin(a)*rad*170;
    const size=3.5+r()*5.5;
    ctx.save();ctx.translate(x,y);ctx.rotate(r()*TAU);
    for(let j=0;j<5;j++){
      const b=TAU*j/5,px=Math.cos(b)*size*.65,py=Math.sin(b)*size*.65;
      ctx.fillStyle=i%3===0?'#fce1d5':tint;
      ctx.beginPath();ctx.ellipse(px,py,size*.59,size*.43,b,0,TAU);ctx.fill();
    }
    ctx.fillStyle='#f2c578';ctx.beginPath();ctx.arc(0,0,size*.23,0,TAU);ctx.fill();ctx.restore();
  }
  const tex=canvasTexture(c);foliageMaps.set(tint,tex);return tex;
}
// A dense leaf-and-blossom surface for the rounded interior of each canopy.
function canopyTexture(tint) {
  const key='canopy:'+tint;
  if(foliageMaps.has(key)) return foliageMaps.get(key);
  const c=document.createElement('canvas');c.width=512;c.height=256;
  const ctx=c.getContext('2d'),r=seededRandom(994+tint.charCodeAt(2));
  ctx.fillStyle='#355b39';ctx.fillRect(0,0,512,256);
  for(let i=0;i<6700;i++){
    const x=r()*512,y=r()*256,a=r()*TAU,w=2+r()*5,h=1+r()*2.1;
    ctx.save();ctx.translate(x,y);ctx.rotate(a);
    ctx.fillStyle=['#476f40','#608348','#72944e','#86a35a','#536f3c'][i%5];
    ctx.beginPath();ctx.ellipse(0,0,w,h,0,0,TAU);ctx.fill();ctx.restore();
  }
  for(let i=0;i<430;i++){
    const x=r()*512,y=r()*256,s=2+r()*3.2;
    ctx.save();ctx.translate(x,y);ctx.rotate(r()*TAU);
    for(let j=0;j<5;j++){
      const a=TAU*j/5;
      ctx.fillStyle=i%3===0?'#f9cbd7':tint;
      ctx.beginPath();ctx.ellipse(Math.cos(a)*s*.65,Math.sin(a)*s*.65,s*.65,s*.47,a,0,TAU);ctx.fill();
    }
    ctx.fillStyle='#f8c777';ctx.beginPath();ctx.arc(0,0,s*.21,0,TAU);ctx.fill();ctx.restore();
  }
  const tex=canvasTexture(c);tex.wrapS=THREE.RepeatWrapping;foliageMaps.set(key,tex);return tex;
}

function canopyEmission(tint) {
  const key='emission:'+tint;
  if(foliageMaps.has(key)) return foliageMaps.get(key);
  const c=document.createElement('canvas');c.width=512;c.height=256;
  const ctx=c.getContext('2d'),r=seededRandom(994+tint.charCodeAt(2));
  ctx.fillStyle='#090e09';ctx.fillRect(0,0,512,256);
  for(let i=0;i<460;i++){
    const x=r()*512,y=r()*256,s=2+r()*5;
    const g=ctx.createRadialGradient(x,y,0,x,y,s);
    g.addColorStop(0,i%3?'#ffe1a0':'#ffb6d9');
    g.addColorStop(.25,i%3?'#c88949':'#b9638b');g.addColorStop(1,'rgba(25,20,14,0)');
    ctx.fillStyle=g;ctx.fillRect(x-s,y-s,s*2,s*2);
  }
  const tex=canvasTexture(c);tex.wrapS=THREE.RepeatWrapping;foliageMaps.set(key,tex);return tex;
}

function canopyGeometry() {
  const g=new THREE.SphereGeometry(1,24,16),p=g.attributes.position;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    const f=1+.10*Math.sin(x*9+z*4)*Math.sin(y*7-z*5)+.055*Math.sin(z*13+x*6);
    p.setXYZ(i,x*f,y*f,z*f);
  }
  g.computeVertexNormals();return g;
}

function glowTexture() {
  if(haloMap) return haloMap;
  const c=document.createElement('canvas');c.width=c.height=128;
  const ctx=c.getContext('2d'),g=ctx.createRadialGradient(64,64,0,64,64,64);
  g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.15,'rgba(255,255,255,.65)');
  g.addColorStop(.45,'rgba(255,255,255,.18)');g.addColorStop(1,'rgba(255,255,255,0)');
  ctx.fillStyle=g;ctx.fillRect(0,0,128,128);haloMap=canvasTexture(c);return haloMap;
}
function branch(points,base,tip) {
  const curve=new THREE.CatmullRomCurve3(points);
  const steps=12,sides=10,g=new THREE.TubeGeometry(curve,steps,base,sides,false);
  const pos=g.attributes.position;
  for(let i=0;i<=steps;i++){
    const center=curve.getPointAt(i/steps),f=(tip/base-1)*i/steps+1;
    for(let j=0;j<=sides;j++){
      const n=i*(sides+1)+j,p=V(pos.getX(n),pos.getY(n),pos.getZ(n));
      p.sub(center).multiplyScalar(f).add(center);pos.setXYZ(n,p.x,p.y,p.z);
    }
  }
  g.computeVertexNormals();return g;
}

export function addBlossomTree(scene,x,z,size,random,color='#e99db6') {
  const at=(dx,y,dz)=>V(x+dx*size,y*size,z+dz*size);
  const trunkPts=[at(0,0,0),at(-.10,.85,.06),at(.12,1.75,-.04),at(.32,2.75,.02),at(.22,3.7,.02)];
  const pieces=[branch(trunkPts,.32*size,.065*size)];
  const trunkCurve=new THREE.CatmullRomCurve3(trunkPts), sprays=[], clumps=[], lights=[];
  for(let j=0;j<11;j++){
    const a=j*2.39996+x*.63, start=trunkCurve.getPointAt(.30+j*.057);
    const reach=(1.9+random()*1.05)*(1-j*.061)*size;
    const end=V(x+Math.cos(a)*reach,(2.79+j*.17+random()*.65)*size,z+Math.sin(a)*reach);
    const bend=start.clone().lerp(end,.49);
    bend.x+=Math.sin(a)*.34*size;
    bend.z-=Math.cos(a)*.34*size;
    bend.y+=Math.cos(j*3)*.35*size;
    const elbow=bend.clone().lerp(end,.57);
    elbow.y+=.24*size;
    pieces.push(branch([start,bend,elbow,end],(.115-j*.004)*size,.026*size));
    for(let k=0;k<3;k++){
      const b=a+(k-1)*.8;
      const tip=end.clone().add(V(Math.cos(b)*(.28+random()*.42)*size,(.14+random()*.42)*size,Math.sin(b)*(.28+random()*.42)*size));
      const mid=end.clone().lerp(tip,.5);mid.y-=size*.08;
      pieces.push(branch([end,mid,tip],.025*size,.006*size));
      clumps.push({p:tip.clone().add(V(0,.07*size,0)),s:size*(.55+random()*.27),a:random()*TAU});
      for(let m=0;m<2;m++){
        const ang=random()*TAU,rad=Math.sqrt(random())*.74*size;
        const p=tip.clone().add(V(Math.cos(ang)*rad,(random()-.5)*.48*size,Math.sin(ang)*rad));
        sprays.push({p,rx:(random()-.5)*2.2,ry:random()*TAU,rz:(random()-.5)*.9,s:size*(.73+random()*.51)});
        if(m===0) lights.push(p.clone().add(V(0,-.14*size,0)));
      }
    }
  }
  const bark=new THREE.MeshStandardMaterial({map:barkTexture(),roughness:.96,emissive:'#d48743',emissiveMap:barkTexture(),emissiveIntensity:0});
  bark.onBeforeCompile=shader=>{
    shader.vertexShader='varying float vBarkHeight;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vBarkHeight=(modelMatrix*vec4(position,1.)).y;
    `);
    shader.fragmentShader='varying float vBarkHeight;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',`
      #include <emissivemap_fragment>
      totalEmissiveRadiance *= .22 + 1.7 * exp(-vBarkHeight*.55);
    `);
  };
  const trunk=new THREE.Mesh(mergeGeometries(pieces),bark);pieces.forEach(g=>g.dispose());
  trunk.castShadow=true;trunk.receiveShadow=true;scene.add(trunk);
  const map=foliageTexture(color);
  const crownMat=new THREE.MeshStandardMaterial({map,side:THREE.DoubleSide,alphaTest:.36,roughness:.83,
    emissive:'#ffd5b3',emissiveMap:map,emissiveIntensity:0});
  const crown=new THREE.InstancedMesh(new THREE.PlaneGeometry(1.65,1.38),crownMat,sprays.length);
  const d=new THREE.Object3D();
  sprays.forEach(({p,rx,ry,rz,s},i)=>{
    d.position.copy(p);d.rotation.set(rx,ry,rz);d.scale.setScalar(s);d.updateMatrix();crown.setMatrixAt(i,d.matrix);
  });
  scene.add(crown);
  const canopyMap=canopyTexture(color);
  const canopyMat=new THREE.MeshStandardMaterial({map:canopyMap,roughness:.89,
    emissive:'#ffffff',emissiveMap:canopyEmission(color),emissiveIntensity:0});
  canopyMat.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',`
      #include <emissivemap_fragment>
      vec3 below=normalize(mat3(viewMatrix)*vec3(0.,-1.,0.));
      totalEmissiveRadiance *= .30 + .70 * max(0.,dot(normal,below));
    `);
  };
  const volume=new THREE.InstancedMesh(canopyGeometry(),canopyMat,clumps.length);
  clumps.forEach(({p,s,a},i)=>{
    d.position.copy(p);d.rotation.set(.12*Math.sin(a),a,.12*Math.cos(a));
    d.scale.set(s*1.38,s*.70,s*1.18);d.updateMatrix();volume.setMatrixAt(i,d.matrix);
  });
  volume.castShadow=true;volume.receiveShadow=true;scene.add(volume);
  // Small hanging lamps provide a visible source for the canopy illumination.
  const lampPositions=clumps.filter((_,i)=>i%3===0).map(({p})=>p.clone().add(V(0,-size*.79,0)));
  const lampMat=new THREE.MeshStandardMaterial({color:'#f6c47c',emissive:'#ffb95c',emissiveIntensity:0,roughness:.3});
  const metal=new THREE.MeshStandardMaterial({color:'#775631',roughness:.56,metalness:.45});
  const bulbs=new THREE.InstancedMesh(new THREE.SphereGeometry(1,10,8),lampMat,lampPositions.length);
  const fittings=new THREE.InstancedMesh(new THREE.ConeGeometry(.12,.09,10),metal,lampPositions.length);
  const cords=new THREE.InstancedMesh(new THREE.CylinderGeometry(.009,.009,size*.38,6),metal,lampPositions.length);
  lampPositions.forEach((p,i)=>{
    d.position.copy(p);d.rotation.set(0,0,0);d.scale.set(.088,.135,.088);d.updateMatrix();bulbs.setMatrixAt(i,d.matrix);
    d.position.y=p.y+.13;d.scale.set(1,1,1);d.updateMatrix();fittings.setMatrixAt(i,d.matrix);
    d.position.y=p.y+size*.19+.15;d.updateMatrix();cords.setMatrixAt(i,d.matrix);
  });
  scene.add(bulbs,fittings,cords);
  const lampGlow=new THREE.Points(new THREE.BufferGeometry().setFromPoints(lampPositions),
    new THREE.PointsMaterial({map:glowTexture(),color:'#ffc576',size:size*.55,transparent:true,opacity:0,
      blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false}));
  scene.add(lampGlow);
  // Drooping racemes follow the canopy edge in tapered spirals.
  const rng=seededRandom(Math.round(x*57+z*19));
  const cascade=new THREE.InstancedMesh(new THREE.SphereGeometry(1,5,3),
    new THREE.MeshStandardMaterial({roughness:.66,emissive:color,emissiveIntensity:0}),clumps.length*4*11);
  let slot=0;
  for(const {p,s} of clumps) for(let j=0;j<4;j++){
    const angle=rng()*TAU, length=s*(.52+rng()*1.09);
    const px=p.x+s*.94*Math.cos(angle),pz=p.z+s*.84*Math.sin(angle);
    for(let k=0;k<11;k++){
      const u=k/11, a=k*2.4+angle, width=s*(.093-.06*u);
      d.position.set(px+Math.cos(a)*width+.12*s*u*u,p.y-.23*s-u*length,pz+Math.sin(a)*width);
      d.rotation.set(.28,a,.45);
      d.scale.set(width*1.2,length*.087,width*.88);d.updateMatrix();
      cascade.setMatrixAt(slot,d.matrix);
      cascade.setColorAt(slot++,new THREE.Color(color).lerp(new THREE.Color('#fff1dc'),u*.7).multiplyScalar(.55+rng()*.53));
    }
  }
  scene.add(cascade);
  const pointsGeo=new THREE.BufferGeometry().setFromPoints(lights);
  const lightMat=new THREE.PointsMaterial({map:glowTexture(),color:'#ffcf87',size:.38*size,transparent:true,
    opacity:0,blending:THREE.AdditiveBlending,depthWrite:false});
  scene.add(new THREE.Points(pointsGeo,lightMat));
  const groundMat=new THREE.MeshBasicMaterial({map:glowTexture(),color:'#f5a75d',transparent:true,
    opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});
  const pool=new THREE.Mesh(new THREE.PlaneGeometry(size*5.5,size*5.5),groundMat);
  pool.rotation.x=-Math.PI/2;pool.position.set(x,.055,z);scene.add(pool);
  return {position:V(x,0,z),update(night){
    cascade.material.emissiveIntensity=night*.37;
    bark.emissiveIntensity=night*.33;crownMat.emissiveIntensity=night*.82;
    canopyMat.emissiveIntensity=night*2.0;
    lightMat.opacity=night*.95;groundMat.opacity=night*.8;
    lampMat.emissiveIntensity=night*3.5;lampGlow.material.opacity=night*.9;
  }};
}
