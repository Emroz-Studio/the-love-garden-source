import * as THREE from 'three';

export const benchPosition = { x: -8, z: -7 };

export function addGardenBench(scene) {
  const group = new THREE.Group();
  group.position.set(benchPosition.x, 0, benchPosition.z);
  scene.add(group);
  const wood = new THREE.MeshStandardMaterial({color:'#82502d', roughness:.74});
  const edge = new THREE.MeshStandardMaterial({color:'#ac7546', roughness:.7});
  const metal = new THREE.MeshStandardMaterial({color:'#37423a', metalness:.55, roughness:.48});
  const stone = new THREE.MeshStandardMaterial({color:'#8c8c78', roughness:1});
  function box(mat,x,y,z,w,h,d) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w,h,d), mat);
    mesh.position.set(x,y,z); mesh.castShadow = mesh.receiveShadow = true; group.add(mesh);
    return mesh;
  }
  box(stone,0,.035,0,3.3,.07,1.6);
  for (const x of [-1.02,1.02]) {
    for (const z of [-.31,.31]) box(metal,x,.31,z,.12,.55,.12);
    box(metal,x,.62,0,.11,.1,.87);
    box(metal,x,.99,.36,.09,.92,.09);
    box(metal,x,.83,-.02,.09,.42,.09);
    box(edge,x,1.05,-.04,.18,.09,.79);
  }
  for (let i=0;i<5;i++) box(i%2?wood:edge,0,.61,-.34+i*.17,2.55,.105,.145);
  for (let i=0;i<3;i++) box(i===1?edge:wood,0,.91+i*.2,.39,2.55,.16,.10);
  return group;
}

function randomGenerator() {
  let seed=79031;
  return () => { seed=(seed*1664525+1013904223)>>>0; return seed/4294967296; };
}

// Paint individual evergreen boughs for the distant shore and its reflection.
function firTexture(seed) {
  if(typeof document==='undefined') return null;
  const canvas=document.createElement('canvas');canvas.width=256;canvas.height=512;
  const ctx=canvas.getContext('2d');let n=seed;
  const random=()=>{n=(n*1664525+1013904223)>>>0;return n/4294967296;};
  const center=128;
  ctx.strokeStyle='#3c4437';ctx.lineWidth=5;
  ctx.beginPath();ctx.moveTo(center,508);ctx.quadraticCurveTo(124,260,center,5);ctx.stroke();
  const shades=['#294638','#345140','#405b47','#49634d','#304b3c'];
  for(let tier=0;tier<32;tier++){
    const y=470-tier*14.2, spread=(y-8)*.245;
    for(const side of [-1,1]){
      const reach=spread*(.72+random()*.28), endX=center+side*reach, endY=y+8+random()*12;
      ctx.strokeStyle='#344335';ctx.lineWidth=1.4;
      ctx.beginPath();ctx.moveTo(center,y-9);ctx.quadraticCurveTo(center+side*reach*.55,y+3,endX,endY);ctx.stroke();
      for(let j=0;j<Math.max(5,reach*.85);j++){
        const t=random(), x=center+side*reach*t, by=y-8+(endY-y+8)*t;
        const len=(3+random()*10)*(1-t*.5), offset=random()*5;
        ctx.strokeStyle=shades[Math.floor(random()*shades.length)];ctx.lineWidth=1.3+random()*2;
        ctx.beginPath();ctx.moveTo(x,by);ctx.lineTo(x+side*len*.75,by+len*.7+offset);ctx.stroke();
        if(j%2===0){ctx.beginPath();ctx.moveTo(x,by);ctx.lineTo(x+side*len*.6,by-len*.45);ctx.stroke();}
      }
    }
  }
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
  texture.anisotropy=4;return texture;
}

function fernTexture() {
  if(typeof document==='undefined') return null;
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=320;
  const ctx=canvas.getContext('2d');
  for(let f=0;f<9;f++){
    const angle=-1.23+f*.307, length=150+Math.sin(f*2.1)*33;
    const dx=Math.sin(angle)*length*1.25, dy=-Math.cos(angle)*length;
    ctx.strokeStyle='#738b52';ctx.lineWidth=2;
    ctx.beginPath();ctx.moveTo(256,310);ctx.quadraticCurveTo(256+dx*.3,310+dy*.7,256+dx,310+dy);ctx.stroke();
    for(let j=2;j<20;j++){
      const t=j/20, x=256+dx*(.6*t+.4*t*t), y=310+dy*(1.4*t-.4*t*t);
      const size=(1-t)*22+3;
      for(const side of [-1,1]){
        const a=angle+side*1.05;
        ctx.save();ctx.translate(x,y);ctx.rotate(a);
        ctx.fillStyle=['#52764a','#648557','#78965d','#456b43'][(j+f)%4];
        ctx.beginPath();ctx.ellipse(side*size*.15,-size*.54,size*.27,size*.75,side*.15,0,Math.PI*2);ctx.fill();ctx.restore();
      }
    }
  }
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;return texture;
}

