import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { coloredGeometry, segmentPart } from './botany.js';

const V=(x,y,z)=>new THREE.Vector3(x,y,z), TAU=Math.PI*2;

// Folded, curved blades catch light along their midrib.
function blade(origin,angle,length,height,width,low,high) {
  const p=[],c=[],ix=[],a=new THREE.Color(low),b=new THREE.Color(high);
  const dx=Math.cos(angle),dz=Math.sin(angle),rows=7;
  for(let i=0;i<=rows;i++){
    const t=i/rows,r=length*t*t, y=height*Math.sin(t*Math.PI*.48);
    const w=width*Math.sin(Math.PI*t)**.75;
    for(let j=0;j<3;j++){
      const s=j-1;
      p.push(origin.x+dx*r-dz*w*s,origin.y+y+(1-Math.abs(s))*w*.27,origin.z+dz*r+dx*w*s);
      const col=a.clone().lerp(b,t*.85+.1).multiplyScalar(j===1?1.09:.9);c.push(col.r,col.g,col.b);
      if(i<rows&&j<2){const q=i*3+j;ix.push(q,q+1,q+3,q+1,q+4,q+3);}
    }
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));g.setIndex(ix);g.computeVertexNormals();return g;
}

function foliage(kind) {
  const parts=[], reed=kind==='reed';
  for(let i=0;i<(reed?10:11);i++){
    const a=i*2.39996;
    const g=blade(V(Math.cos(a)*.035,0,Math.sin(a)*.035),a,reed?.20+(i%3)*.13:.40+(i%4)*.10,
      reed?.60+(i%4)*.22:.26+(i%4)*.07,reed?.024:.065,
      reed?'#456f43':'#38663f',reed?'#92a957':'#91b76b');
    parts.push(g);
  }
  if(reed) {
    const details=[];
    for(let j=0;j<3;j++){
      const a=j*2.3,x=Math.cos(a)*.12,z=Math.sin(a)*.12,h=1.02+j*.15;
      details.push(segmentPart(V(x,0,z),V(x*1.7,h,z*1.7),.014,'#6e8647',.009,5));
      details.push({geometry:new THREE.SphereGeometry(1,8,7),color:'#946142',position:V(x*1.7,h+.07,z*1.7),scale:V(.037,.15,.037)});
    }
    const colored=coloredGeometry(details);
    const normalized=parts.map(g=>{const n=g.toNonIndexed();n.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(n.attributes.position.count*2),2));return n;});
    const out=mergeGeometries([...normalized,colored]);return out;
  }
  return mergeGeometries(parts);
}
export function addUnderstory(scene,isClear,random,time,streamX,lowPower=false) {
  const mat=new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.78});
  mat.onBeforeCompile=shader=>{
    shader.uniforms.uUnderTime=time;
    shader.vertexShader='uniform float uUnderTime;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      float seed=fract(sin(dot(instanceMatrix[3].xz,vec2(12.9898,78.233)))*43758.5453);
      float growth=smoothstep(seed*2.1,seed*2.1+1.7,uUnderTime);
      transformed.y*=max(.02,growth);
      transformed.x+=sin(uUnderTime*1.35+instanceMatrix[3].z*.7)*.035*position.y*position.y*growth;
    `);
  };
  const fern=[],reeds=[];
  for(let patch=0;patch<(lowPower?65:130);patch++){
    const cx=(random()-.5)*53,cz=22-random()*54;
    for(let j=0;j<4;j++){
      const x=cx+(random()-.5)*2.4,z=cz+(random()-.5)*2.4;
      if(isClear(x,z)) fern.push({x,z,s:.6+random()*.85});
    }
  }
  for(let z=29;z>-20;z-=.38){
    if(Math.abs(z+11)<2) continue;
    for(const side of [-1,1]) {
      if(random()<.37) continue;
      const zz=z+(random()-.5)*.45;
      reeds.push({x:streamX(zz)+side*(2.05+random()*.48),z:zz,s:.55+random()*.64});
    }
  }
  const dummy=new THREE.Object3D();
  for(const [kind,list] of [['fern',fern],['reed',reeds]]) {
    const mesh=new THREE.InstancedMesh(foliage(kind),mat,list.length);
    list.forEach(({x,z,s},i)=>{
      dummy.position.set(x,.014,z);dummy.rotation.y=random()*TAU;dummy.scale.setScalar(s);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);
    });
    scene.add(mesh);
  }
}
