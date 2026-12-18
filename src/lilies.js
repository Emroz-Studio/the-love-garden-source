import * as THREE from 'three';

const TAU = Math.PI * 2;

// The same petal surface is sampled in its closed and open poses.
function petalSurface(closedRing = -1) {
  const positions=[], colors=[], indices=[];
  const base=new THREE.Color('#ad386b'), mid=new THREE.Color('#f69ec4'), tip=new THREE.Color('#ffe1e6');
  const rings=[{n:8,r:.23,h:.49},{n:11,r:.37,h:.43},{n:14,r:.52,h:.32}];
  const rows=14, cols=8;
  rings.forEach(({n,r,h},ring)=>{
    const open=ring!==closedRing;
    for(let k=0;k<n;k++) {
      const a=TAU*(k/n+ring*.043), ca=Math.cos(a), sa=Math.sin(a), start=positions.length/3;
      for(let i=0;i<=rows;i++) for(let j=0;j<=cols;j++) {
        const u=i/rows, w=j/cols*2-1;
        const arc=Math.sin(Math.PI*u), flare=Math.sin(k*13.7+ring);
        const width=arc**.75*(.089+ring*.026);
        const radius=open ? .035+r*u*(1+.045*flare) : .012+(.085+ring*.026)*arc**.8+.009*u;
        const y=open ? .015+h*(.98+.06*flare)*u**1.35+.045*arc*w*w-.024*arc*ring
          : .015+(.59-ring*.023)*u;
        const side=w*width*(open ? 1 : .61);
        positions.push(ca*radius-sa*side,y,sa*radius+ca*side);
        const c=base.clone().lerp(mid,Math.min(1,u*1.65)).lerp(tip,u*u*.76+Math.abs(w)*.21);
        c.multiplyScalar(.88+.07*Math.cos(w*10)+.05*flare);
        colors.push(c.r,c.g,c.b);
        if(i<rows&&j<cols) {
          const q=start+i*(cols+1)+j;
          indices.push(q,q+1,q+cols+1,q+1,q+cols+2,q+cols+1);
        }
      }
    }
  });
  return surface(positions,colors,indices);
}

function surface(p,c,ix) {
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));
  g.setIndex(ix);g.computeVertexNormals();return g;
}

function padPoint(a,r) {
  const w=1+.022*Math.sin(a*9)+.013*Math.sin(a*17);
  return [Math.cos(a)*r*w,(.035+.011*Math.sin(a*12))*r*r,Math.sin(a)*r*w];
}
function padSurface() {
  const p=[],c=[],ix=[],rows=7,sides=64;
  const inner=new THREE.Color('#397552'),edge=new THREE.Color('#91ad5f');
  for(let j=0;j<=rows;j++) for(let i=0;i<=sides;i++) {
    const r=j/rows,a=.17+(TAU-.34)*i/sides;
    p.push(...padPoint(a,r));
    const color=inner.clone().lerp(edge,r*r*.78).multiplyScalar(.91+.09*Math.cos(a*24));
    c.push(color.r,color.g,color.b);
    if(j<rows&&i<sides){const q=j*(sides+1)+i;ix.push(q,q+1,q+sides+1,q+1,q+sides+2,q+sides+1);}
  }
  return surface(p,c,ix);
}

function padVeins() {
  const p=[];
  for(let i=1;i<25;i++) {
    const a=.17+(TAU-.34)*i/25;
    for(let j=1;j<8;j++) for(const r of [j/9,(j+1)/9]) {
      const [x,y,z]=padPoint(a+.018*r*r,r);
      p.push(x,y+.004,z);
    }
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));return g;
}

