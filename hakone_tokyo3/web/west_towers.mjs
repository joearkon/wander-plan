import * as T from 'three';

// Rear-left parcel in the miniature reference. Keep its two small outbuildings,
// perimeter annexes and lift deck in their original material batches.
export function installWestTowers(root, tower, approved, mounts) {
 const replaced=tower.buildings.filter(b=>['A1','A2','A3','A4'].includes(b.id));
 // A4's stepped return walls and louvres extend beyond its recorded slab.
 const inside=(x,z,b)=>Math.abs(x-b.x)<=b.w/2+(b.id==='A4'?8:2) && Math.abs(z+b.y)<=b.d/2+2;
 const inverse=root.matrixWorld.clone().invert();
 root.traverse(mesh=>{
  if(!mesh.isMesh)return;
  const g=mesh.geometry,pos=g.attributes.position,idx=g.index;
  const local=inverse.clone().multiply(mesh.matrixWorld),p=new T.Vector3();
  const lot=new Int8Array(pos.count);
  for(let i=0;i<pos.count;i++){
   p.fromBufferAttribute(pos,i).applyMatrix4(local);
   lot[i]=replaced.findIndex(b=>inside(p.x,p.z,b))+1;
  }
  const count=idx?.count??pos.count,keep=[];
  for(let i=0;i<count;i+=3){
   const a=idx?idx.getX(i):i,b=idx?idx.getX(i+1):i+1,c=idx?idx.getX(i+2):i+2;
   if(!lot[a]||lot[a]!==lot[b]||lot[a]!==lot[c])keep.push(a,b,c);
  }
  if(keep.length!==count)g.setIndex(keep);
 });
 tower.beacons=tower.beacons.filter(([x,y])=>!replaced.some(b=>inside(x,-y,b)));
 const group=approved;
 // Face the parcel's +Z street. Offset the enlarged cluster into the clear
 // space between the existing annexes and the two retained outbuildings.
 group.position.set(20,.22,-8);group.scale.set(1.02,1.50,1.02);
 group.rotation.y=0;group.updateMatrixWorld(true);
 const ceramicNames=new Set(['Weathered pearl','Weathered silver','Weathered chalk','Pale panel edge','Cool ceramic','Pier porcelain']);
 const cream=0xf4efdf, grey=0xc6cdd1;
 const bodyTones=[grey,cream,grey,cream,grey,cream,grey];
 const finishes=new Map();
 for(const model of group.children){
  const tone=bodyTones[Number(model.name.slice(0,2))-1];
  model.traverse(part=>{
   if(!part.isMesh||!ceramicNames.has(part.material.name))return;
   if(!finishes.has(tone)){
    const material=part.material.clone();
    material.map=null;
    material.color.setHex(tone);
    material.name='West Porcelain '+tone;
    finishes.set(tone,material);
   }
   part.material=finishes.get(tone);
  });
 }
 // The three additional serials follow the original 57 so other parcels keep theirs.
 const ids=['A1','A2','A3','A4','A7','A8','A9'];
 const added=[];
 for(const model of group.children){
  const n=Number(model.name.slice(0,2)),id=ids[n-1];
  const bounds=new T.Box3().setFromObject(model),center=bounds.getCenter(new T.Vector3());
  const dims=bounds.getSize(new T.Vector3());
  added.push({id,x:center.x,y:-center.z,w:dims.x,d:dims.z,height:bounds.max.y});
  const [w,d,h]=model.userData.fascia;
  const faces=[1,-1,2,-2].map(facing=>{
   const side=Math.abs(facing)===2,sign=Math.sign(facing);
   const at=new T.Vector3(side?sign*(w/2+.07):0,h,side?0:sign*(d/2+.07)).applyMatrix4(model.matrixWorld);
   return [at.x,at.y,at.z,facing,Math.min(13,(side?d:w)*.43)*group.scale.x];
  });
  const mount=mounts.find(row=>row[0]===id);
  if(mount)mount.splice(1,mount.length-1,...faces);else mounts.push([id,...faces]);
  model.traverse(o=>{
   if(!o.isMesh||o.material.name!=='Red beacon')return;
   // Each group of adjacent lens vertices belongs to one roof light.
   const pos=o.geometry.attributes.position,p=new T.Vector3(),lights=new Map();
   for(let i=0;i<pos.count;i++){
    p.fromBufferAttribute(pos,i).applyMatrix4(o.matrixWorld);
    const key=[...lights.keys()].find(k=>Math.hypot(k.x-p.x,k.z-p.z)<1.5);
    if(key)key.y=Math.max(key.y,p.y);else lights.set(p.clone(),true);
   }
   for(const v of lights.keys())tower.beacons.push([v.x,-v.z,v.y]);
  });
 }
 tower.buildings=[...added,...tower.buildings.filter(b=>!replaced.includes(b))];
 tower.height=Math.max(tower.height,...added.map(b=>b.height));
 tower.travel=tower.height+8;
 root.add(group);root.updateWorldMatrix(true,true);
}
