import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export function seededRandom(seed = 37) {
  return () => {
    seed |= 0;
    seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

const up = new THREE.Vector3(0, 1, 0);
const v = (x, y, z) => new THREE.Vector3(x, y, z);

// Build a single vertex-colored geometry from small botanical parts.
export function coloredGeometry(parts) {
  const geometries = parts.map(({ geometry, color, position, scale, rotation, quaternion }) => {
    const g = geometry.clone();
    const matrix = new THREE.Matrix4().compose(
      position || v(0, 0, 0),
      quaternion || new THREE.Quaternion().setFromEuler(new THREE.Euler(...(rotation || [0, 0, 0]))),
      scale || v(1, 1, 1)
    );
    g.applyMatrix4(matrix);
    const c = new THREE.Color(color);
    const colors = new Float32Array(g.attributes.position.count * 3);
    for (let i = 0; i < colors.length; i += 3) c.toArray(colors, i);
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    // Normalize attributes and indexing for merging.
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    return g.index ? g.toNonIndexed() : g;
  });
  const merged = mergeGeometries(geometries, false);
  geometries.forEach(g => g.dispose());
  return merged;
}

export function segmentPart(a, b, radius, color, tip = radius * .75, sides = 5) {
  const direction = b.clone().sub(a);
  return {
    geometry: new THREE.CylinderGeometry(tip, radius, direction.length(), sides),
    color,
    position: a.clone().add(b).multiplyScalar(.5),
    quaternion: new THREE.Quaternion().setFromUnitVectors(up, direction.normalize())
  };
}

const orb = new THREE.SphereGeometry(1, 6, 4);
function flowerGeometry(kind) {
  const parts = [];
  const stem = '#548241';
  const add = (geometry, color, position, scale, rotation) => parts.push({ geometry, color, position, scale, rotation });
  const egg = (color, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) =>
    add(orb, color, v(x, y, z), v(sx, sy, sz), [rx, ry, rz]);
  const height = kind === 'lavender' ? .92 : kind === 'lily' ? .82 : .62;
  parts.push(segmentPart(v(0, 0, 0), v(.035, height, 0), .018, stem, .012));
  egg('#648c47', -.10, .22, 0, .15, .037, .057, 0, 0, -.48);
  egg('#789b4c', .12, .34, 0, .16, .035, .057, 0, 0, .48);
  if (kind === 'lavender') {
    for (let row = 0; row < 5; row++) {
      for (let j = 0; j < 3; j++) {
        const a = j * Math.PI * 2 / 3 + row * .9;
        const r = .065 * (1 - row / 8);
        egg(row % 2 ? '#a893ec' : '#8372cb', .035 + Math.cos(a) * r, .64 + row * .055, Math.sin(a) * r, .065, .082, .063);
      }
    }
  } else if (kind === 'lily') {
    // Six cupped petals, with a gentle recurved tip and visible stamens.
    for (let j=0;j<6;j++) {
      const a=j*Math.PI/3, ca=Math.cos(a), sa=Math.sin(a), p=[], ix=[];
      const rows=7, cols=4;
      for(let u=0;u<=rows;u++) for(let w=0;w<=cols;w++) {
        const t=u/rows, s=w/cols*2-1, r=.025+.26*t;
        const width=.069*Math.pow(Math.sin(Math.PI*t),.8)*s;
        p.push(.035+ca*r-sa*width,height+.20*Math.sin(t*Math.PI*.76)+.026*s*s*Math.sin(Math.PI*t),sa*r+ca*width);
        if(u<rows&&w<cols){const q=u*(cols+1)+w;ix.push(q,q+1,q+cols+1,q+1,q+cols+2,q+cols+1);}
      }
      const petal=new THREE.BufferGeometry();
      petal.setAttribute('position',new THREE.Float32BufferAttribute(p,3));petal.setIndex(ix);petal.computeVertexNormals();
      add(petal,j%2?'#f47778':'#f9918b',v(0,0,0),v(1,1,1));
      const end=v(.035+ca*.15,height+.22,sa*.15);
      parts.push(segmentPart(v(.035,height,0),end,.007,'#f6ad69',.004,4));
      egg('#ffdb84',end.x,end.y,end.z,.019,.027,.019);
    }
    egg('#f0b650',.035,height+.025,0,.07,.045,.07);
  } else {
    const tulip = kind === 'tulip';
    const color = kind === 'daisy' ? '#fff1d1' : '#ed8bad';
    const count = tulip ? 5 : 8;
    for (let j = 0; j < count; j++) {
      const a = j * Math.PI * 2 / count;
      const petal=new THREE.PlaneGeometry(1,1,4,6);
      const pos=petal.attributes.position;
      for(let i=0;i<pos.count;i++){
        const u=pos.getY(i)+.5,w=pos.getX(i)*2;
        const arc=Math.sin(u*Math.PI);
        const side=w*(tulip?.105:.064)*Math.pow(arc,.46);
        const r=tulip?.024+.126*Math.sin(u*2.22):.034+.225*u;
        const lift=tulip?.28*u:.048*arc-.023*u+.014*Math.sin(j*4)*u;
        pos.setXYZ(i,.035+Math.cos(a)*r-Math.sin(a)*side,height+lift+.027*arc*w*w,Math.sin(a)*r+Math.cos(a)*side);
      }
      petal.computeVertexNormals();
      parts.push({geometry:petal,color:j%2?color:(tulip?'#ffb3bf':'#fffaf2')});
    }
    egg('#eeb953', .035, height + .025, 0, .09, .065, .09);
  }
  return coloredGeometry(parts);
}

function grassGeometry() {
  const positions = [], colors = [];
  const bottom = new THREE.Color('#3b6631'), top = new THREE.Color('#91a94e');
  for (let j = 0; j < 5; j++) {
    const a = j * 2.4, x = Math.cos(a) * .09, z = Math.sin(a) * .09;
    const dx = Math.cos(a) * .12, dz = Math.sin(a) * .12;
    const h = .28 + (j % 3) * .075, wx = Math.sin(a) * .027, wz = -Math.cos(a) * .027;
    const pts = [[x-wx,0,z-wz],[x+wx,0,z+wz],[x+dx*.4,h*.62,z+dz*.4],
      [x-wx,0,z-wz],[x+dx*.4,h*.62,z+dz*.4],[x+dx,h,z+dz]];
    pts.forEach((p, i) => {
      positions.push(...p);
      const c = i === 0 || i === 1 || i === 3 ? bottom : top;
      colors.push(c.r, c.g, c.b);
    });
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  g.computeVertexNormals();
  return g;
}

function instances(geometry, material, transforms) {
  const mesh = new THREE.InstancedMesh(geometry, material, transforms.length);
  const dummy = new THREE.Object3D();
  transforms.forEach((t, i) => {
    dummy.position.set(t.x, t.y || 0, t.z);
    dummy.rotation.set(t.rx || 0, t.r || 0, t.rz || 0);
    dummy.scale.setScalar(t.s || 1);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
  });
  mesh.instanceMatrix.needsUpdate = true;
  mesh.receiveShadow = true;
  return mesh;
}

export function addMeadow(scene, isClear, random, time, lowPower=false, night={value:0}) {
  const plantMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .83, side: THREE.DoubleSide });
  plantMat.onBeforeCompile = shader => {
    shader.uniforms.uGardenTime = time;
    shader.uniforms.uPlantNight = night;
    shader.fragmentShader = 'uniform float uPlantNight;\n' + shader.fragmentShader.replace(
      '#include <emissivemap_fragment>', `
      #include <emissivemap_fragment>
      float bloom = max(smoothstep(.04,.27,vColor.r-vColor.g),smoothstep(.07,.28,vColor.b-vColor.g));
      totalEmissiveRadiance += vColor.rgb * uPlantNight * (.025 + .40 * bloom);
      `);
    shader.vertexShader = 'uniform float uGardenTime;\n' + shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      float seed = fract(sin(dot(instanceMatrix[3].xz, vec2(12.9898, 78.233))) * 43758.5453);
      float age = uGardenTime - seed * 2.2;
      float growth = smoothstep(0., 1.7, age);
      float opening = smoothstep(1.1, 2.9, age);
      float petal = smoothstep(.42, .82, position.y);
      transformed.xz *= mix(.12 + .88*growth, .12 + .88*opening, petal);
      transformed.y += length(position.xz)*petal*(1.-opening)*.65;
      transformed.y *= max(.025, growth);
      transformed.x += sin(uGardenTime * 1.6 + instanceMatrix[3].x * .7 + instanceMatrix[3].z * .4) * .055 * position.y * position.y * growth;
    `);
  };
  const types = ['daisy', 'tulip', 'lavender', 'lily'];
  const batches = types.map(() => []);
  // Patches of species give the meadow natural color regions.
  for (let patch = 0; patch < (lowPower ? 50 : 110); patch++) {
    const cx = (random() - .5) * 69, cz = 24 - random() * 66;
    const type = Math.floor(random() * types.length);
    const count = 9 + Math.floor(random() * 13);
    for (let j = 0; j < count; j++) {
      const a = random() * Math.PI * 2, r = Math.sqrt(random()) * (1.5 + random() * 2.2);
      const x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r;
      if (!isClear(x, z)) continue;
      batches[type].push({ x, z, y: .015, r: random() * 6.28, s: .58 + random() * .6 });
    }
  }
  types.forEach((type, i) => {
    const mesh=instances(flowerGeometry(type),plantMat,batches[i]);mesh.name=type;scene.add(mesh);
  });
  const grass = [];
  for (let i = 0; i < (lowPower ? 5000 : 16000); i++) {
    const x = (random() - .5) * 76, z = 28 - random() * 73;
    if (isClear(x, z)) grass.push({ x, z, y: .012, r: random() * 6.28, s: .45 + random() * .85 });
  }
  const grassMesh=instances(grassGeometry(),plantMat,grass);grassMesh.name='grass';scene.add(grassMesh);
}

// Detailed illustrated flower beds add a soft, painterly layer around the 3D plants.
export function addFlowerBeds(scene, isClear, random, time) {
  const map = new THREE.TextureLoader().load('/assets/wildflower-cluster.png');
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  const material = new THREE.MeshBasicMaterial({
    map, side: THREE.DoubleSide, alphaTest: .34, alphaToCoverage: true,
    toneMapped: false
  });
  material.onBeforeCompile = shader => {
    shader.uniforms.uBedTime = time;
    shader.vertexShader = 'uniform float uBedTime;\n' + shader.vertexShader
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n')
      .replace('#include <project_vertex>', `
        vec3 base = instanceMatrix[3].xyz;
        float sx = length(instanceMatrix[0].xyz);
        float sy = length(instanceMatrix[1].xyz);
        vec3 facing = normalize(vec3(cameraPosition.x-base.x, 0., cameraPosition.z-base.z));
        vec3 right = normalize(cross(vec3(0.,1.,0.), facing));
        float seed = fract(sin(dot(base.xz,vec2(12.9898,78.233)))*43758.5453);
        float grow = max(.015, smoothstep(seed*2., seed*2.+1.4, uBedTime));
        float height = position.y * sy * grow;
        vec3 wp = base + right * (position.x*sx + sin(uBedTime*1.4+seed*20.)*.024*position.y*position.y)
          + vec3(0., height, 0.);
        vec4 mvPosition = viewMatrix * vec4(wp,1.);
        gl_Position = projectionMatrix * mvPosition;
      `);
  };
  const spots=[];
  // Clusters frame the path and stream, with quieter gaps for walking.
  const anchors=[[-7,13], [2,13], [-7,8], [2,8], [-7,2], [3,2], [-6,-5],
    [1,-6], [5,-5], [12,-3], [15,3], [15,10], [19,-9], [1,-16], [20,-17], [-12,-13]];
  for(const [cx,cz] of anchors) for(let j=0;j<3;j++) {
    const x=cx+(random()-.5)*2.8,z=cz+(random()-.5)*2.8;
    if(isClear(x,z)) spots.push({x,z,s:.8+random()*.68});
  }
  const geo=new THREE.PlaneGeometry(1.4,1.45);
  geo.translate(0,.725,0);
  const mesh=new THREE.InstancedMesh(geo,material,spots.length);
  const dummy=new THREE.Object3D();
  spots.forEach(({x,z,s},i)=>{
    dummy.position.set(x,.02,z); dummy.scale.set(s,s,1); dummy.updateMatrix();
    mesh.setMatrixAt(i,dummy.matrix);
    mesh.setColorAt(i,new THREE.Color(['#fff6e4','#ffe9f2','#e8eaff','#fff0dd'][i%4]));
  });
  mesh.frustumCulled=false; scene.add(mesh);
  return material;
}