export function addWaterLilies(scene,random,growthTime,streamX) {
  // Each ring has its own target, so outer petals can peel away first.
  const open=petalSurface();
  const targets=[0,1,2].map(i=>petalSurface(i));
  for(const key of ['position','normal']) open.morphAttributes[key]=targets.map(g=>g.attributes[key]);
  let replayStart=null;
  const petals=new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.42,emissive:'#782442',emissiveIntensity:.07});
  const pad=padSurface(), veins=padVeins();
  const padMat=new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.37});
  const veinMat=new THREE.LineBasicMaterial({color:'#a5bb79',transparent:true,opacity:.42});
  const stalkMat=new THREE.MeshStandardMaterial({color:'#50824c',roughness:.68});
  const stalkGeo=new THREE.CylinderGeometry(.027,.033,.75,9);
  const centerGeo=new THREE.SphereGeometry(1,12,8);
  const gold=new THREE.MeshStandardMaterial({color:'#f7bb46',emissive:'#c97516',emissiveIntensity:.16,roughness:.48});
  const stamenGeo=new THREE.SphereGeometry(1,6,5);
  const rippleGeo=new THREE.RingGeometry(.96,1,64);
  const rippleMat=new THREE.MeshBasicMaterial({color:'#a5e2d8',transparent:true,opacity:.32,side:THREE.DoubleSide,depthWrite:false});
  const flowers=[];
  for(let z=26,i=0;z>=-19;z-=3.35,i++) {
    if(Math.abs(z+11)<1.7) continue;
    const x=streamX(z)+(i%2?1:-1)*(.35+random()*.55), scale=1.08+random()*.38;
    const plant=new THREE.Group();plant.position.set(x,.045,z);plant.rotation.y=random()*TAU;plant.scale.setScalar(scale);scene.add(plant);
    const bloom=new THREE.Group();plant.add(bloom);
    const flower=new THREE.Mesh(open,petals);bloom.add(flower);
    const center=new THREE.Mesh(centerGeo,gold);center.scale.set(.105,.105,.105);center.position.y=.17;bloom.add(center);
    const stamens=new THREE.InstancedMesh(stamenGeo,gold,28), d=new THREE.Object3D();
    for(let k=0;k<28;k++) {
      const a=k*2.39996,r=.045+Math.sqrt(k/28)*.095;
      d.position.set(Math.cos(a)*r,.22+random()*.07,Math.sin(a)*r);
      d.rotation.set(Math.sin(a)*.35,0,-Math.cos(a)*.35);d.scale.set(.014,.06,.014);d.updateMatrix();stamens.setMatrixAt(k,d.matrix);
    }
    bloom.add(stamens);
    const stalk=new THREE.Mesh(stalkGeo,stalkMat);plant.add(stalk);
    const ripple=new THREE.Mesh(rippleGeo,rippleMat);ripple.rotation.x=-Math.PI/2;ripple.position.y=.009;plant.add(ripple);
    ripple.material=rippleMat.clone();
    flowers.push({plant,bloom,flower,center,stamens,stalk,ripple,delay:(i%5)*.35});
    for(let k=0;k<2;k++) {
      const zz=z+(k?1:-1)*(.65+random()*.28);
      const xx=THREE.MathUtils.clamp(x+(k?1:-1)*(.35+random()*.35),streamX(zz)-1.7,streamX(zz)+1.7);
      const leaf=new THREE.Group();leaf.position.set(xx,.052+random()*.009,zz);leaf.rotation.y=random()*TAU;
      const r=.39+random()*.23;leaf.scale.setScalar(r);
      leaf.add(new THREE.Mesh(pad,padMat),new THREE.LineSegments(veins,veinMat));scene.add(leaf);
    }
  }
  const featured=flowers.reduce((a,b)=>Math.abs(a.plant.position.z)<Math.abs(b.plant.position.z)?a:b);
  function update(night,t) {
    petals.emissive.set('#ff78b7');
    petals.emissiveIntensity=.025+night*.34;
    gold.emissiveIntensity=.16+night*1.4;
    for(const lily of flowers) {
      const {bloom,flower,center,stamens,stalk,ripple,delay}=lily;
      const age=lily===featured && replayStart!==null ? t-replayStart : growthTime.value-delay;
      const rise=THREE.MathUtils.smoothstep(age,0,1.75);
      const phase=t*1.15+delay*6;
      bloom.position.y=-.62+rise*(.696+.009*Math.sin(phase));
      bloom.rotation.z=.032*Math.sin(phase);
      for(let i=0;i<3;i++) {
        const start=1.6+(2-i)*.75;
        flower.morphTargetInfluences[i]=1-THREE.MathUtils.smoothstep(age,start,start+2.65)*(.93+.07*night);
      }
      const reveal=THREE.MathUtils.smoothstep(age,3,5.2);
      center.scale.setScalar(.105*reveal);
      stamens.scale.set(reveal,reveal,reveal);
      stalk.position.y=bloom.position.y-.37;
      const wave=(Math.max(0,t+delay)*.49)%1;
      ripple.scale.setScalar(.17+wave*.8);
      ripple.material.opacity=.28*rise*Math.sin(wave*Math.PI)**2;
    }
  }
  return {update,focus:featured.plant.position,replay(t){replayStart=t;},reset(){replayStart=null;}};
}
