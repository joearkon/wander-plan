import * as T from 'three';

// Local grading of the open traverses. The portals, viaduct and summit court
// are fixed tie-ins, so each approach eases back to its surveyed deck.
const spans=[[150,217],[245,300],[321,696],[728,765],[785,1072],[1094,1424]];
const ease=T.MathUtils.smoothstep;
// The square pier shafts are baked into the concrete batch with the deck.
export function seatDrivePiers(g,ground){
 const pos=g.attributes.position,columns=new Map(),bottoms=new Map();
 const corner=(x,z)=>x+','+z;
 for(let i=0;i<pos.count;i+=3){
  const x=[0,1,2].map(j=>pos.getX(i+j)),z=[0,1,2].map(j=>pos.getZ(i+j));
  const left=Math.min(...x),right=Math.max(...x),near=Math.min(...z),far=Math.max(...z);
  if(Math.abs(right-left-3.1)>.18||Math.abs(far-near-3.1)>.18)continue;
  const key=corner(left,near),corners=columns.get(key)??new Map();columns.set(key,corners);
  for(let j=0;j<3;j++){
   const id=corner(x[j],z[j]),y=pos.getY(i+j);
   if(!corners.has(id)||corners.get(id).y>y)corners.set(id,{x:x[j],z:z[j],y});
  }
 }
 for(const corners of columns.values()){
  if(corners.size!==4)continue;
  const vertices=[...corners.values()],soil=vertices.map(p=>ground(p.x,p.z));
  if(soil.some(y=>y===undefined))continue;
  const base=Math.min(...soil)-.35;
  for(const p of vertices)bottoms.set(corner(p.x,p.z),[p.y,Math.min(base,p.y)]);
 }
 for(let i=0;i<pos.count;i++){
  const pair=bottoms.get(corner(pos.getX(i),pos.getZ(i)));
  if(pair&&Math.abs(pos.getY(i)-pair[0])<.02)pos.setY(i,pair[1]);
 }
 return columns;
}

