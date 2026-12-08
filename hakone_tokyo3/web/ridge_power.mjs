import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// One batched silhouette follows the high ground behind the city.
export function installRidgeLine(scene,ground){
 const members=[],up=new T.Vector3(0,1,0);
 const segment=(a,b,color,radius=.23)=>{
  const start=new T.Vector3(...a),end=new T.Vector3(...b),axis=end.clone().sub(start);
  const tube=new T.CylinderGeometry(radius,radius,axis.length(),5,1,true);
  tube.applyQuaternion(new T.Quaternion().setFromUnitVectors(up,axis.normalize()));
  const mid=start.lerp(end,.5);tube.translate(mid.x,mid.y,mid.z);
  const tint=new T.Color(color),rgb=new Float32Array(tube.attributes.position.count*3);
  for(let i=0;i<rgb.length;i+=3)tint.toArray(rgb,i);
  tube.setAttribute('color',new T.BufferAttribute(rgb,3));members.push(tube);
 };
 let previous;
 for(let i=0;i<13;i++){
  const x=-3100+i*480;
  let z=-3500;
  for(let candidate=-3800;candidate<-3050;candidate+=60){
   if(ground(x,candidate)>ground(x,z))z=candidate;
  }
  const y=ground(x,z);
  if(!Number.isFinite(y)){previous=null;continue;}
  const feet=[[-1,-1],[1,-1],[1,1],[-1,1]];
  const corner=(k,j)=>{
   const px=x+feet[k][0]*(7-j),pz=z+feet[k][1]*(7-j);
   return [px,j===0?(ground(px,pz)??y)-.6:y+j*8,pz];
  };
  for(let j=0;j<6;j++)for(let k=0;k<4;k++){
   const n=(k+1)%4,c=j%2?0x886f68:0x858b8a;
   segment(corner(k,j),corner(k,j+1),c,.36);
   segment(corner(k,j),corner(n,j+1),c);
   segment(corner(k,j+1),corner(n,j),c);
   segment(corner(k,j),corner(n,j),c);
  }
  const hooks=[];
  for(const h of [32,43])for(const side of [-1,1]){
   const end=[x,y+h,z+side*13];
   segment([x,y+h,z],end,0x939795);segment([x,y+h-7,z],end,0x827875);
   hooks.push(end);
  }
  if(previous)hooks.forEach((b,k)=>{
   const a=previous[k];let last=a;
   for(let j=1;j<=12;j++){
    const t=j/12,p=a.map((v,n)=>v+(b[n]-v)*t-(n===1?48*t*(1-t):0));
    segment(last,p,0x656c71,.115);last=p;
   }
  });
  previous=hooks;
 }
 if(!members.length)return;
 const geometry=mergeGeometries(members);
 members.forEach(part=>part.dispose());
 const line=new T.Mesh(geometry,new T.MeshStandardMaterial({vertexColors:true,roughness:.92}));
 line.name='Hakone ridge transmission line';scene.add(line);
}
