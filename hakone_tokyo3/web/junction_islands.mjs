import {fillCourtNeighborhoods} from './court_neighborhoods.mjs';
import {clearJunctionLots,cutWells} from './junction_ground.mjs';
import * as T from 'three';

// Local axes match the avenues and the two divider streets on each axis.
const nodes=[];
for(const u of [-152,152]){
 for(const v of [-495,-152,152,499])nodes.push([u,v,Math.abs(v)===152?6:4]);
}
for(const u of [-480,519])for(const v of [-152,152])nodes.push([u,v,4]);

// Node radii are resolved against the actual chamfered openings during scene setup.
export function onJunction(x,z,margin=0){return nodes.some(([u,v,r])=>Math.abs(x-u)+Math.abs(z-v)<=r+margin);}
export function overlapsJunction(bounds){
 return nodes.some(([x,z,r])=>{
  const dx=Math.max(bounds.min.x-x,0,x-bounds.max.x);
  const dz=Math.max(bounds.min.z-z,0,z-bounds.max.z);
  return dx+dz<=r+Math.SQRT2; // one metre beyond the outer shoulder
 });
}
export function junctionRadius(x,z){return nodes.find(n=>n[0]===x&&n[1]===z)[2];}

export function aroundIsland(p){
 for(const [x,z,r] of nodes){
  const dx=p.x-x,dz=p.z-z,d=Math.abs(dx)+Math.abs(dz);
  if(d>=r||d<.001)continue;
  const lane=r-5.6;
  const scale=Math.max(1,lane/d);
  p.x=x+dx*scale;p.z=z+dz*scale;
  p.y+=.21*Math.min(1,(r-d)/1.5);
 }
 return p;
}

