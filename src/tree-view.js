import * as THREE from 'three';
import { addBlossomTree } from './trees.js';
import { seededRandom } from './botany.js';

export const treePosition={x:-15,z:-8};

export function treeAngle(value) {
  const angle=((Number(value)%360)+360)%360;
  const direction=['Front','Right side','Back','Left side'][Math.round(angle/90)%4];
  return { angle, radians:angle*Math.PI/180, label:direction };
}

export function addTreeView(scene) {
  const random=seededRandom(7183), group=new THREE.Group();
  group.position.set(treePosition.x,0,treePosition.z);scene.add(group);
  const tree=addBlossomTree(group,0,0,1.55,random,'#f0a4c4');
  group.traverse(object=>object.layers.enable(3));
  const stage=new THREE.Group();stage.position.copy(group.position);scene.add(stage);
  const groundCanvas=document.createElement('canvas');groundCanvas.width=groundCanvas.height=256;
  const ctx=groundCanvas.getContext('2d');
  ctx.fillStyle='#607b42';ctx.fillRect(0,0,256,256);
  for(let i=0;i<13000;i++){
    ctx.fillStyle=['#78944e','#516d3a','#8b9d5b','#668347'][i%4];
    ctx.fillRect(random()*256,random()*256,1+random()*2,1+random()*4);
  }
  const grassMap=new THREE.CanvasTexture(groundCanvas);
  grassMap.colorSpace=THREE.SRGBColorSpace;grassMap.wrapS=grassMap.wrapT=THREE.RepeatWrapping;
  grassMap.repeat.set(10,10);
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(100,100),new THREE.MeshStandardMaterial({map:grassMap,roughness:1}));
  ground.rotation.x=-Math.PI/2;ground.position.y=-.025;stage.add(ground);
  const petalGeo=new THREE.SphereGeometry(1,6,4), petalMat=new THREE.MeshStandardMaterial({color:'#eeb2c6',roughness:.8});
  const flowers=new THREE.InstancedMesh(petalGeo,petalMat,850);
  const d=new THREE.Object3D();
  for(let i=0;i<850;i++){
    const a=random()*Math.PI*2,r=1.3+Math.sqrt(random())*6;
    d.position.set(Math.cos(a)*r,.06+random()*.12,Math.sin(a)*r);
    d.rotation.set(random()*.3,random()*6.28,0);
    d.scale.set(.035+random()*.045,.035+random()*.05,.035+random()*.045);
    d.updateMatrix();flowers.setMatrixAt(i,d.matrix);
  }
  stage.add(flowers);
  const hemi=new THREE.HemisphereLight('#fff0ce','#759a77',2.1);
  const sun=new THREE.DirectionalLight('#ffe0a2',2.5);
  sun.position.set(-18,28,-26);stage.add(hemi,sun);
  const fill=new THREE.PointLight('#ffbd80',0,20,2);fill.position.set(0,2,1);stage.add(fill);
  stage.traverse(object=>object.layers.set(3));
  const backdropCanvas=document.createElement('canvas');backdropCanvas.width=backdropCanvas.height=256;
  const background=backdropCanvas.getContext('2d'), backdrop=new THREE.CanvasTexture(backdropCanvas);
  backdrop.colorSpace=THREE.SRGBColorSpace;
  let last=-1;
  function update(night,drawBackdrop=false) {
    tree.update(night);
    hemi.color.set('#fff0ce').lerp(new THREE.Color('#8294d9'),night);
    hemi.intensity=2.1-night*.95;
    sun.color.set('#ffe0a2').lerp(new THREE.Color('#a1baff'),night);
    sun.intensity=2.5-night*1.75;fill.intensity=night*45;
    const step=Math.round(night*30);
    if(drawBackdrop && step!==last){
      last=step;
      const blend=(a,b)=>new THREE.Color(a).lerp(new THREE.Color(b),step/30).getStyle();
      const gradient=background.createLinearGradient(0,0,0,256);
      gradient.addColorStop(0,blend('#78aaca','#15213b'));
      gradient.addColorStop(.58,blend('#d8e0b6','#44415b'));
      gradient.addColorStop(1,blend('#e9c49e','#6a5268'));
      background.fillStyle=gradient;background.fillRect(0,0,256,256);backdrop.needsUpdate=true;
    }
  }
  return {group,backdrop,focus:new THREE.Vector3(treePosition.x,4.3,treePosition.z),update};
}
