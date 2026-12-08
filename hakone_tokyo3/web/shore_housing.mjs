import {homeLight} from './home_lights.mjs';
import {kit} from './city_life.mjs?v=043';
import {railVerge} from './city_rail.mjs';
import * as T from 'three';
import {groundAt} from './lift.mjs?v=041';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// Fill small parcels along the two shore streets behind the dome.
export function shoreHousing(city,dem){
 const blocked=new Set(),edges=[],step=6;
 const key=(i,j)=>i+':'+j;
 function area(x,z,r,write=false){
  for(let i=Math.floor((x-r)/step);i<=Math.floor((x+r)/step);i++)
   for(let j=Math.floor((z-r)/step);j<=Math.floor((z+r)/step);j++){
    if(write)blocked.add(key(i,j));else if(blocked.has(key(i,j)))return true;
   }
  return false;
 }
 city.updateMatrixWorld(true);
 const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3();
 city.traverse(o=>{
  if(!o.isMesh)return;
  const road=/^SM_(Context_Centerlines|OSM_Hakone_Roads)/.test(o.name);
  if(!road&&!/^SM_(OSM_Context_Footprints|Inferred_Frontage|Suburban_Roofs|Collector_District_Dome|Park_Woodland|Lake_Ashi)/.test(o.name))return;
  const g=o.geometry,p=g.attributes.position,id=g.index;
  for(let i=0;i<(id?.count??p.count);i+=3){
   for(const [k,v] of [[0,a],[1,b],[2,c]])v.fromBufferAttribute(p,id?id.getX(i+k):i+k).applyMatrix4(o.matrixWorld);
   const x=(a.x+b.x+c.x)/3,z=(a.z+b.z+c.z)/3;
   if(x< -1500||x> -240||z<810||z>1850)continue;
   // Rasterize occupied triangles, including thin road strips.
   const count=Math.max(1,Math.ceil(Math.max(a.distanceTo(b),a.distanceTo(c),b.distanceTo(c))/step));
   for(let m=0;m<=count;m++)for(let n=0;n<=count-m;n++){
    const u=m/count,v=n/count;area(a.x+(b.x-a.x)*u+(c.x-a.x)*v,a.z+(b.z-a.z)*u+(c.z-a.z)*v,0,true);
   }
   if(road){
    const [l,r]=[[a,b],[b,c],[c,a]].sort((u,v)=>v[0].distanceToSquared(v[1])-u[0].distanceToSquared(u[1]))[0];
    if(l.distanceTo(r)>13)edges.push([l.clone(),r.clone()]);
   }
  }
 });
 const parts=[];let houses=0;
 for(const [a,b] of edges){
  const dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz),nx=-dz/len,nz=dx/len;
  for(let d=5;d<len;d+=17)for(const setback of [-21,21,-35,35,-49,49]){
   const x=a.x+dx*d/len+nx*setback,z=a.z+dz*d/len+nz*setback;
   if(houses>=180||x< -1440||x> -300||z<866||z>1770||Math.hypot(x+965,z-992)<67||railVerge(x,z,10)||area(x,z,8))continue;
   const base=[[-7,-7],[7,-7],[-7,7],[7,7]].map(([u,v])=>groundAt(dem,x+u,z+v));
   const hi=Math.max(...base),lo=Math.min(...base);if(hi-lo>4.6)continue;
   const h=hi-lo+6.4+(houses%4)*2.25;
   const g=new T.BoxGeometry(10+houses%5,h,8+houses%3).toNonIndexed();g.deleteAttribute('uv');g.rotateY(-Math.atan2(dz,dx));g.translate(x,lo+h/2-.35,z);
   parts.push(g);area(x,z,8,true);houses++;
  }
 }
 if(!parts.length)return;
 const geometry=mergeGeometries(parts,false);parts.forEach(g=>g.dispose());
 const mesh=new T.Mesh(geometry,new T.MeshStandardMaterial({color:0xc9c4b5,roughness:.94}));
 mesh.name='SM_OSM_Context_Footprints_Shore_Infill';city.add(mesh);
}

export function oldShoreLights(scene,ground){
 const poles=kit(),heads=kit();
 for(const [x,z] of [[1523.88, 8372.65], [1554.8, 8393.72], [1586.3, 8404.86], [1613.11, 8402.43], [1646.11, 8411.44], [1661.95, 8433.67], [1661.75, 8463.97], [1516.46, 8232.18], [1560.12, 8266.91], [1362.55, 8562.33], [1327.22, 8534.91], [1307.18, 8516.36], [1435.97, 8596.12], [1448.76, 8572.47], [1460.7, 8548.66], [1429.61, 8515.41], [1461.24, 8613.61], [1400.09, 8598.42]]){
  const y=ground(x,z)+.6;
  poles.box(x,y+2.18,z,.15,4.36,.15,0x697575);
  poles.box(x,y+4.4,z,.51,.13,.6,0x596365);
  heads.box(x,y+4.29,z,.43,.13,.51,0xffdbc0);
 }
 poles.mesh(scene);const lamps=heads.mesh(scene,0,true);
 lamps.onBeforeRender=()=>lamps.material.color.setScalar(.24+1.7*homeLight.value);
}

// Take the lower edge of each baked wall quad once. Both mapped houses and
// inferred infill use the same world-space shoreline, with individual grades.
export function oldShoreFacades(scene,g){
 const pos=g.attributes.position,xyz=[],rgb=[];
 const frame=new T.Color(0x666761),glass=new T.Color(0x536972),sill=new T.Color(0xa79f90);
 for(let i=0;i<pos.count;i+=3){
  const x=pos.getX(i),z=pos.getZ(i);
  if(x<1030||x>1930||z<7860||z>8780)continue;
  const pts=[0,1,2].map(j=>new T.Vector3().fromBufferAttribute(pos,i+j));
  const normal=new T.Vector3().subVectors(pts[1],pts[0]).cross(new T.Vector3().subVectors(pts[2],pts[0])).normalize();
  pts.sort((a,b)=>a.y-b.y);
  const [a,b,c]=pts,h=c.y-a.y,len=a.distanceTo(b);
  if(Math.abs(normal.y)>.015||Math.abs(a.y-b.y)>.02||h<3||len<3.7||len>90)continue;
  const axis=b.clone().sub(a).normalize();
  function panel(mid,y,w,H,offset,col){
   for(const [side,up] of [[-1,0],[1,0],[1,1],[-1,0],[1,1],[-1,1]]){
    const t=mid+w*.5*side;
    xyz.push(a.x+axis.x*t+normal.x*offset,y+H*up,a.z+axis.z*t+normal.z*offset);
    rgb.push(col.r,col.g,col.b);
   }
  }
  const bays=Math.max(1,Math.floor(len/4.4));
  for(let j=0;j<bays;j++)for(let y=a.y+1.2;y+1.3<c.y-.25;y+=3.2){
   const u=len*(j+.5)/bays;
   panel(u,y,1.65,1.2,.08,frame);
   for(const side of [-1,1])panel(u+side*.385,y+.10,.69,.99,.11,glass);
   panel(u,y-.10,1.84,.12,.16,sill);
  }
 }
 if(!xyz.length)return;
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
 geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));geo.computeVertexNormals();
 const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.78}));
 mesh.name='02 lakeside window frames and sills';scene.add(mesh);
}
