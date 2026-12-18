// Movement rules are independent of rendering so they can be tested in Node.
export const streamX = z => 8 + 2.7 * Math.sin((z + 4) / 7);
export const places = {
  tree: { x:-12, z:-4, lookX:-15, lookZ:-8, name:'Blossom Tree', index:'06 / Blossom tree', description:'Explore the flowering canopy from every side.' },
  sunflower: { x:-7, z:5, lookX:-9, lookZ:2, name:'Sunflower Grove', index:'04 / Sunflower', description:'A sunflower woven from words follows the sun.' },
  bench: { x:-8, z:-5.35, lookX:-8, lookZ:-7, name:'Rainwater Bench', index:'05 / Lakeside', description:'Sit here to watch the rain fall over the lake.' },
  meadow: { x: -2.8, z: 10, lookX: -.3, lookZ: -1.5, name: 'Rose Meadow', index: '01 / Meadow', description: 'A rose woven from words, waiting to bloom.' },
  water: { x: 14, z: 0, lookX: 8, lookZ: -11, name: 'Water Garden', index: '02 / Stream', description: 'Follow the water toward the stone bridge.' },
  palace: { x: 15, z: -25.5, lookX: 15, lookZ: -30, name: 'Sunlit Palace', index: '03 / Palace', description: 'A quiet room beyond the garden bridge.' }
};
export function inWater(x,z) { return z > -22 && z < 34 && Math.abs(x-streamX(z)) < 2.2; }
export function bridgeHeight(x,z) {
  return x>=1.1 && x<=11.2 && Math.abs(z+11)<1.3 ? .23+1.2*Math.sin(Math.PI*(x-1.1)/10.1) : 0;
}
export function floorHeight(x,z) {
  const bridge=bridgeHeight(x,z);
  if(bridge) return bridge;
  if(x>9.1 && x<20.9 && z< -23.3 && z> -30.8) return .48;
  if(Math.abs(x-15)<2.4 && z<=-21.2 && z>=-23.3) return .22;
  return .015;
}
export function canWalk(x,z) {
  if(x < -39 || x > 39 || z < -35 || z > 30) return false;
  if((x+.3)**2+(z+1.5)**2<.75) return false;
  if (Math.abs(x+8)<1.4 && Math.abs(z+7)<.55) return false;
  if ((x+9)**2+(z-2)**2<.18) return false;
  if ((x+15)**2+(z+8)**2<.65) return false;
  // Palace walls, with an open doorway in the front.
  if(z < -23.35 && z > -30.9 && x>9.05 && x<20.95) {
    if(x<9.75 || x>20.25 || z< -30.25) return false;
    if(z> -24.1 && Math.abs(x-15)>1.13) return false;
  }
  // Bridge balustrades leave the two ends open.
  if(x>1.1 && x<11.2 && Math.abs(Math.abs(z+11)-1.29)<.16) return false;
  return true;
}
export function forward(yaw) { return { x: -Math.sin(yaw), z: -Math.cos(yaw) }; }
export function heading(dx,dz) { return Math.atan2(-dx,-dz); }
export function angleDelta(a,b) { return Math.atan2(Math.sin(b-a),Math.cos(b-a)); }