export function cutParkRoad(city,route,dem){
 const segments=new Map(),cell=48;
 const key=(x,z)=>Math.floor(x/cell)*10000+Math.floor(z/cell);
 function ground(x,z){
  const u=(x-dem.x0)/dem.step,v=(-z-dem.y0)/dem.step;
  const i=Math.floor(u),j=Math.floor(v),s=u-i,t=v-j;
  const a=dem.values[j][i],b=dem.values[j][i+1],c=dem.values[j+1][i+1],d=dem.values[j+1][i];
  return t<=s?a*(1-s)+b*(s-t)+c*t:a*(1-t)+c*s+d*(t-s);
 }
 for(const [start,end] of spans){
  const original=route.slice(start,end+1).map(p=>p[1]),dist=[0];
  const target=original.map((h,j)=>{
   const [x,,z]=route[start+j];
   if(j)dist.push(dist[j-1]+Math.hypot(x-route[start+j-1][0],z-route[start+j-1][2]));
   return Math.min(h,ground(x,z)-4);
  });
  // Limit grades in both directions before blending into either fixed portal.
  for(let j=1;j<target.length;j++)target[j]=Math.max(target[j],target[j-1]-.15*(dist[j]-dist[j-1]));
  for(let j=target.length-2;j>=0;j--)target[j]=Math.max(target[j],target[j+1]-.15*(dist[j+1]-dist[j]));
  const blend=dist.map(d=>ease(Math.min(d,dist.at(-1)-d),0,75));
  for(let j=0;j<target.length;j++){
   let sum=0,weight=0;
   for(let k=Math.max(0,j-13);k<=Math.min(target.length-1,j+13);k++){
    const w=Math.max(0,1-Math.abs(dist[j]-dist[k])/28);
    sum+=w*target[k];weight+=w;
   }
   route[start+j][1]+=blend[j]*Math.min(0,sum/weight-original[j]);
  }
  for(let j=1;j<target.length;j++){
   const a=route[start+j-1],b=route[start+j],dx=b[0]-a[0],dz=b[2]-a[2];
   const seg={a,b,dx,dz,sq:dx*dx+dz*dz,ha:original[j-1],hb:original[j],wa:blend[j-1],wb:blend[j]};
   for(let i=Math.floor((Math.min(a[0],b[0])-36)/cell);i<=Math.floor((Math.max(a[0],b[0])+36)/cell);i++)
    for(let k=Math.floor((Math.min(a[2],b[2])-36)/cell);k<=Math.floor((Math.max(a[2],b[2])+36)/cell);k++){
     const id=i*10000+k;if(!segments.has(id))segments.set(id,[]);segments.get(id).push(seg);
    }
  }
 }
 function nearest(x,z){
  let best=null,min=36*36;
  for(const s of segments.get(key(x,z))||[]){
   const t=T.MathUtils.clamp(((x-s.a[0])*s.dx+(z-s.a[2])*s.dz)/s.sq,0,1);
   const d=(x-s.a[0]-t*s.dx)**2+(z-s.a[2]-t*s.dz)**2;
   if(d<min){min=d;best={s,t,d:Math.sqrt(d)};}
  }
  return best;
 }
 // Lower the baked asphalt, railings and paint with exactly the same profile.
 city.updateMatrixWorld(true);const v=new T.Vector3();
 city.traverse(o=>{
  if(!o.isMesh)return;
  if(/^SM_(OSM_Hakone_Roads|Context_Centerlines)/.test(o.name)){
   // The fictional ridge replaces the mapped street grid. Keep the approach
   // in the valley and the separately modeled switchbacks on the hillside.
   const g=o.geometry,p=g.attributes.position,index=g.index,keep=[];
   const count=index?.count??p.count;
   const center=new T.Vector3();
   for(let i=0;i<count;i+=3){
    const a=index?index.getX(i):i,b=index?index.getX(i+1):i+1,c=index?index.getX(i+2):i+2;
    center.fromBufferAttribute(p,a).add(v.fromBufferAttribute(p,b)).add(v.fromBufferAttribute(p,c))
     .multiplyScalar(1/3).applyMatrix4(o.matrixWorld);
    const radius=Math.hypot(center.x-2260,(center.z-350)*.78);
    if(radius>550||center.y<690)keep.push(a,b,c);
   }
   if(keep.length<count)g.setIndex(keep);
   return;
  }
  if(!o.name.startsWith('SM_ParkDrive_'))return;
  const g=o.geometry,p=g.attributes.position,inv=o.matrixWorld.clone().invert();
  for(let i=0;i<p.count;i++){
   v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);
   const hit=nearest(v.x,v.z);if(!hit||hit.d>8)continue;
   const {s,t}=hit;
   v.y+=T.MathUtils.lerp(s.a[1]-s.ha,s.b[1]-s.hb,t);
   v.applyMatrix4(inv);p.setXYZ(i,v.x,v.y,v.z);
  }
  g.computeVertexNormals();g.computeBoundingSphere();g.computeBoundingBox();
 });
 // Carry the summit soil up to the edge of the existing 118 x 76 m court.
 // Beyond the curb the shoulder falls back to the surveyed slope.
 function courtDistance(x,z){
  return Math.hypot(Math.max(0,Math.abs(x-2250)-59),Math.max(0,Math.abs(z-350)-38));
 }
 function graded(x,z,y){
  const edge=courtDistance(x,z);
  if(edge<48)y=T.MathUtils.lerp(1115.72,y,ease(edge,0,48));
  const hit=nearest(x,z);if(!hit)return y;
  const {s,t,d}=hit,road=T.MathUtils.lerp(s.a[1],s.b[1],t);
  const influence=1-ease(d,6,34);
  return T.MathUtils.lerp(y,road-.65,influence);
 }
 // Refine only terrain triangles beside the cut. Outer edges interpolate the
 // original DEM triangle, avoiding steps where the finer bank rejoins the hill.
 const terrain=city.getObjectByName('SM_GSI_Hakone_Terrain'),g=terrain.geometry;
 const p=g.attributes.position,index=g.index,inv=terrain.matrixWorld.clone().invert();
 const xyz=Array.from(p.array),indices=[],nodes=new Map(),originalNormal=g.attributes.normal;
 // Reuse untouched triangles and their baked normals outside the road corridor.
 function vertex(pt){
  const id=pt.map(a=>Math.round(a*1000)).join(',');
  if(nodes.has(id))return nodes.get(id);
  const [x,y,z]=pt;v.set(x,graded(x,z,y),z).applyMatrix4(inv);
  const k=xyz.length/3;xyz.push(v.x,v.y,v.z);nodes.set(id,k);return k;
 }
 for(let i=0;i<(index?.count??p.count);i+=3){
  const ids=[0,1,2].map(k=>index?index.getX(i+k):i+k);
  const [a,b,c]=ids.map(k=>v.fromBufferAttribute(p,k).applyMatrix4(terrain.matrixWorld).toArray());
  const near=[a,b,c].some(pt=>segments.has(key(pt[0],pt[2])))||segments.has(key((a[0]+b[0]+c[0])/3,(a[2]+b[2]+c[2])/3));
  const byCourt=Math.min(...[a,b,c].map(pt=>courtDistance(pt[0],pt[2])))<135;
  if(!near&&!byCourt){indices.push(...ids);continue;}
  let prev=[];
  for(let r=0;r<=16;r++){
   const row=[];
   for(let k=0;k<=r;k++)
    row.push(vertex(a.map((q,j)=>q+(b[j]-q)*(r-k)/16+(c[j]-q)*k/16)));
   for(let k=0;k<r;k++){
    indices.push(prev[k],row[k],row[k+1]);
    if(k>0)indices.push(prev[k-1],row[k],prev[k]);
   }
   prev=row;
  }
 }
 const bed=new T.BufferGeometry();bed.setAttribute('position',new T.Float32BufferAttribute(xyz,3));bed.setIndex(indices);bed.computeVertexNormals();
 if(originalNormal)bed.attributes.normal.array.set(originalNormal.array);
 terrain.geometry=bed;g.dispose();
 return {graded,shoulder(i){return spans.some(([a,b])=>i>=a&&i<=b);}};
}
