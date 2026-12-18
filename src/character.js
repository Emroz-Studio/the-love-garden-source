import * as THREE from 'three';

const V=(x,y,z)=>new THREE.Vector3(x,y,z);
const mat=(color,extra={})=>new THREE.MeshStandardMaterial({color,roughness:.75,...extra});
function add(parent,geo,material,x,y,z,shadow=true) {
  const m=new THREE.Mesh(geo,material); m.position.set(x,y,z); m.castShadow=shadow; parent.add(m); return m;
}
function oval(p,m,x,y,z,a,b,c) {
  const o=add(p,new THREE.SphereGeometry(1,12,10),m,x,y,z);
  o.scale.set(a,b,c); return o;
}
export function createCharacter(scene) {
  const root=new THREE.Group(); scene.add(root);
  const body=new THREE.Group(); root.add(body);
  const coat=mat('#f2d9ae'), trim=mat('#bd8d48',{metalness:.35}), cape=mat('#8d3853',{side:THREE.DoubleSide});
  const boot=mat('#654637'), trousers=mat('#594f4a'), skin=mat('#b97755'), hair=mat('#342724');
  const torso=add(body,new THREE.CylinderGeometry(.22,.29,.55,12),coat,0,1.13,0);
  torso.scale.z=.73;
  add(body,new THREE.CylinderGeometry(.29,.36,.27,12),coat,0,.82,0).scale.z=.75;
  add(body,new THREE.CylinderGeometry(.265,.275,.055,12),trim,0,.94,0).scale.z=.77;
  oval(body,skin,0,1.53,-.01,.18,.22,.17);
  oval(body,hair,0,1.62,.045,.20,.19,.18);
  oval(body,hair,0,1.72,.14,.11,.11,.11);
  add(body,new THREE.CylinderGeometry(.11,.11,.035,12),trim,0,1.64,.15);
  // The cape drapes behind the traveler, with a narrow gold hem.
  const p=[],idx=[];
  for(let j=0;j<=8;j++) for(let i=0;i<=12;i++) {
    const u=i/12*2-1, v=j/8;
    p.push(u*(.23+.20*v),1.41-v*.66,.12+v*.19+.04*Math.cos(u*Math.PI*3)*v);
    if(i<12&&j<8){const a=j*13+i;idx.push(a,a+13,a+1,a+13,a+14,a+1);}
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(idx);g.computeVertexNormals();
  add(body,g,cape,0,0,0);
  const arms=[],legs=[];
  for(const s of [-1,1]) {
    const arm=new THREE.Group();arm.position.set(s*.23,1.35,0);body.add(arm);arms.push(arm);
    oval(arm,coat,0,-.18,0,.085,.22,.09);
    add(arm,new THREE.CylinderGeometry(.066,.075,.24,10),coat,0,-.38,0);
    oval(arm,skin,0,-.52,0,.059,.075,.055);
    const leg=new THREE.Group();leg.position.set(s*.12,.78,0);root.add(leg);legs.push(leg);
    add(leg,new THREE.CylinderGeometry(.105,.085,.40,10),trousers,0,-.20,0);
    add(leg,new THREE.CylinderGeometry(.088,.075,.31,10),boot,0,-.54,0);
    oval(leg,boot,0,-.72,-.055,.085,.065,.155);
  }
  const shadow=new THREE.Mesh(new THREE.CircleGeometry(.44,24),new THREE.MeshBasicMaterial({color:'#202c1c',transparent:true,opacity:.24,depthWrite:false}));
  shadow.rotation.x=-Math.PI/2; scene.add(shadow);
  let gait=0;
  function animate(dt,moving) {
    gait+=dt*(moving?9:1.8);
    const stride=moving?Math.sin(gait)*.63:Math.sin(gait)*.025;
    legs[0].rotation.x=stride;legs[1].rotation.x=-stride;
    arms[0].rotation.x=-stride*.75;arms[1].rotation.x=stride*.75;
    body.position.y=moving?Math.abs(Math.sin(gait*2))*.022:Math.sin(gait)*.006;
    shadow.position.set(root.position.x,root.position.y+.027,root.position.z);
  }
  return {root,animate,shadow};
}
