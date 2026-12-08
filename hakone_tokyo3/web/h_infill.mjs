import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// Coordinates in the H lift parcel, before its rotation into the street grid.
const sites=[
 ['H8',35,-117,45,30,96],
 ['H9',103,3,32,30,118],
 ['H10',-99,-28,42,27,139],
];
const annexes=[
 ['H-S05',-100.24,-27.64,27.30,13.96,26],
 ['H-S11',55.47,-123.27,29.28,16.27,33],
 ['H-S14',19.53,-121.84,17.61,19.72,16],
 ['H-S18',114.74,-8.36,29.97,15.77,8],
 ['H-S29',94.68,9.47,13.17,12.78,20],
];

export function installHInfill(root,tower,mounts){
 const inverse=root.matrixWorld.clone().invert(),materials=new Map();
 root.traverse(o=>{
  if(!o.isMesh)return;
  materials.set(o.material.name,o.material);
  const g=o.geometry,p=g.attributes.position,idx=g.index;
  const matrix=inverse.clone().multiply(o.matrixWorld),v=new T.Vector3();
  const hits=new Uint8Array(p.count);
  for(let i=0;i<p.count;i++){
   v.fromBufferAttribute(p,i).applyMatrix4(matrix);
   if(v.y>.045)hits[i]=1+annexes.findIndex(([,x,y,w,d,h])=>
    Math.abs(v.x-x)<w/2+.9&&Math.abs(v.z+y)<d/2+.9&&v.y<h+8);
  }
  const keep=[],count=idx?.count??p.count;
  for(let i=0;i<count;i+=3){
   const a=idx?idx.getX(i):i,b=idx?idx.getX(i+1):i+1,c=idx?idx.getX(i+2):i+2;
   if(!hits[a]||hits[a]!==hits[b]||hits[a]!==hits[c])keep.push(a,b,c);
  }
  if(keep.length!==count)g.setIndex(keep);
 });
 const batches=[[],[],[]];
 function box(mat,x,y,z,w,d,h){
  const g=new T.BoxGeometry(w,h,d);
  g.deleteAttribute('uv');g.clearGroups();
  batches[mat].push(g.translate(x,z+h/2,-y));
 }
 function floors(x,y,w,d,base,top,split){
  box(0,x,y,base,w,d,top-base);
  for(let z=base+3;z<top-5;z+=4.6){
   for(const side of [-1,1]){
    if(split){
     for(const k of [-.22,.22])box(1,x+k*w,y+side*d/2,z,w*.36,.24,2.55);
    }else box(1,x,y+side*d/2,z,w*.80,.24,2.2);
    box(1,x+side*w/2,y,z,.24,d*.74,2.2);
   }
  }
 }
 for(const [id,x,y,w,d,h] of sites){
  const stepped=id==='H10',shoulder=stepped?h*.64:h-9,roof=h-9;
  floors(x,y,w,d,.12,shoulder,id==='H9');
  const cx=stepped?x-w*.13:x,rw=stepped?w*.74:w;
  if(stepped)floors(cx,y,rw,d,shoulder,roof,false);
  box(2,cx,y,roof,rw*.94,d*.94,.36);
  box(0,cx-rw*.06,y+d*.03,roof+.36,rw*.63,d*.63,7.4);
  for(let j=0;j<7;j++)box(2,cx-rw*.06,y+(j-3)*d*.071,roof+7.76,rw*.47,d*.039,1);
  box(0,cx+rw*.33,y+d*.32,roof+.36,2.2,2.2,8.64);
  tower.beacons.push([cx+rw*.33,y+d*.32,h]);
  tower.buildings.push({id,x,y,w,d,height:h});
  mounts.push([id,...[-1,1].map(s=>[cx,roof-2,-y+s*(d/2+.05),s,Math.min(13,rw*.42)])]);
 }
 for(const [i,key] of ['M_Porcelain_Blockout','M_Lift_Glass','M_Central_Recess_Metal'].entries()){
  const material=materials.get(key);
  if(!material)throw Error('Missing H parcel material '+key);
  const mesh=new T.Mesh(mergeGeometries(batches[i],false),material);
  root.add(mesh);
 }
 for(let i=mounts.length-1;i>=0;i--)if(annexes.some(([id])=>id===mounts[i][0]))mounts.splice(i,1);
 tower.annexCount-=annexes.length;
 root.updateWorldMatrix(true,true);
}