export function createRainRetreat() {
  const random=randomGenerator();
  const scene=new THREE.Scene();
  scene.background=new THREE.Color('#526761');
  scene.fog=new THREE.FogExp2('#526761',.025);
  const sky=new THREE.Mesh(new THREE.SphereGeometry(110,32,16),new THREE.ShaderMaterial({
    side:THREE.BackSide, depthWrite:false,
    uniforms:{horizon:{value:new THREE.Color('#526761')},zenith:{value:new THREE.Color('#263c42')}},
    vertexShader:`varying vec3 direction; void main(){
      direction=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
    fragmentShader:`uniform vec3 horizon; uniform vec3 zenith; varying vec3 direction; void main(){
      float h=smoothstep(.02,.62,normalize(direction).y);
      gl_FragColor=vec4(mix(horizon,zenith,h),1.);
      #include <colorspace_fragment>
    }`
  }));
  sky.renderOrder=-1; scene.add(sky);
  const camera=new THREE.PerspectiveCamera(48,1,.1,180);
  camera.position.set(0,1.8,8);
  scene.add(new THREE.HemisphereLight('#d1e3df','#627564',2.0));
  const light=new THREE.DirectionalLight('#b3d5d4',1.3);
  light.position.set(-10,25,4); scene.add(light);
  const landscape=new THREE.Group();
  scene.add(landscape);
  const mat=(color,extra={})=>new THREE.MeshStandardMaterial({color,roughness:.9,...extra});
  const bark=mat('#413e2f'), timber=mat('#694b36'), trim=mat('#987351');
  const roof=mat('#354541'), roofAlt=mat('#40504a'), earth=mat('#344538');
  const lit=mat('#ffd482',{emissive:'#ffab47',emissiveIntensity:2.4});
  function mesh(parent,geo,material,x=0,y=0,z=0) {
    const obj=new THREE.Mesh(geo,material); obj.position.set(x,y,z); parent.add(obj); return obj;
  }
  function box(parent,material,x,y,z,w,h,d) {
    return mesh(parent,new THREE.BoxGeometry(w,h,d),material,x,y,z);
  }
  // A low shore leaves most of the frame open to the reflected forest.
  box(landscape,earth,0,.02,-42,130,.7,39);
  const cabin=new THREE.Group();
  cabin.position.set(-1,.37,-24); landscape.add(cabin);
  box(cabin,timber,0,1.35,0,4.4,2.7,3.4);
  const gable=new THREE.Shape();
  gable.moveTo(-2.2,2.69);gable.lineTo(2.2,2.69);gable.lineTo(0,3.78);gable.closePath();
  for(const z of [-1.7,1.7]){
    mesh(cabin,new THREE.ShapeGeometry(gable),new THREE.MeshStandardMaterial({
      color:'#694b36',roughness:.9,side:THREE.DoubleSide
    }),0,0,z);
  }
  for(let i=0;i<12;i++) {
    box(cabin, i%3?timber:trim,0,.12+i*.225,1.72,4.46,.025,.055);
  }
  for(const side of [-1,1]) {
    const slope=box(cabin,roof,side*1.22,3.12,0,2.95,.18,4.05);
    slope.rotation.z=-side*.47;
    for(let j=0;j<8;j++) {
      const tile=box(cabin,j%2?roof:roofAlt,side*(.19+j*.32),3.77-j*.163,0,.045,.035,4.06);
      tile.rotation.z=-side*.47;
    }
  }
  box(cabin,bark,1.3,3.6,-.65,.43,1.2,.48);
  box(cabin,trim,1.3,4.2,-.65,.55,.13,.6);
  box(cabin,trim,0,.03,2.05,5,.14,1.05);
  box(cabin,bark,0,1.03,1.77,.88,2.05,.12);
  box(cabin,trim,.32,1.03,1.85,.08,.08,.08);
  for(const x of [-1.48,1.48]) {
    box(cabin,trim,x,1.65,1.78,1.0,1.12,.15);
    box(cabin,lit,x,1.65,1.87,.79,.91,.06);
    box(cabin,trim,x,1.65,1.92,.045,.93,.04);
    box(cabin,trim,x,1.65,1.92,.81,.045,.04);
  }
  const windowLight=new THREE.PointLight('#ffbc62',24,12,2);
  windowLight.position.set(-1,2,-20.8); landscape.add(windowLight);
  // Instanced crossed boughs give the forest a fine, irregular silhouette.
  const treeMats=[mat('#243b32'),mat('#30473b'),mat('#384d40')];
  const firMaps=[431,917,1441].map(firTexture);
  const firMats=firMaps.map(map=>map?new THREE.MeshBasicMaterial({map,alphaTest:.32,side:THREE.DoubleSide}):null);
  const firPlane=new THREE.PlaneGeometry(1,1);
  const cone=new THREE.ConeGeometry(1,1,14,4);
  // Break the circular edges into uneven boughs.
  const crown=cone.attributes.position;
  for(let i=0;i<crown.count;i++){
    const x=crown.getX(i), y=crown.getY(i), z=crown.getZ(i);
    const a=Math.atan2(z,x), edge=Math.max(0,.5-y);
    const scallop=1+edge*(.13*Math.sin(a*7)+.09*Math.cos(a*11));
    crown.setXYZ(i,x*scallop,y+edge*.075*Math.cos(a*7),z*scallop);
  }
  cone.computeVertexNormals();
  const trunk=new THREE.CylinderGeometry(.11,.16,1,5);
  const treeTransforms=[[],[],[]], trunks=[];
  const dummy=new THREE.Object3D();
  function transform(x,y,z,sx,sy,sz,rot=0) {
    dummy.position.set(x,y,z); dummy.scale.set(sx,sy,sz); dummy.rotation.y=rot;
    dummy.updateMatrix(); return dummy.matrix.clone();
  }
  for(let i=0;i<260;i++) {
    const x=(random()-.5)*100, z=-24-random()*35;
    if(Math.abs(x+1)<4.2 && z>-29) continue;
    const h=4+random()*9, rot=random()*6.28;
    trunks.push(transform(x,.5+h*.13,z,1,h*.26,1,rot));
    if(firMaps[0]) {
      const variant=Math.floor(random()*3), width=h*(.48+random()*.12), angle=(random()-.5)*.65;
      treeTransforms[variant].push(transform(x,.5+h/2,z,width,h,1,angle));
      treeTransforms[variant].push(transform(x,.5+h/2,z,width,h,1,angle+Math.PI/2));
    }else for(let j=0;j<4;j++) {
      const s=(1-j*.15)*h*.22;
      treeTransforms[Math.floor(random()*3)].push(transform(x,.5+h*(.38+j*.15),z,s,h*.42,s,rot+j));
    }
  }
  function instances(parent,geo,material,matrices) {
    const inst=new THREE.InstancedMesh(geo,material,matrices.length);
    matrices.forEach((m,i)=>inst.setMatrixAt(i,m)); parent.add(inst); return inst;
  }
  treeTransforms.forEach((a,i)=>instances(landscape,firMaps[0]?firPlane:cone,firMats[i]||treeMats[i],a));
  instances(landscape,trunk,bark,trunks);
  const reflection=landscape.clone(true);
  reflection.scale.y=-1;
  scene.add(reflection);
  const water=mesh(scene,new THREE.PlaneGeometry(160,130),new THREE.MeshStandardMaterial({
    color:'#45645c', transparent:true, opacity:.56, roughness:.25, metalness:.18, depthWrite:false
  }),0,0,-15);
  water.rotation.x=-Math.PI/2;
  // Small expanding rings on the lake.
  const ringGeo=new THREE.RingGeometry(.94,1,40);
  ringGeo.rotateX(-Math.PI/2);
  const rings=new THREE.InstancedMesh(ringGeo,new THREE.MeshBasicMaterial({
    color:'#c1d8c8',transparent:true,opacity:.26,depthWrite:false,side:THREE.DoubleSide
  }),100);
  const drops=Array.from({length:100},()=>({x:(random()-.5)*32,z:7-random()*29,p:random()}));
  rings.frustumCulled=false; rings.renderOrder=2; scene.add(rings);
  const count=1500, positions=new Float32Array(count*6), ends=new Float32Array(count*2);
  for(let i=0;i<count;i++) {
    const x=(random()-.5)*40,y=random()*15,z=12-random()*43;
    positions.set([x,y,z,x,y,z],i*6);
    ends[i*2+1]=1;
  }
  const rainGeo=new THREE.BufferGeometry();
  rainGeo.setAttribute('position',new THREE.BufferAttribute(positions,3));
  rainGeo.setAttribute('end',new THREE.BufferAttribute(ends,1));
  const rainMat=new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{time:{value:0}},
    vertexShader:`uniform float time; attribute float end; void main(){
      vec3 p=position; p.y=mod(p.y-time*7.5+150.,15.);
      p.x+=p.y*.07; p.y+=end*.19;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }`,
    fragmentShader:`void main(){gl_FragColor=vec4(.72,.84,.80,.34);}`
  });
  const rain=new THREE.LineSegments(rainGeo,rainMat); rain.frustumCulled=false; rain.renderOrder=3; scene.add(rain);
  // Foreground reeds frame the view from the seat.
  const reedMatrices=[];
  for(let i=0;i<430;i++) {
    const x=(random()-.5)*23, z=5.8+random()*1.4;
    if(Math.abs(x)<2.1) continue;
    const h=.18+random()*.65;
    reedMatrices.push(transform(x,h*.35,z,.018,h,.018,random()*6.28));
  }
  instances(scene,cone,treeMats[1],reedMatrices);
  // Broken bands of warm light shimmer below the cabin windows.
  const glints=[];
  for(let i=0;i<150;i++){
    const z=-21+random()*12;
    const spread=.4+(z+21)*.055;
    const x=(i%2?-2.48:.48)+(random()-.5)*spread*2;
    glints.push(transform(x,.012,z,.025+random()*.19,1,.012+random()*.035));
  }
  const glintMat=new THREE.MeshBasicMaterial({color:'#ffc476',transparent:true,opacity:.33,depthWrite:false});
  const shimmer=instances(scene,new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),glintMat,glints);
  shimmer.renderOrder=1;
  // Ferns and wet stones frame the near bank while leaving the lake open.
  const fernMap=fernTexture();
  if(fernMap){
    const fernMat=new THREE.MeshBasicMaterial({map:fernMap,alphaTest:.3,side:THREE.DoubleSide});
    const fernGeo=new THREE.PlaneGeometry(2.2,1.35), stoneMat=mat('#435347',{roughness:.36});
    for(const x of [-5,-3.2,-1.45,1.45,3.2,5]){
      const z=4.25+random()*.6;
      const stone=mesh(scene,new THREE.DodecahedronGeometry(1,1),stoneMat,x,-.12,z);
      stone.scale.set(.68,.23,.48);stone.rotation.y=random()*Math.PI;
      const fern=mesh(scene,fernGeo,fernMat,x,.56,z);
      fern.rotation.y=(random()-.5)*.45;
      const second=mesh(scene,fernGeo,fernMat,x+.12,.49,z-.12);
      second.scale.setScalar(.84);second.rotation.y=1.05;
    }
  }
  let active=false, yaw=0, pitch=0;
  const dummyRing=new THREE.Object3D();
  function update(time,reduced) {
    const t=reduced?0:time;
    rainMat.uniforms.time.value=t;
    glintMat.opacity=.29+.045*Math.sin(t*1.8);
    drops.forEach((drop,i)=>{
      const p=(drop.p+t*.48)%1, r=.015+p*.46;
      dummyRing.position.set(drop.x,.018,drop.z);
      dummyRing.scale.set(r,1,r); dummyRing.updateMatrix();
      rings.setMatrixAt(i,dummyRing.matrix);
    });
    rings.instanceMatrix.needsUpdate=true;
    camera.rotation.order='YXZ';
    camera.rotation.y=yaw; camera.rotation.x=-.025+pitch;
  }
  return {
    scene,camera,get active(){return active;},
    enter(){active=true;yaw=0;pitch=0;},
    look(dx,dy){yaw=THREE.MathUtils.clamp(yaw-dx*.003,-.7,.7);pitch=THREE.MathUtils.clamp(pitch-dy*.003,-.28,.28);},
    update,
    resize(w,h){camera.aspect=w/h;camera.updateProjectionMatrix();},
    exit(){active=false;}
  };
}
