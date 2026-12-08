import * as T from 'three';
import {courtParcels} from './court_parcels.mjs';

// Width and depth stay within the reserved footprint; every layer of a house
// receives the same proportions so the window bands meet the facade.
const proportions=[
 [1,.81,.94],[.78,1.16,.88],[.96,.94,.76],[.88,1.08,.99],
 [.85,.86,.83],[.96,1.18,.93],[1,.96,.9]
];
// Undo the baked foothill yaw as one rigid transform for walls, roofs and glazing.
function straightenFrontage(base){
 const cells=new Map();
 for(const [u,v,w,d,degrees] of courtParcels.turns){
  const angle=degrees*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle);
  const lot={u,v,w,d,c,s};
  for(let i=Math.floor((u-w/2-1)/64);i<=Math.floor((u+w/2+1)/64);i++)
   for(let j=Math.floor((v-d/2-1)/64);j<=Math.floor((v+d/2+1)/64);j++){
    const key=i+','+j;if(!cells.has(key))cells.set(key,[]);cells.get(key).push(lot);
   }
 }
 const p=base.attributes.position,n=base.attributes.normal;
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),z=p.getZ(i),lots=cells.get(Math.floor(x/64)+','+Math.floor(z/64));
  if(!lots)continue;
  for(const {u,v,w,d,c,s} of lots){
   const dx=x-u,dz=z-v;
   if(Math.abs(dx)>w/2+.6||Math.abs(dz)>d/2+.6)continue;
   p.setXYZ(i,u+c*dx-s*dz,p.getY(i),v+s*dx+c*dz);
   const nx=n.getX(i),nz=n.getZ(i);
   n.setXYZ(i,c*nx-s*nz,n.getY(i),s*nx+c*nz);break;
  }
 }
}
export function fillCourtNeighborhoods(city,streetFrame){
 const inverse=streetFrame.matrixWorld.clone().invert();
 const {types,placements}=courtParcels;
 for(const name of ['SM_Study_NonRetractable_City_Blocks','SM_Fixed_City_Horizontal_Ribbon_Windows','SM_Study_Roof_Planes']){
  const source=city.getObjectByName(name);
  const material=source.material.clone();
  material.userData.courtAtlas=true;
  const base=source.geometry.clone().applyMatrix4(inverse.clone().multiply(source.matrixWorld));
  straightenFrontage(base);
  const aligned=base.clone().applyMatrix4(source.matrixWorld.clone().invert().multiply(streetFrame.matrixWorld));
  source.geometry=aligned;
  const pos=base.attributes.position,idx=base.index;
  const indices=types.map(()=>[]);
  const bins=new Map();
  const key=(x,z)=>Math.floor(x/64)+','+Math.floor(z/64);
  types.forEach(([u,v,w,d],t)=>{
   for(let x=Math.floor((u-w/2-1)/64);x<=Math.floor((u+w/2+1)/64);x++){
    for(let z=Math.floor((v-d/2-1)/64);z<=Math.floor((v+d/2+1)/64);z++){
     const k=x+','+z;if(!bins.has(k))bins.set(k,[]);bins.get(k).push(t);
    }
   }
  });
  for(let i=0;i<(idx?.count??pos.count);i+=3){
   const a=idx?idx.getX(i):i;
   const candidates=bins.get(key(pos.getX(a),pos.getZ(a)));if(!candidates)continue;
   const b=idx?idx.getX(i+1):i+1,c=idx?idx.getX(i+2):i+2;
   for(const t of candidates){
    const [u,v,w,d]=types[t];
    if([a,b,c].every(j=>Math.abs(pos.getX(j)-u)<=w/2+.55&&Math.abs(pos.getZ(j)-v)<=d/2+.55)){
     indices[t].push(a,b,c);break;
    }
   }
  }
  const models=indices.map((list,t)=>{
   if(!list.length)throw Error('Missing residential donor '+t+' in '+name);
   const g=new T.BufferGeometry();
   for(const [key,attr] of Object.entries(base.attributes)){
    const data=new Float32Array(list.length*attr.itemSize);
    list.forEach((j,i)=>{for(let k=0;k<attr.itemSize;k++)data[i*attr.itemSize+k]=attr.getComponent(j,k)});
    g.setAttribute(key,new T.BufferAttribute(data,attr.itemSize));
   }
   // The fixed-city finish atlas predates these four residential blocks.
   // Keep the donor building's palette across the entire copied envelope.
   const donor=streetFrame.localToWorld(new T.Vector3(types[t][0],0,types[t][1]));
   const uv=new Float32Array(list.length*2);
   for(let i=0;i<list.length;i++){uv[i*2]=donor.x/2560+.5;uv[i*2+1]=donor.z/2560+.5;}
   g.setAttribute('courtAtlasUv',new T.BufferAttribute(uv,2));
   return g.translate(-types[t][0],0,-types[t][1]);
  });
  base.dispose();
  for(const [u,v,t] of placements){
   const mesh=new T.Mesh(models[t],material);mesh.name=name+'_Infill';
   mesh.castShadow=source.castShadow;mesh.receiveShadow=source.receiveShadow;
   mesh.scale.fromArray(proportions[T.MathUtils.euclideanModulo(u*13+v*17+t*23,proportions.length)]);
   mesh.position.set(u,0,v);streetFrame.add(mesh);
  }
 }
}
