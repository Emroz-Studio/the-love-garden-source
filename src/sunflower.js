import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const sunflowerPosition = { x: -9, z: 2 };

function grid(n, m, point) {
  const positions = [], uvs = [], indices = [];
  for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) {
    const u = i / n, v = j / m, p = point(u, v);
    positions.push(...p); uvs.push(u, v);
    if (i < n && j < m) {
      const a = j * (n + 1) + i, b = a + n + 1;
      indices.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function lettering(disk = false) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 512;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (disk) {
    const text = 'sun • soleil • sol • ';
    ctx.font = 'bold 22px Georgia, serif';
    ctx.strokeStyle='#613209';ctx.lineWidth=3;
    let index = 0;
    for (let a = 0, r = 4; r < 240; a += 12 / Math.max(8, r), r = 4 + a * 3.1) {
      ctx.save();
      ctx.translate(256 + Math.cos(a) * r, 256 + Math.sin(a) * r);
      ctx.rotate(a + Math.PI / 2);
      const letter=text[index++ % text.length];ctx.strokeText(letter,0,0);ctx.fillText(letter,0,0);
      ctx.restore();
    }
  } else {
    const words = ['sunlight', 'soleil', 'sol', 'sun', 'love'];
    ctx.font = 'bold italic 38px Georgia, serif';
    ctx.strokeStyle='#64390e';ctx.lineWidth=4;ctx.lineJoin='round';
    for (let row = 0; row < 12; row++) {
      const y = (row + .5) * 512 / 12;
      for (let col = -1; col < 5; col++) {
        const word=words[(row+col+6)%words.length], x=col*126+(row%2)*63;
        ctx.strokeText(word,x,y,122);ctx.fillText(word,x,y,122);
      }
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 4;
  return texture;
}

function ink(map, color) {
  const material=new THREE.MeshBasicMaterial({
    map, color, side: THREE.DoubleSide, transparent: true, alphaTest: .12,
    depthWrite: true, toneMapped: false, fog: false
  });
  // Keep the lettering legible when viewing the back of the sun-facing head.
  material.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
      vec2 textUv=vMapUv;
      if(dFdx(vMapUv.x)<0.) textUv.x=1.-textUv.x;
      diffuseColor*=texture2D(map,textUv);
    `);
  };
  return material;
}

export function sunflowerDirection(phase, target=new THREE.Vector3()) {
  return target.set(-.49, Math.max(.22, .29-phase*.67), -1).normalize();
}

export function addSunflower(scene) {
  const plant = new THREE.Group();
  plant.position.set(sunflowerPosition.x, .025, sunflowerPosition.z);
  scene.add(plant);
  const words = lettering(), centerWords = lettering(true);
  const gold = ink(words, '#ffe17b'), amber = ink(words, '#ffb947');
  const green = ink(words, '#9de79c'), center = ink(centerWords, '#eaa441');
  const stemCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0), new THREE.Vector3(.1, 1.2, .02),
    new THREE.Vector3(-.12, 2.3, -.05), new THREE.Vector3(0, 3.15, 0)
  ]);
  const stem = new THREE.TubeGeometry(stemCurve, 24, .11, 10, false);
  const uv = stem.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    const u = uv.getX(i), v = uv.getY(i);
    uv.setXY(i, v, u * 2);
  }
  plant.add(new THREE.Mesh(stem, green));
  for (const [side, height] of [[-1, 1.1], [1, 1.85]]) {
    plant.add(new THREE.Mesh(grid(8, 15, (u, v) => {
      const w = (u * 2 - 1) * Math.sin(v * Math.PI) * .37;
      return [side * v * 1.1, height + v * .55 + w, .13 * Math.sin(v * Math.PI) + w * .25];
    }), green));
  }
  const head = new THREE.Group();
  head.position.y = 3.15;
  plant.add(head);head.scale.setScalar(1.22);
  for (let layer = 0; layer < 2; layer++) {
    const petals = [];
    const count = layer ? 15 : 19;
    for (let i = 0; i < count; i++) {
      const angle = (i + layer * .5) / count * Math.PI * 2;
      petals.push(grid(6, 12, (u, v) => {
        const r = .38 + v * (layer ? .92 : 1.22);
        const width = (u * 2 - 1) * Math.sin(v * Math.PI) ** .7 * (layer ? .20 : .24);
        return [
          Math.cos(angle) * r - Math.sin(angle) * width,
          Math.sin(angle) * r + Math.cos(angle) * width,
          layer * .12 + Math.sin(v * Math.PI) * .12 - v * v * .12
        ];
      }));
    }
    const merged = mergeGeometries(petals);
    petals.forEach(g => g.dispose());
    head.add(new THREE.Mesh(merged, layer ? gold : amber));
  }
  const disk = new THREE.CircleGeometry(.51, 48);
  const diskMesh = new THREE.Mesh(disk, center);
  diskMesh.position.z = .19;
  head.add(diskMesh);
  const direction = new THREE.Vector3(), target = new THREE.Quaternion();
  const normal = new THREE.Vector3(0, 0, 1);
  const dayGold = new THREE.Color('#ffe17b'), nightGold = new THREE.Color('#ff9c66');
  const dayAmber = new THREE.Color('#ffb947'), nightAmber = new THREE.Color('#e781b9');
  return {
    group:plant, focus:new THREE.Vector3(sunflowerPosition.x,3.175,sunflowerPosition.z),
    update(phase, night, dt, reduced = false) {
      // Follow the same sun direction used by the sky. Hold the head above the horizon at night.
      sunflowerDirection(phase,direction);
      target.setFromUnitVectors(normal, direction);
      head.quaternion.slerp(target, reduced ? 1 : 1 - Math.exp(-dt * 1.4));
      gold.color.copy(dayGold).lerp(nightGold, night);
      amber.color.copy(dayAmber).lerp(nightAmber, night);
    }
  };
}
