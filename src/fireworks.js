import * as THREE from 'three';
import { glowTexture } from './rose.js';

// Deterministic radial shells with ballistic fall and delayed glowing trails.
export function addFireworks(scene, random, reduced=false) {
  const count=620, shells=[];
  const palette=['#ffb6d8','#ffd18a','#c2a4ff','#87e4ec'];
  let start=null, automatic=true;
  for(let n=0;n<5;n++){
    const directions=[];
    for(let i=0;i<count;i++){
      const y=1-2*(i+.5)/count, a=i*2.399963, r=Math.sqrt(1-y*y);
      const speed=10+random()*4;
      directions.push(new THREE.Vector3(Math.cos(a)*r,y,Math.sin(a)*r).multiplyScalar(speed));
    }
    const origin=new THREE.Vector3([-19,10,-32,-3,24][n],[23,27,26,32,24][n],[-39,-43,-47,-49,-48][n]);
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.BufferAttribute(new Float32Array(count*3),3));
    geo.setAttribute('color',new THREE.BufferAttribute(new Float32Array(count*3),3));
    const material=new THREE.PointsMaterial({map:glowTexture(),size:1.55,vertexColors:true,
      transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false,fog:false});
    const points=new THREE.Points(geo,material);points.frustumCulled=false;scene.add(points);
    const trailsGeo=new THREE.BufferGeometry();
    trailsGeo.setAttribute('position',new THREE.BufferAttribute(new Float32Array(count*6),3));
    trailsGeo.setAttribute('color',new THREE.BufferAttribute(new Float32Array(count*6),3));
    const lines=new THREE.LineSegments(trailsGeo,new THREE.LineBasicMaterial({vertexColors:true,
      transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));
    lines.frustumCulled=false;scene.add(lines);
    const rocket=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTexture(),color:'#ffe1ad',
      blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,fog:false}));
    scene.add(rocket);
    shells.push({directions,origin,geo,points,lines,trailsGeo,rocket,color:new THREE.Color(palette[n]),offset:n*.86});
  }
  function launch(t){start=t;automatic=false;}
  function resume(){start=null;automatic=true;}
  function update(t,night){
    for(const s of shells){
      const cycle=reduced&&!automatic ? 2.5 : automatic ? (t+1.4)%14 : t-(start??t);
      const age=cycle-s.offset;
      const active=automatic ? night>.65 && !reduced : start!==null;
      s.points.visible=s.lines.visible=active && age>=.85 && age<4.6;
      s.rocket.visible=active && age>=0 && age<.85;
      if(s.rocket.visible){
        const u=age/.85;
        s.rocket.position.copy(s.origin);s.rocket.position.y=1+(s.origin.y-1)*(1-(1-u)**2);
        s.rocket.scale.set(.9,2.5,1);
      }
      if(!s.points.visible) continue;
      const u=age-.85;
      const fade=Math.max(0,1-u/3.75)**1.8;
      const radius=(1-Math.exp(-u*.9))/.9;
      const prev=(1-Math.exp(-Math.max(0,u-.38)*.9))/.9;
      const p=s.geo.attributes.position,c=s.geo.attributes.color;
      const lp=s.trailsGeo.attributes.position,lc=s.trailsGeo.attributes.color;
      s.directions.forEach((v,i)=>{
        const flick=.72+.28*Math.sin(i*17+u*19);
        const x=s.origin.x+v.x*radius, y=s.origin.y+v.y*radius-1.15*u*u, z=s.origin.z+v.z*radius;
        p.setXYZ(i,x,y,z);
        const k=fade*flick*2.2;
        c.setXYZ(i,s.color.r*k,s.color.g*k,s.color.b*k);
        lp.setXYZ(i*2,s.origin.x+v.x*prev,s.origin.y+v.y*prev-1.15*Math.max(0,u-.38)**2,s.origin.z+v.z*prev);
        lp.setXYZ(i*2+1,x,y,z);
        lc.setXYZ(i*2,s.color.r*k*.12,s.color.g*k*.12,s.color.b*k*.12);
        lc.setXYZ(i*2+1,s.color.r*k,s.color.g*k,s.color.b*k);
      });
      p.needsUpdate=c.needsUpdate=lp.needsUpdate=lc.needsUpdate=true;
      s.lines.material.opacity=fade*.95;
    }
    if(!reduced && !automatic && start!==null && t-start>9) resume();
  }
  return {update,launch,resume};
}
