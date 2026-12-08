import {weatherPaint} from './equipment_patina.mjs?v=baked1';
import {recessedSlots,liftThroughSlot} from './recessed_slots.mjs?v=ground-drop2';
import {ridgePlantClearance} from './ridge_layout.mjs';
import {inWorksLot} from './construction_yard.mjs';
import {applyDisplayMesh} from './display_mesh.mjs';
import {scenicVTOL} from './scenic_vtol.mjs';
import {railVerge} from './city_rail.mjs';
import {serviceSkirt} from './service_skirt.mjs';
import {inMountainOpening} from './mountain_cut.mjs';
import {paintedArmor} from './miniature_armor.mjs';
import {slopeExhibits} from './slope_exhibits.mjs?v=ground-drop2';
import {markDisplayHead} from './display_direction.mjs';
import * as T from 'three';
import {kit} from './city_life.mjs?v=043';
// Fictional exterior miniatures; no operational systems.
export function scenicTrackedVehicle(root,multiple=false){
 const olive=0x576458,charcoal=0x253039;
  const k=kit(),b=k.box,c=olive;
  b(0,1,0,2.65,1.15,8,c);
  for(const s of [-1,1]){
   b(s*1.26,.59,0,.44,.99,7.72,charcoal);
   for(let i=0;i<7;i++)k.wheel(s*1.49,.59,i-3,.38,.08,olive);
   b(s*1.39,1.32,0,.26,.49,7.9,olive);
   b(s*.89,1.27,4.02,.4,.18,.09,0xffda8a);
  }
  b(0,1.7,-.4,2.53,.29,3.94,charcoal);
  b(0,2.24,-.4,2.38,.98,3.53,c);
  b(0,2.86,-.68,1.92,.34,2.63,c);
  const offsets=multiple?[-.72,0,.72]:[0];
  for(const x of offsets){
   b(x,3.17,3.15,.31,.34,5.7,charcoal,-.31);
   b(x,3.98,5.69,.51,.48,.78,c,-.31);
  }
  b(-.94,3.45,-1.62,.045,2.02,.045,charcoal);
  for(let j=0;j<6;j++)b(0,1.6,-2.51-j*.22,1.89,.07,.1,charcoal);
  return k.mesh(root);
 }

