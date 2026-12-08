import * as T from 'three';
import {junctionLots} from './junction_lots.mjs';

export function clearJunctionLots(city,inverse){
 for(const name of ['SM_Study_NonRetractable_City_Blocks','SM_Fixed_City_Horizontal_Ribbon_Windows','SM_Study_Roof_Planes']){
  const mesh=city.getObjectByName(name),g=mesh.geometry,p=g.attributes.position,idx=g.index;
  const m=inverse.clone().multiply(mesh.matrixWorld),v=new T.Vector3(),inside=new Uint8Array(p.count);
  for(let i=0;i<p.count;i++){
   v.fromBufferAttribute(p,i).applyMatrix4(m);
   inside[i]=junctionLots.some(([x,z,w,d])=>Math.abs(x-v.x)<w*.505+.3&&Math.abs(z-v.z)<d*.505+.3);
  }
  const keep=[];
  for(let i=0;i<(idx?.count??p.count);i+=3){
   const a=idx?idx.getX(i):i,b=idx?idx.getX(i+1):i+1,c=idx?idx.getX(i+2):i+2;
   if(!(inside[a]&&inside[b]&&inside[c]))keep.push(a,b,c);
  }
  g.setIndex(keep);
 }
}

// Split intersecting ground triangles at the four sides of each service well.
export function cutWells(mesh,inverse,wells){
 const g=mesh.geometry,p=g.attributes.position,idx=g.index,m=inverse.clone().multiply(mesh.matrixWorld);
 const local=new T.Matrix4().copy(m).invert(),keep=[],added=[];
 const coords=Array.from({length:p.count},(_,i)=>new T.Vector3().fromBufferAttribute(p,i).applyMatrix4(m));
 for(let i=0;i<(idx?.count??p.count);i+=3){
  const ids=[0,1,2].map(j=>idx?idx.getX(i+j):i+j);
  const tri=ids.map(j=>coords[j]);
  let parts=[tri],changed=false;
  for(const w of wells){
   if(tri.every(v=>v.x<w.x-w.bound)||tri.every(v=>v.x>w.x+w.bound)||tri.every(v=>v.z<w.z-w.bound)||tri.every(v=>v.z>w.z+w.bound))continue;
   const next=[];
   for(const poly of parts){
    let rest=poly;const outside=[];
    for(const [a,b,c] of w.planes){
     const inn=[],out=[];
     for(let j=0;j<rest.length;j++){
      const v=rest[j],u=rest[(j+1)%rest.length],fv=a*v.x+b*v.z-c,fu=a*u.x+b*u.z-c;
      (fv<=0?inn:out).push(v);
      if((fv<=0)!==(fu<=0)){const hit=v.clone().lerp(u,fv/(fv-fu));inn.push(hit);out.push(hit);}
     }
     if(out.length>=3)outside.push(out);rest=inn;
     if(rest.length<3)break;
    }
    if(rest.length>=3){changed=true;next.push(...outside);}else next.push(poly);
   }
   parts=next;
  }
  if(!changed){keep.push(...ids);continue;}
  for(const poly of parts)for(let j=1;j+1<poly.length;j++)for(const v of [poly[0],poly[j],poly[j+1]])added.push(...v.clone().applyMatrix4(local).toArray());
 }
 if(!added.length&&keep.length===(idx?.count??p.count))return;
 const positions=new Float32Array(p.array.length+added.length);positions.set(p.array);positions.set(added,p.array.length);
 g.setAttribute('position',new T.BufferAttribute(positions,3));for(let j=0;j<added.length/3;j++)keep.push(p.count+j);
 g.setIndex(keep);g.deleteAttribute('normal');g.computeVertexNormals();
}
