import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Combine fixed architecture by material while preserving its shadow behavior.
export function batchStatic(group) {
  const batches=new Map();
  for(const mesh of [...group.children]) {
    if(!mesh.isMesh || mesh.isInstancedMesh || Array.isArray(mesh.material)) continue;
    mesh.updateMatrix();
    let geo=mesh.geometry.clone().applyMatrix4(mesh.matrix);
    if(geo.index) { const indexed=geo; geo=geo.toNonIndexed(); indexed.dispose(); }
    for(const attr of Object.keys(geo.attributes)) if(!['position','normal','uv'].includes(attr)) geo.deleteAttribute(attr);
    if(!geo.attributes.normal) geo.computeVertexNormals();
    if(!geo.attributes.uv) geo.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count*2),2));
    const key=mesh.material.uuid+':'+mesh.castShadow;
    if(!batches.has(key)) batches.set(key,{material:mesh.material,shadow:mesh.castShadow,geos:[]});
    batches.get(key).geos.push(geo);
    group.remove(mesh);mesh.geometry.dispose();
  }
  for(const {material,shadow,geos} of batches.values()) {
    const geometry=mergeGeometries(geos,false);
    geos.forEach(g=>g.dispose());
    const mesh=new THREE.Mesh(geometry,material);
    mesh.castShadow=shadow;mesh.receiveShadow=true;group.add(mesh);
  }
}