export function hillScene(scene,city,dem,groundAt,equipment){
 const root=new T.Group();scene.add(root);root.visible=false;
 const charcoal=0x253039,olive=0x576458,red=0x9c3227,ivory=0xd2cbb7;
 const finish=paintedArmor();
 function finishMesh(m){m.material.dispose();m.material=finish;return m}
 const cars=[scenicTrackedVehicle(root),scenicTrackedVehicle(root,true)];
 cars.forEach(finishMesh);
 for(let i=2;i<sites.length;i++){cars.push(cars[i%2].clone());root.add(cars[i])}
 cars.forEach((m,i)=>{
  applyDisplayMesh(m,i%2?'CrawlerThree':'Crawler');
  m.scale.setScalar(1.24);
  const shade=new T.Mesh(new T.CircleGeometry(1,18),new T.MeshBasicMaterial({color:0x101923,transparent:true,opacity:.41,depthWrite:false}));
  shade.rotation.x=-Math.PI/2;shade.scale.set(2.14,4.82,1);shade.position.y=.16;m.add(shade);
 });
 const heavy=kit();
 heavy.box(0,0,0,8.8,6,39,olive);
 heavy.box(0,-2.2,1,7,3.2,32,charcoal);
 for(let j=0;j<5;j++)heavy.box(0,0,20+j*1.8,8.3-j*1.45,5.8-j*.95,2,olive);
 heavy.box(0,1.5,20,4.8,1.2,3.2,0x505c65);
 for(const s of [-1,1]){
  heavy.box(s*9,0,-3,14,.9,7,olive,0,s*.32);
  heavy.box(s*12,-1.2,-3,2.5,3,8,charcoal);
  heavy.box(s*3.3,3.7,-15,.6,6,5,olive,0,0,-s*.26);
 }
 const carrier=heavy.mesh(root);
 const terrain=[];city.traverse(o=>{if(o.isMesh&&o.material.name.startsWith('M_Chalk_Terrain'))terrain.push(o)});
 const updateSlopes=slopeExhibits(scene,city,terrain,equipment);
 const V=T.Vector3,ray=new T.Raycaster();
 const tracks=sites.map(([x,z,yaw],i)=>{
  const pts=[];
  for(const back of [8,4,0]){
   const X=x-Math.sin(yaw)*back,Z=z-Math.cos(yaw)*back;
   ray.set(new V(X,2000,Z),new V(0,-1,0));
   const hit=ray.intersectObjects(terrain,false)[0];
   const up=hit?hit.face.normal.clone().transformDirection(hit.object.matrixWorld):new V(0,1,0);
   if(up.y<0)up.negate();
   const right=new V().crossVectors(up,new V(Math.sin(yaw),0,Math.cos(yaw))).normalize();
   const forward=new V().crossVectors(right,up);
   pts.push({pos:new V(X,(hit?.point.y??groundAt(dem,X,Z))-.07,Z),
    rot:new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(right,up,forward))});
  }
  return pts;
 });
 const batteries=mountainSets.map(({x,z,yaw,style,number})=>{
  function floorAt(u,v){
   const X=x+u*Math.cos(yaw)+v*Math.sin(yaw),Z=z-u*Math.sin(yaw)+v*Math.cos(yaw);
   ray.set(new V(X,2800,Z),new V(0,-1,0));
   return ray.intersectObjects(terrain,false)[0]?.point.y??groundAt(dem,X,Z);
  }
  const corners=[[-16,-14],[16,-14],[16,20],[-16,20]],levels=corners.map(([u,v])=>floorAt(u,v));
  const level=Math.max(...levels,floorAt(0,3))+.16;
  const site=new T.Group();site.position.set(x,level,z);site.rotation.y=yaw;root.add(site);
  const concrete=kit(),b=concrete.box;
  b(0,0,3,32,.8,34,0x919287);
  const casing=serviceSkirt(16,17,.03,(u,v)=>floorAt(u,v+3)-level-.8);
  casing.position.z=3;site.add(casing);
  for(const sign of [-1,1]){
   b(sign*14,4,-3,4,17,18,0xa29f8f);
   for(let i=0;i<4;i++)b(sign*14,i*3.2,-3,4.1,.25,18.1,0x6f7166);
  }
  if(style!=='turret'){
   b(0,12,-4,32,4.1,19,0xb6b2a1);b(0,6,-11,25,12,.6,0x21292a);
  }
  concrete.mesh(site);
  const prop=kit(),body=prop.box;
  const rail=style==='rail',w=rail?8:13,d=rail?25:12;
  if(rail){
   for(const side of [-1,1]){
    body(side*3.1,.79,2,1.3,.92,d+1,0x555b57);
    body(side*3.1,1.6,2,.86,.85,d-.4,0x6b706c);
   }
  }else{
   body(0,.81,2,w+1.1,.86,d+.65,0x5c645f);
   body(0,1.59,2,w-.4,.90,d-.35,0x424a48);
  }
  body(0,3,2,w+1,2,d,0x424a47);body(0,5,2,w,3,d,0x666b5f);
  const topKit=kit(),top=style==='turret'?topKit.box:body;
  top(0,7,rail?-3:1,w*.86,2.7,d*.62,0x535850);
  for(const dx of style==='turret'?[-3,0,3]:[0]){
   top(dx,8.5,11,1.3,1.3,20,0x424846,-.12);
   top(dx,8.95,17,1.4,1.4,2.7,0xa7a69a,-.12);
  }
  if(rail){
   for(const sign of [-1,1]){
    body(sign*3,1.2,5,.48,.46,35,0x454b49);
    for(let j=0;j<7;j++)prop.wheel(sign*4.1,2,j*3-8,1.1,.5,0x303636);
   }
  }
  const exhibit=finishMesh(prop.mesh(site));
  const crown=style==='turret'?markDisplayHead(finishMesh(topKit.mesh(exhibit))):exhibit;
  const steelMat=new T.MeshStandardMaterial({color:0x4b5252,map:finish.map,roughnessMap:finish.roughnessMap,roughness:.78,metalness:.28});
  weatherPaint(steelMat);
  const housing=new T.Mesh(new T.CylinderGeometry(w*.42,w*.57,3.2,8),steelMat);
  housing.scale.z=rail?1.7:1.1;housing.position.set(0,8.1,1);crown.add(housing);
  for(const dx of style==='turret'?[-3,0,3]:[0]){
   const tube=new T.Mesh(new T.CylinderGeometry(.83,1.08,19,12),steelMat);
   tube.rotation.x=Math.PI/2-.12;tube.position.set(dx,9.2,11);crown.add(tube);
  }
  for(const sign of [-1,1]){
   for(let i=0;i<7;i++){
    const foot=new T.Mesh(new T.BoxGeometry(.18,1.65,.18),steelMat);
    foot.position.set(sign*(w/2+.15),4.8,i*2.4-6);exhibit.add(foot);
   }
   const railTop=new T.Mesh(new T.BoxGeometry(.19,.18,14.8),steelMat);
   railTop.position.set(sign*(w/2+.15),5.6,1.2);exhibit.add(railTop);
  }
  const canvas=document.createElement('canvas');canvas.width=128;canvas.height=80;
  const ctx=canvas.getContext('2d');ctx.fillStyle='#ada897';ctx.fillRect(0,0,128,80);
  ctx.fillStyle='#914e40';ctx.font='bold 66px sans-serif';ctx.textAlign='center';ctx.fillText(number,64,64);
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;
  const plate=new T.Mesh(new T.PlaneGeometry(3.6,2.25),new T.MeshStandardMaterial({map:tex}));
  plate.position.set(14,7,6.2);site.add(plate);
  site.name='Mountain miniature '+number;const slot=recessedSlots(site,[[0,.48,2,0,w+2,d+2]]);return {site,exhibit,slot};
 });
 equipment.pins('mountain',mountainSets.map(({x,z})=>[x,z]));
 root.userData.sites=tracks.map(t=>t[2].pos.toArray());root.name='HillMiniatures';
 const jets=Array.from({length:6},(_,i)=>{const jet=scenicVTOL(false,i);jet.body.scale.setScalar(2);root.add(jet.body);return jet;});let elapsed=0;
 const ridgePins=sites.map(([x,z])=>[x,z]);equipment.pins('ridge',ridgePins);
 const airPins=jets.map((_,i)=>{const a=Math.floor(i/3)*Math.PI;return [1370*Math.cos(a),1370*Math.sin(a),1323]});
 equipment.pins('air',airPins);
 const carrierPin=[[Math.cos(1.7)*1470,Math.sin(1.7)*1450,1400]];equipment.pins('carrier',carrierPin);
 let mapClock=0;
 return (q,dt)=>{
  updateSlopes(q,dt);
  root.visible=q>.04;if(!root.visible){elapsed=0;return}
  elapsed+=dt;
  const ridge=equipment.group.ridge.value,air=equipment.group.air.value;

  const show=equipment.group.mountain.value*T.MathUtils.smoothstep(q,.15,.8);
  for(const {site,exhibit,slot} of batteries){
   site.visible=show>0;slot.all(show);const lift=liftThroughSlot(show);exhibit.visible=lift>0;exhibit.position.y=-11*(1-lift);
  }
  cars.forEach((m,i)=>{m.visible=ridge>0;const a=ridge*T.MathUtils.smoothstep(q,.05+(i%5)*.07,.65+(i%5)*.07)*2,j=Math.min(1,Math.floor(a));
   const l=tracks[i][j],r=tracks[i][j+1];m.position.lerpVectors(l.pos,r.pos,a-j);m.quaternion.slerpQuaternions(l.rot,r.rot,a-j);ridgePins[i].splice(0,3,m.position.x,m.position.z,m.position.y+2)});
  for(let i=0;i<6;i++){
   const a=elapsed*.069+Math.floor(i/3)*Math.PI-(i%3?.025:0),r=1370+(i%3===1?-27:i%3===2?27:0);
   const jet=jets[i],ob=jet.body;ob.visible=air>0;
   ob.position.set(Math.cos(a)*r,1320+45*Math.sin(a*2)+700*(1-air),Math.sin(a)*r);
   airPins[i][0]=ob.position.x;airPins[i][1]=ob.position.z;airPins[i][2]=ob.position.y+3;
   ob.rotation.set(0,-a,-.21,'YXZ');jet.tilt((1-air)*.85+.12+.08*Math.sin(a*2));
  }
  const a=elapsed*.043+1.7;
  carrier.visible=equipment.group.carrier.value>0;
  carrier.position.set(Math.cos(a)*1470,1400+(1-equipment.group.carrier.value)*750,Math.sin(a)*1450);
  carrier.rotation.y=-a;carrierPin[0][0]=carrier.position.x;carrierPin[0][1]=carrier.position.z;carrierPin[0][2]=carrier.position.y;

  mapClock+=dt;if(mapClock>.5){equipment.pins('air',airPins);mapClock=0}
 };
}
// Exhibition layout inferred from the three highlighted areas on the miniature map.
export const mountainSets=[
 {x:-3270,z:1050,yaw:.68,style:'portal',number:'28'},
 {x:2020,z:1710,yaw:-.95,style:'turret',number:'27'},
 {x:750,z:3750,yaw:2.4,style:'rail',number:'03'}
];
const sites=[[2204,578,-1.23],[2225,601,-1.72],[2251,574,-1.35],[2271,614,-1.82],[2292,566,-1.48],
 ...mountainSets.flatMap(({x,z,yaw})=>[[x-35,z+14,yaw-.18],[x+42,z+24,yaw+.26]])];


