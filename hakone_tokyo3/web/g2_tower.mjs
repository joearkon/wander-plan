import * as T from 'three';

// The old tower shares its material meshes with the other five G buildings.
export function replaceG2(root, tower, approved, labels){
 const b=tower.buildings.find(building=>building.id==='G2');
 const inverse=root.matrixWorld.clone().invert(),p=new T.Vector3();
 root.traverse(mesh=>{
  if(!mesh.isMesh)return;
  const g=mesh.geometry,positions=g.attributes.position,idx=g.index;
  const local=inverse.clone().multiply(mesh.matrixWorld),keep=[];
  const count=idx?.count??positions.count;
  for(let i=0;i<count;i+=3){
   const tri=[0,1,2].map(k=>idx?idx.getX(i+k):i+k);
   const inside=tri.every(k=>{
    p.fromBufferAttribute(positions,k).applyMatrix4(local);
    return Math.abs(p.x-b.x)<=b.w/2+.35&&Math.abs(p.z+b.y)<=b.d/2+.35;
   });
   if(!inside)keep.push(...tri);
  }
  if(keep.length<count)g.setIndex(keep);
 });
 approved.name='G2 | triangular tower';
 approved.position.set(b.x,.22,-b.y);
 labels.add(approved);
 approved.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true;});
 tower.beacons=tower.beacons.filter(([x,y])=>Math.abs(x-b.x)>b.w/2||Math.abs(y-b.y)>b.d/2);
 for(const [x,y] of [[-34,27],[34,27],[0,-35]]){
  tower.beacons.push([b.x+x,b.y+y,253+(y+27)*.29+3.92]);
 }
}

// Project the two ink stencils onto the sloping, solid cheek panels.
// Coordinates are in the G platform's local Three.js frame.
export function g2Stencil(b,side){
 const v=(x,y,z)=>new T.Vector3(b.x+side*x,z+.22,-b.y-y);
 const a=v(34,-36.9,2.08),end=v(41,21,2.08),peak=v(6,-22,105);
 const right=end.clone().sub(a).normalize().multiplyScalar(side);
 const up=peak.clone().sub(a);up.addScaledVector(right,-up.dot(right)).normalize();
 const center=a.clone().lerp(end,.36).lerp(peak,.28);
 center.addScaledVector(new T.Vector3().crossVectors(right,up),.18);
 return (u,w)=>center.clone().addScaledVector(right,(u-.5)*26).addScaledVector(up,(w-.5)*6.5);
}

