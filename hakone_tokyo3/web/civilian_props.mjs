import * as T from 'three';
// Source locations of baked figures and parked cars in civic.py and districts.py.
// Separate complete triangles only; nearby paving and buildings stay in place.
export function registerResident(group,x,y,z){
 group.userData.residents??=new Map();
 group.userData.residents.set([x,z].join(','),new T.Vector3(x,y,z));
}
export function separateProps(g,name,material,group,hz,students){
 if(!/^SM_(Civic|District)_/.test(name))return g;
 const plazaVisitors=new Set();
 const campusPoints=new Set();
 const campusPerson=(x,y,z)=>{campusPoints.add(points.length);add(2240-x,y,-2900-z);};
 const points=[],add=(x,y,z,car=false)=>points.push([x,y,z,car?2.28:.44,car?1:.23]);
 if(name.startsWith('SM_District')){
  for(const s of [-1,1])for(const k of [0,2,5,8,9,14,18])add(1270+s*54,hz+.14,109.5-k*3,true);
 }else{
  for(const x of [-301,1006])for(let j=0;j<12;j++)add(x-24+j*3.85,667,-816.5-j%3*.47);
  for(let j=0;j<24;j++)add(1025+5.5*j,900,-1330+j%3*.6);
  for(let j=0;j<14;j++)campusPerson(1157+j%3,900.16,-1361-j*7);
  for(const [x,z] of [[1186,1459],[1187,1460],[1188,1458],[1191,1483]])campusPerson(x,915.81,-z);
  for(let j=0;j<12;j++){plazaVisitors.add(points.length);add(2218+j*2.7,1116.05,355-j%4*2);}
  for(const k of [0,1,4,5,7,9,12,14])add(2267,1116.16,371.5-3*k,true);
 }
 const p=g.attributes.position,move=[],school=[],stay=[];
 // Keep the concrete planter rims, lowering the old block hedges into soil beds.
 if(name==='SM_Civic_10')for(let j=0;j<p.count;j++){
  const z=p.getZ(j);
  if(Math.abs(p.getX(j)-2257)<2 && [379,347,332].some(center=>Math.abs(z-center)<4.6) && p.getY(j)>1117.1 && p.getY(j)<1117.5)p.setY(j,1116.58);
 }
 const bins=new Map();
 points.forEach((pt,id)=>{
  for(let x=Math.floor((pt[0]-3)/8);x<=Math.floor((pt[0]+3)/8);x++){
   if(!bins.has(x))bins.set(x,[]);
   bins.get(x).push(id);
  }
 });
 group.userData.found??=new Set();
 for(let i=0;i<p.count;i+=3){
  // On the rotated sports field the 56 baked figures are made of small boxes.
  // Long pitch markings and the goal frames belong to the permanent scenery.
  if(name.startsWith('SM_District')&&p.getX(i)>1104&&p.getX(i)<1200&&p.getZ(i)>-1488&&p.getZ(i)<-1403){
   let figure=material.name!=='M_Porcelain_Blockout'||p.getY(i)>900.55;
   for(let j=i;j<i+3;j++)if(p.getY(j)<899.80||p.getY(j)>902.05||
    Math.abs(p.getX(j)-p.getX(i))>.85||Math.abs(p.getZ(j)-p.getZ(i))>.65)figure=false;
   if(figure){
    // Each horizontal hair-cap triangle spans the full width and depth of one head.
    if(name==='SM_District_5'&&Math.abs(p.getY(i)-p.getY(i+1))<.005&&Math.abs(p.getY(i)-p.getY(i+2))<.005){
     const xs=[i,i+1,i+2].map(k=>p.getX(k)),zs=[i,i+1,i+2].map(k=>p.getZ(k));
     registerResident(students,(Math.max(...xs)+Math.min(...xs))/2,900.13,(Math.max(...zs)+Math.min(...zs))/2);
    }
    school.push(i,i+1,i+2);continue;
   }
  }
  // The runtime GLB still contains the former plaza canopy and both tree rows.
  // Trim their baked faces here before merging the district's materials.
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
  if(y>1115.9 && y<1125 && x>2217 && x<2261){
   const canopy=name.startsWith('SM_Civic_') && Math.abs(x-2230)<7.15 && Math.abs(z-370)<4.65;
   const tree=/^SM_District_(13|15)$/.test(name) && Math.abs(Math.abs(z-350)-32)<2.15;
   if(canopy || tree){
    const station=Math.round((x-2221)/6);
    if(canopy || (station>=0 && station<=6)){
     school.push(i,i+1,i+2);continue;
    }
   }
  }
  const ids=bins.get(Math.floor(p.getX(i)/8));
  const id=ids?.find(k=>{
   const [x,y,z,w,d]=points[k];
   for(let j=i;j<i+3;j++)if(Math.abs(p.getX(j)-x)>w||Math.abs(p.getZ(j)-z)>d||p.getY(j)<y-.11||p.getY(j)>y+1.85)return false;
   return true;
  });
  if(id!==undefined){
   const [x,y,z,w]=points[id];group.userData.found.add(points[id].join());
   if(w<1){if(!plazaVisitors.has(id))registerResident(campusPoints.has(id)?students:group,x,y,z);school.push(i,i+1,i+2);continue;}
  }
  (id===undefined?stay:campusPoints.has(id)?school:move).push(i,i+1,i+2);
 }
 if(!move.length&&!school.length)return g;

 if(move.length){g.setIndex(move);group.add(new T.Mesh(g.toNonIndexed(),material));}
 g.setIndex(stay);const rest=g.toNonIndexed();g.dispose();return rest;
}