// Remove whole connected crowns/trunks rather than cutting through individual faces.
export function clearings(g,material){
 if(!material.name.startsWith('M_Grove'))return g;
 const p=g.attributes.position,groups=new Map(),vertices=new Map();
 function head(i){while(groups.get(i)!==i)i=groups.get(i);return i}
 for(let i=0;i<p.count;i+=3){
  const x=p.getX(i),z=p.getZ(i);
  if(ridgePlantClearance(x,z)>45&&!inWorksLot(x,z,16)&&!railVerge(x,z,38)&&!inMountainOpening(x,z,35)&&!sites.some(([a,b])=>Math.abs(x-a)<32&&Math.abs(z-b)<35)&&
     !mountainSets.some(m=>Math.abs(x-m.x)<39&&Math.abs(z-m.z)<39))continue;
  groups.set(i,i);
  for(let j=i;j<i+3;j++){
   const key=[p.getX(j),p.getY(j),p.getZ(j)].join();
   if(vertices.has(key))groups.set(head(i),head(vertices.get(key)));
   else vertices.set(key,i);
  }
 }
 if(!groups.size)return g;
 const bounds=new Map(),v=new T.Vector3();
 for(const i of groups.keys()){
  const id=head(i);if(!bounds.has(id))bounds.set(id,new T.Box3());
  for(let j=i;j<i+3;j++)bounds.get(id).expandByPoint(v.fromBufferAttribute(p,j));
 }
 const trim=new Set();
 for(const [id,b] of bounds){
  b.getCenter(v);
  if(ridgePlantClearance(v.x,v.z)<=1+Math.hypot(b.max.x-b.min.x,b.max.z-b.min.z)/2||inWorksLot(v.x,v.z,3)||railVerge(v.x,v.z,Math.max(b.max.x-b.min.x,b.max.z-b.min.z)*.5)||inMountainOpening(v.x,v.z,9)||sites.some(([x,z])=>((v.x-x-2)/17)**2+((v.z-z-5)/19)**2<1)||mountainSets.some(m=>Math.hypot(v.x-m.x,v.z-m.z)<25))trim.add(id);
 }
 const keep=[];
 for(let i=0;i<p.count;i+=3)if(!groups.has(i)||!trim.has(head(i)))keep.push(i,i+1,i+2);
 g.setIndex(keep);const rest=g.toNonIndexed();g.dispose();return rest;
}