export function installJunctionIslands(city,square,towers){
 const old=[];
 city.traverse(o=>{if(o.name.startsWith('SM_Fixed_Court_'))old.push(o)});
 for(const o of old)o.removeFromParent();
 const lawn=new T.MeshStandardMaterial({color:0x58674c,roughness:1});
 // The baked ground has real openings. Infill each to the original ground level.
 for(const q of square.basins){
  const patch=new T.Mesh(new T.PlaneGeometry(q.top+.04,q.top+.04),city.getObjectByName('SM_Engineered_Ground_With_Actual_Vault_Openings').material);
  patch.rotation.order='YXZ';patch.rotation.y=-8*Math.PI/180;patch.rotation.x=-Math.PI/2;
  patch.position.set(q.position[0],650.005,q.position[2]);city.add(patch);
 }
 const root=new T.Group();root.position.set(-100,650,-80);root.rotation.y=31.3*Math.PI/180;city.add(root);
 const curb=new T.MeshStandardMaterial({color:0xd9d8c9,roughness:.94});
 const paving=new T.MeshStandardMaterial({color:0xb2b4af,roughness:.96});
 const inset=new T.MeshStandardMaterial({color:0x898d8e,roughness:.94});
 const line=city.getObjectByName('SM_Road_Markings').material;
 const shoulder=city.getObjectByName('SM_Street_Sidewalks').material;
 const road=city.getObjectByName('SM_Study_Avenues').material;
 root.updateWorldMatrix(true,false);
 const casting=new T.MeshStandardMaterial({color:0x77796e,roughness:.81,metalness:.24});
 const track=new T.MeshStandardMaterial({color:0x464c4b,roughness:.68,metalness:.42});
 const shoe=new T.MeshStandardMaterial({color:0xa6a496,roughness:.54,metalness:.4});
 function fixture(x,z,sx,sz,r){
  const g=new T.Group(),distance=(r-21)/2;
  g.position.set(x+sx*distance,.70,z+sz*distance);g.rotation.y=Math.atan2(sx,sz);
  root.add(g);
  function block(w,h,d,y,offset,material,lateral=0){
   const m=new T.Mesh(new T.BoxGeometry(w,h,d),material);
   m.position.set(lateral,y+h/2,offset);g.add(m);
  }
  block(5.6,.32,4.4,0,0,casting);
  block(3.9,.15,3.9,.32,0,track);
  for(const side of [-1,1])block(.46,.43,3.95,.32,0,shoe,side*2.17);
  block(3.1,.55,1.55,.47,.75,shoe);
  block(4.65,.88,1.24,.32,-1.55,casting);
 }
 const sockets=towers.map(t=>({
  center:root.worldToLocal(new T.Vector3(t.x,t.base,-t.y)),
  w:t.openingW/2,d:t.openingD/2,cut:t.chamfer
 }));
 const inverse=root.matrixWorld.clone().invert(),openings=[];
 clearJunctionLots(city,inverse);
 square.islands=nodes.map((node,i)=>{
  const [x,z]=node;
  // Manhattan distance measures the largest inscribed diamond against each
  // of the four diagonal returns as well as the straight sides of the shaft.
  const r=Math.min(...sockets.map(({center,w,d,cut})=>{
   const a=Math.abs(x-center.x)-w,b=Math.abs(z-center.z)-d;
   return Math.max(0,a,b,a+b+cut);
  }))-.65;
  node[2]=r;
  function band(outer,outerY,inner,innerY,mat){
   const vertices=[];
   for(let k=0;k<4;k++){
    const point=(i,rad,y)=>[x+Math.sin(i*Math.PI/2)*rad,y,z+Math.cos(i*Math.PI/2)*rad];
    const a=point(k,outer,outerY),b=point(k+1,outer,outerY),c=point(k+1,inner,innerY),d=point(k,inner,innerY);
    vertices.push(...a,...b,...d);
    if(inner>0)vertices.push(...b,...c,...d);
   }
   const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geo.setAttribute('uv',new T.Float32BufferAttribute(vertices.filter((_,i)=>i%3!==1),2));geo.computeVertexNormals();root.add(new T.Mesh(geo,mat));
  }
  band(r,.39,r-11,.39,road);
  // Offset the entire outline (approach, diagonal, exit) so each stripe
  // meets the baked street shoulder with a miter at exactly the same width.
  function outerStrip(start,end,height,material){
   const vertices=[];
   for(const sx of [-1,1])for(const sz of [-1,1]){
    const vertical=Math.abs(x)===152?11:(sz*z<0?9:0);
    const horizontal=Math.abs(z)===152?11:(sx*x<0?(z<0?7:8):0);
    function contour(offset){
     const radius=r-Math.SQRT2*offset;
     const u=vertical?vertical-offset:0,v=horizontal?horizontal-offset:0;
     const points=[[u,radius-u],[radius-v,v]];
     if(vertical)points.unshift([u,r-u+.05]);
     if(horizontal)points.push([r-v+.05,v]);
     return points.map(([a,b])=>[x+sx*a,height,z+sz*b]);
    }
    const a=contour(start),b=contour(end);
    for(let j=1;j<a.length;j++){
     const faces=[a[j-1],a[j],b[j-1],a[j],b[j],b[j-1]];
     if(sx*sz<0)faces.reverse();
     for(const point of faces)vertices.push(...point);
    }
   }
   const geometry=new T.BufferGeometry();
   geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
   geometry.setAttribute('uv',new T.Float32BufferAttribute(vertices.filter((_,i)=>i%3!==1),2));
   geometry.computeVertexNormals();root.add(new T.Mesh(geometry,material));
  }
  outerStrip(0,1.7,.44,shoulder);
  outerStrip(2.19,2.41,.418,line);
  band(r-11,.39,r-11,.70,curb);
  band(r-11,.70,r-12,.70,curb);
  band(r-12,.70,r*.55,.70,lawn);
  band(r*.55,.70,r*.53,.70,paving);
  band(r*.53,.70,r*.45,-1.6,paving);
  band(r*.45,-1.6,0,-1.6,inset);
  // A flush diagonal inlay joins each pair of matching square corners.
  for(let k=0;k<4;k++){
   const tip=r-12, lip=r*.55, mid=(tip+lip)/2, a=k*Math.PI/2;
   const trim=new T.Mesh(new T.BoxGeometry(.65,.024,tip-lip-.65),curb);
   trim.position.set(x+Math.sin(a)*mid,.715,z+Math.cos(a)*mid);
   trim.rotation.y=a;root.add(trim);
  }
  // Use one straight run per flank so both ends share the same dash spacing.
  const laneRadius=r-5.6;
  const dashLength=2.4, dashPitch=5.7;
  for(const sx of [-1,1])for(const sz of [-1,1]){
   const length=laneRadius*Math.SQRT2;
   const count=Math.floor((length-6)/dashPitch);
   for(let j=0;j<count;j++){
    const t=.5+(j-(count-1)/2)*dashPitch/length;
    const dash=new T.Mesh(new T.BoxGeometry(dashLength,.023,.21),line);
    dash.rotation.y=sx*sz*Math.PI/4;
    dash.position.set(x+sx*t*laneRadius,.416,z+sz*(1-t)*laneRadius);
    root.add(dash);
   }
  }
  const h=r*.55;
  openings.push({x,z,bound:h,planes:[[-1,-1],[-1,1],[1,-1],[1,1]].map(([a,b])=>[a,b,a*x+b*z+h])});
  for(const sx of [-1,1])for(const sz of [-1,1]){
   const outer=r-12,inner=r*.55;
   const middle=(outer+inner)/4;
   const inlay=new T.Mesh(new T.BoxGeometry(.9,.024,(outer-inner)/Math.SQRT2),curb);
   inlay.rotation.y=Math.atan2(sx,sz);
   inlay.position.set(x+sx*middle,.715,z+sz*middle);
   root.add(inlay);
   fixture(x,z,sx,sz,r);
   const edge=r-10.45;
   const stripe=new T.Mesh(new T.BoxGeometry(edge*Math.SQRT2-4,.025,.18),line);
   stripe.rotation.y=sx*sz*Math.PI/4;
   stripe.position.set(x+sx*edge/2,.411,z+sz*edge/2);root.add(stripe);
  }
  return {id:'J'+(i+1),position:root.localToWorld(new T.Vector3(x,.70,z)).toArray(),radius:r,fixed:true};
 });
 for(const name of ['SM_Engineered_Ground_With_Actual_Vault_Openings','SM_GSI_Hakone_Terrain','SM_Study_Avenues','SM_Street_Sidewalks','SM_Road_Markings','SM_Vault_Concrete_Collars','SM_Real_Open_Vault_Walls']){
  cutWells(city.getObjectByName(name),inverse,openings);
 }
 // Match the baked avenue under building shadows, including its paint and shoulder.
 root.traverse(o=>{if(o.isMesh)o.receiveShadow=true});
 fillCourtNeighborhoods(city,root);
 square.basins=[];
 city.updateMatrixWorld(true);
}

