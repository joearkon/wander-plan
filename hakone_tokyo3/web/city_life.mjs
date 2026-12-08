import {trafficBlocks} from './traffic_blocks.mjs';
import {aroundIsland,junctionRadius} from './junction_islands.mjs';
import {downtown,junctionPhase} from './central_life.mjs';
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {pedestrians} from './life_people.mjs?v=037';
const V=T.Vector3, angle=31.3*Math.PI/180;
const world=(x,y,z)=>new V(x,y,z).applyAxisAngle(new V(0,1,0),angle).add(new V(-100,650,-80));
const mint=0x739c89,cream=0xe6dcc3,steel=0x34434b,ink=0x18212e,yellow=0xffbd46;
export function kit(){
 const parts=[];
 function box(x,y,z,w,h,d,color,rx=0,ry=0,rz=0){
  const g=new T.BoxGeometry(w,h,d);g.rotateX(rx);g.rotateY(ry);g.rotateZ(rz);g.translate(x,y,z);
  const c=new T.Color(color),a=[];
  for(let i=0;i<24;i++)a.push(c.r,c.g,c.b);
  g.setAttribute('color',new T.Float32BufferAttribute(a,3));parts.push(g);
 }
 function mesh(parent,count=0,lit=false){
  const g=mergeGeometries(parts);parts.forEach(x=>x.dispose());
  const mat=lit?new T.MeshBasicMaterial({vertexColors:true}):new T.MeshStandardMaterial({vertexColors:true,roughness:.59});
  const m=count?new T.InstancedMesh(g,mat,count):new T.Mesh(g,mat);
  m.receiveShadow=true;m.frustumCulled=!count;parent.add(m);return m;
 }
 function wheel(x,y,z,r,w,color){
  const g=new T.CylinderGeometry(r,r,w,16);g.rotateZ(Math.PI/2);g.translate(x,y,z);
  const c=new T.Color(color),a=[];
  for(let i=0;i<g.attributes.position.count;i++)a.push(c.r,c.g,c.b);
  g.setAttribute('color',new T.Float32BufferAttribute(a,3));parts.push(g);
 }
 return {box,mesh,wheel};
}
function board(parent,x,y,z,w,h,title,bg,rot=0,store=false){
 const c=document.createElement('canvas');c.width=768;c.height=store?256:96;
 const a=c.getContext('2d');a.fillStyle=bg;a.fillRect(0,0,768,c.height);
 if(store){
  a.fillStyle='#293841';a.fillRect(0,68,768,188);
  for(let k=0;k<6;k++){
   const u=k*128;a.fillStyle='#bcb49c';a.fillRect(u,68,6,188);
   a.fillStyle='#fff4cc';a.fillRect(u+18,79,93,5);
   if(k===2||k===3){a.fillRect(u+(k===2?112:13),152,4,38);continue;}
   for(let r=0;r<3;r++){
    const v=141+r*37;a.fillStyle='#ac8860';a.fillRect(u+7,v,119,4);
    for(let j=0;j<9;j++){
     a.fillStyle=['#f2cc83','#a04d3e','#7f9993','#ecd7b6'][(j+r*k+title.length)%4];
     a.fillRect(u+9+j*13,v-22,10,22);
    }
   }
   if(k===1){a.fillStyle='#e8dfbe';a.fillRect(u+28,120,68,91);a.fillStyle='#ad462d';a.font='bold 20px serif';a.fillText('本日',u+41,155);a.fillText('特選',u+41,183);}
  }
 }
 a.fillStyle='#fff3d7';a.textAlign='center';a.textBaseline='middle';a.font='bold '+(store?45:65)+'px sans-serif';a.fillText(title,384,store?33:48,730);
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({map,emissiveMap:map,emissive:0x999999}));
 m.position.set(x,y,z);m.rotation.y=rot;parent.add(m);return m;
}
function footbridge(root){
 const fixed=kit(),span=kit(),b=fixed.box;
 const deck=new T.Group();root.add(deck);
 span.box(0,5.67,0,15.3,.66,3.7,mint);
 for(const s of [-1,1]){
  for(let i=-19;i<=19;i++)span.box(i*.39,6.56,s*1.78,.043,1.12,.05,steel);
  for(const h of [6.2,7.12])span.box(0,h,s*1.78,15.3,.075,.084,cream);
  const x=s*9.6;
  b(x,5.7,0,3.9,.6,3.7,mint);
  for(const z of [-2,2]){
   b(s*7.88,5.55,z,.53,10.52,.56,mint);
   b(s*7.88,4.32,z+.29,.34,2.53,.045,yellow);
   for(let j=0;j<7;j++)b(s*7.88,3.31+j*.32,z+.32,.26,.09,.025,steel);
  }
  b(s*7.88,10.64,0,.55,.56,4.57,mint);
  b(x,6.55,-1.78,3.8,1.1,.09,mint);b(s*11.49,6.55,0,.1,1.1,3.6,mint);
  b(s*11.13,2.9,-1.45,.51,5.3,.51,mint);
  const tilt=Math.atan2(5.68,10.8);
  b(x,2.89,7.25,3.48,.43,12.21,mint,tilt);
  for(let j=0;j<32;j++)b(x,5.89-j*5.68/32,1.85+(j+.5)*10.8/32,3.33,.21,10.8/32,steel);
  for(const dx of [-1.69,0,1.69]){
   b(x+dx,3.61,7.25,.17,.9,12.24,mint,tilt);
   b(x+dx,4.14,7.25,.19,.087,12.25,ink,tilt);
  }
  b(x,.32,13.4,3.5,.09,1.48,cream);
 }
 fixed.mesh(root).castShadow=true;span.mesh(deck);
 board(deck,0,5.66,1.861,6,.49,'第３新東京市　通学歩道橋','#41645d');
 const lamps=kit(),strip=kit();
 for(const s of [-1,1]){
  strip.box(0,5.75,s*1.86,14.84,.065,.05,0xffebba);
  lamps.box(s*7.88,9.88,2.3,.36,.62,.08,0xffefc4);
  for(const dx of [-1.69,1.69])lamps.box(s*9.6+dx,4.202,7.25,.054,.04,12,0xffdf9c,Math.atan2(5.68,10.8));
 }
 lamps.mesh(root,0,true);strip.mesh(deck,0,true);
 return deck;
}
// Rounded rectangular routes stay inside the street grid. The outer lane
// travels clockwise, keeping to the left through every junction.
function route(side,crossTown=false){
 // Divider streets from streets.py: x=-480 and 519, z=-495 and 499.
 const a=(crossTown?499.5:152)+side*2.2,b=(crossTown?152:497)+side*2.2,r=10+side*2.2;
 const cx=crossTown?19.5:0,cz=crossTown?0:2,points=[];
 for(const [x,z,start] of [[a-r,-b+r,-90],[a-r,b-r,0],[-a+r,b-r,90],[-a+r,-b+r,180]]){
  for(let i=0;i<=16;i++){
   const t=(start+i*90/16)*Math.PI/180;
   points.push(new V(cx+x+r*Math.cos(t),.185,cz+z+r*Math.sin(t)));
  }
 }
 if(side<0)points.reverse();
 return measureRoute(points);
}

function blockRoute(block){
 const nodes=block.map(([x,z])=>new V(x,.20,z));
 const points=[];
 for(let i=0;i<nodes.length;i++){
  const node=nodes[i],incoming=node.clone().sub(nodes[(i+nodes.length-1)%nodes.length]).normalize();
  const outgoing=nodes[(i+1)%nodes.length].clone().sub(node).normalize();
  // Keep local cars on the left. Main avenues have an additional outer lane.
  const offset=d=>Math.abs(d.x?node.z:node.x)===152?5.7:1.55;
  const left=d=>new V(d.z,0,-d.x).multiplyScalar(offset(d));
  const corner=node.clone().add(left(incoming));
  if(incoming.dot(outgoing)>.99){points.push(corner);continue;}
  corner.add(left(outgoing));
  const enter=corner.clone().addScaledVector(incoming,-4);
  const leave=corner.clone().addScaledVector(outgoing,4);
  points.push(...new T.QuadraticBezierCurve3(enter,corner,leave).getPoints(6));
 }
 return measureRoute(points);
}

function measureRoute(points){
 // Measure distance along the diverted lane, including its four diagonal edges.
 const lane=[],distances=[],gates=[];
 let length=0;
 for(const [i,p] of points.entries()){
  const q=points[(i+1)%points.length],leg=p.distanceTo(q),steps=Math.ceil(leg/.5);
  const stops=[];
  const horizontal=Math.abs(q.x-p.x)>Math.abs(q.z-p.z);
  const fixed=horizontal?p.z:p.x,center=Math.sign(fixed)*152;
  if(leg>20&&Math.abs(fixed-center)<9){
   const delta=horizontal?q.x-p.x:q.z-p.z;
   for(const k of [-152,152]){
    const x=horizontal?k:center,z=horizontal?center:k;
    const offset=Math.sign(delta)*(junctionRadius(x,z)+5);
    const fraction=(k-(horizontal?p.x:p.z)-offset)/delta;
    if(fraction>=0&&fraction<1)stops.push({index:Math.min(steps-1,Math.round(fraction*steps)),x,z,axis:Number(horizontal)});
   }
  }
  for(let j=0;j<steps;j++){
   const v=aroundIsland(p.clone().lerp(q,j/steps));
   if(lane.length)length+=v.distanceTo(lane[lane.length-1]);
   lane.push(v);distances.push(length);
   for(const stop of stops)if(stop.index===j)gates.push({d:length,x:stop.x,z:stop.z,axis:stop.axis});
  }
 }
 length+=lane[lane.length-1].distanceTo(lane[0]);lane.push(lane[0]);distances.push(length);
 function at(d){
  const t=((d%length)+length)%length;
  let lo=0,hi=lane.length-1;
  while(hi-lo>1){const mid=(lo+hi)>>1;if(distances[mid]<=t)lo=mid;else hi=mid;}
  return lane[lo].clone().lerp(lane[hi],(t-distances[lo])/(distances[hi]-distances[lo]));
 }
 return {length,gates,at};
}
function vehicles(root,street,traffic){
 const parkedCars=[],groups=[],dummy=new T.Object3D(),paths=[route(1),route(-1),route(1,true),route(-1,true),...trafficBlocks.map(blockRoute)];
 const assignments=[];
 const lanes=paths.map((path,lane)=>{
  const count=lane<2?54:lane<4?40:Math.max(3,Math.round(path.length/90));
  for(let j=0;j<count;j++)assignments.push({lane,j});
  return Array.from({length:count},(_,j)=>(j+.2*Math.sin(j*7.1))*path.length/count);
 });
 const paint=new T.MeshStandardMaterial({vertexColors:true,roughness:.52});
 for(let k=0;k<8;k++){
  const bus=k===7,geometry=traffic.getObjectByName('Traffic'+k).geometry;
  const slots=[];
  for(let i=0;i<assignments.length;i++)if((assignments[i].lane<4&&i%27===8?7:(i*19+Math.floor(i/9))%7)===k)slots.push(i);
  const fleet=new T.InstancedMesh(geometry,paint,slots.length);fleet.frustumCulled=false;fleet.receiveShadow=true;root.add(fleet);
  const lamps=kit();
  const halfLength=bus?4.35:k===1?1.775:[3,4,6].includes(k)?2.25:2.12;
  for(const side of [-1,1])for(const end of [-1,1]){
   lamps.box(side*(bus?1.11:.84)*.65,.698,end*(halfLength+.026),.30,.115,.01,end>0?0xffeac1:0xc94834);
  }
  const litLamps=lamps.mesh(root,slots.length,true);litLamps.frustumCulled=false;
  const models=[fleet,litLamps];

  groups.push({slots,models});
  if(!bus){
   const parked=new T.Mesh(models[0].geometry,models[0].material);
   parked.position.set(k%2?4.68:-4.68,.27,-48+k*15);parked.rotation.y=k%2?0:Math.PI;street.add(parked);parkedCars.push(parked);
  }
 }
 return (t,dt,e)=>{
  if(e<1){
   for(const [i,path] of paths.entries()){
    const old=lanes[i],next=old.slice(),step=Math.min(.25,dt)*(i%2?9.4:10.5);
    old.forEach((d,j)=>{
     const gap=(old[(j+1)%old.length]-d+path.length)%path.length;
     let distance=Math.min(step,Math.max(0,gap-13));
     for(const g of path.gates){
      if(junctionPhase(t,g.x,g.z).green!==g.axis) {
       const toLine=(g.d-d+path.length)%path.length;
       distance=Math.min(distance,toLine);
      }
     }
     next[j]=(d+distance)%path.length;
    });
    lanes[i]=next;
   }
  }
  parkedCars.forEach((car,i)=>car.visible=e<.38+i*.07);
  for(const {slots,models} of groups){
   for(const m of models)m.count=Math.ceil(slots.length*(1-e));
   if(e===1)continue;
   slots.forEach((i,j)=>{
    const seat=assignments[i],path=paths[seat.lane],dist=lanes[seat.lane][seat.j];
    const p=path.at(dist),d=path.at(dist+1.2).sub(p);
    dummy.position.copy(p);dummy.rotation.y=Math.atan2(d.x,d.z);dummy.updateMatrix();
    for(const m of models)m.setMatrixAt(j,dummy.matrix);
   });
   for(const m of models)m.instanceMatrix.needsUpdate=true;
  }
 };
}

export function cityLife(scene,camera,sidewalks,traffic,shopfronts){
 const group=(parent,x,y,z)=>{const g=new T.Group();parent.add(g);g.position.set(x,y,z);return g};
 const root=group(scene,-100,650,-80),street=group(scene,-360,650,980);
 street.add(shopfronts);
 board(street,0,6.65,8.20,6.55,.96,'箱 根 中 央 商 店 街','#705748');
 ['青果','喫茶','鮮魚','書店','甘味'].forEach((name,i)=>{
  board(street,(i-2)*1.12,5.08,8.07,.92,.55,name,['#415954','#78483c','#445b72','#746348','#805452'][i]);
 });
 root.rotation.y=angle;
 const deck=footbridge(group(root,152,0,350)),cars=vehicles(root,street,traffic),spots=[];
 // Recessed storm grates, patched asphalt and worn curb edges on the morning drive.
 const verge=kit();
 for(const side of [-1,1]){
  const curb=152+side*6.65;
  for(let j=0;j<42;j++){
   const z=282+j*4.6;
   verge.box(curb,.23,z,.25,.19,4.57,j%7===1?0x948f81:0xa6a599);
   if(j%4===0){
    verge.box(curb-side*.39,.194,z,.46,.023,1.05,0x3d4240);
    for(let slit=0;slit<8;slit++)verge.box(curb-side*.39,.211,z-.45+slit*.127,.39,.014,.031,0x83877e);
   }
   if(j%9===2)verge.box(curb-side*1.1,.19,z,.92,.018,2.4,0x494a49);
  }
 }
 verge.mesh(root);
 const names=['青果 八百正','純喫茶 湖畔','箱根パン','丸山書店','そば処 山路','宮田薬局','森の花屋','山田酒店','精肉 かねや','時計・眼鏡','写真館','新東京電器','甘味処','鈴木米店','珈琲豆','日用雑貨'];
 const colors=['#376053','#813b32','#a16231','#23466b'];
 const fittings=kit(),poles=kit(),b=poles.box;
 for(const s of [-1,1]){
  for(let i=0;i<8;i++){
   const z=49-i*14;
   const shade=colors[(i+s+1)%4];
   for(let j=0;j<16;j++){
    const color=i%3===0&&j%2?cream:shade;
    fittings.box(s*7.32,2.92,z-4.875+j*.65,1.16,.08,.65,color,0,0,s*.18);
    fittings.box(s*6.76,2.73,z-4.875+j*.65,.055,.2,.65,color);
   }
   fittings.box(s*7.1,3.8,z+5,1.8,.78,.28,shade);
   board(street,s*7.1,3.8,z+5.15,1.76,.62,names[i+(s+1)*4].slice(-3),shade);
   fittings.box(s*7.49,.74,z+5.8,.5,.65,.68,0x865239);
   fittings.box(s*7.49,1.21,z+5.8,.62,.42,.78,0x427656);
   board(street,s*7.77,1.61,z,10.8,2.38,names[i+(s+1)*4],colors[(i+s+1)%4],-s*Math.PI/2,true);
   spots.push(t=>{
    if(quietShoppingStreet)return null;
    const a=(t+i*3+s+1)%28;
    const pause=a>=10&&a<14||a>=24;
    return [new V(-360+s*7.1,650.4,980+z-5+Math.min(10,a,Math.max(0,24-a))),pause?s*Math.PI/2:a<14?0:Math.PI,pause?(i%4?'Idle':'Photo'):'Walk'];
   });
  }
  const x=152+s*10.8;
  for(const start of [188,384]){
   for(let j=0;j<4;j++){
    const z=start+j*29;
    b(x,5,z,.24,10,.24,steel);b(x,9.5,z,1.65,.13,.16,ink);
    b(x-s*.37,7.8,z,.48,.84,.51,steel);
    for(const dx of [-.66,0,.66]){
     b(x+dx,9.68,z,.11,.28,.11,cream);
     if(!j)continue;
     for(let k=0;k<8;k++){
      const h=r=>9.8-.58*Math.sin(Math.PI*r/8),dy=h(k+1)-h(k);
      b(x+dx,h(k)+dy/2,z-29+(k+.5)*29/8,.035,.035,Math.hypot(29/8,dy),ink,-Math.atan2(dy,29/8));
     }
    }
   }
   for(let j=0;j<6;j++)spots.push(t=>{
    const a=(t*1.25+j*29)%174;
    return [world(x-s*(a<87?1:2),.35,start+Math.min(a,174-a)),angle+(a<87?0:Math.PI),'Walk'];
   });
  }
 }
 poles.mesh(root);fittings.mesh(street);
 // Separate opposing lanes. The span only lifts after the last crossing.
 for(let i=0;i<10;i++)spots.push(t=>{
  const s=i%2?1:-1,a=t%90-i*3,x=s*9.6+.8*s,z=s*.6;
  const path=[[0,x,.35,24],[9,x,.35,12.65],[18,x,6,1.85],[20,x,6,z],[36,x-19.2*s,6,z],[38,x-19.2*s,6,1.85],[47,x-19.2*s,.35,12.65],[56,x-19.2*s,.35,24]];
  if(a<0||a>=56)return null;
  const n=path.findIndex(p=>p[0]>a),l=path[n-1],r=path[n],f=(a-l[0])/(r[0]-l[0]),at=k=>l[k]+(r[k]-l[k])*f;
  return [world(152+at(1),at(2),350+at(3)),angle+Math.atan2(r[1]-l[1],r[3]-l[3]),'Walk'];
 });
 const kiosk=group(scene,-274,667,-818),q=kit();
 q.box(0,1.5,0,6,3,2.1,cream);q.box(0,3,0,6.5,.24,2.7,ink);q.mesh(kiosk);
 board(kiosk,0,1.45,1.07,5.88,2.75,'えゔぁ屋','#693f75',0,true);
 for(let i=0;i<11;i++)spots.push(t=>{
  const a=(t+i*11)%110,wait=a>=50&&a<55||a>=105;
  return [new V(-325+Math.max(0,Math.min(a,50,105-a)),667,a<55?-815.5:-816.4),wait?Math.PI:a<55?Math.PI/2:-Math.PI/2,wait?'Idle':'Walk'];
 });
 // Compact fixed crossings fit between the shop eaves and curb.
 for(const [x,title] of [[1055,'学校前駅'],[1137,'第壱中学校']]){
  const g=group(scene,x,900,-1335),k=kit(),b=k.box,l=kit();
  b(0,5.05,0,2.7,.46,10.75,mint);
  for(const s of [-1,1]){
   b(s*1.29,5.86,s*.95,.09,1.16,8.85,mint);
   b(0,5.86,s*5.34,2.66,1.16,.08,mint);
   l.box(s*1.36,5.03,0,.04,.06,8.1,0xffedbd);
   for(const dx of [-.94,.94])b(dx,2.42,s*4.49,.31,4.84,.42,steel);
   for(let j=0;j<32;j++){
    const u=-s*(1.35+(j+.5)*.32),h=5.28-j*.165;
    b(u,h-.14,s*4.5,.33,.28,1.72,cream);
    if(j%3===0)for(const dz of [-.83,.83])b(u,h+.48,s*4.5+dz,.055,1.1,.055,mint);
   }
   for(const dz of [-.83,.83]){
    const tilt=s*Math.atan2(5.28,10.24);
    b(-s*6.47,2.51,s*4.5+dz,11.53,.34,.1,mint,0,0,tilt);
    b(-s*6.47,3.74,s*4.5+dz,11.53,.09,.09,steel,0,0,tilt);
   }
   board(g,s*1.35,5.91,0,4.25,.7,title+'  歩道橋','#286465',s*Math.PI/2);
  }
  k.mesh(g);l.mesh(g,0,true);
  for(let j=0;j<5;j++)spots.push(t=>{
   const f=(t+j*11+x)%62,s=f<31?1:-1,a=Math.min(f,62-f);
   const pts=[[0,-12,0,4.5],[11,-1.35,5.28,4.5],[12,0,5.28,4.5],[19,0,5.28,-4.5],[20,1.35,5.28,-4.5],[31,12,0,-4.5]];
   const i=Math.max(1,pts.findIndex(v=>v[0]>=a)),p=pts[i-1],q=pts[i],at=n=>T.MathUtils.lerp(p[n],q[n],(a-p[0])/(q[0]-p[0]));
   const offset=s*.36;
   return [new V(x+at(1)+offset*Math.max(0,1-Math.abs(at(1))/1.35),900+at(2)+.045,-1335+at(3)+offset),Math.atan2(s*(q[1]-p[1]),s*(q[3]-p[3])),'Walk'];
  });
 }
 // Street-level shelter entrances. Follow bridge steps before leaving the sidewalk.
 const gates=kit(),mouths=[190,232,273,375,418,466];
 for(const s of [-1,1])for(const z of mouths){
  const x=152+s*12.4;
  gates.box(x,1.65,z,2.45,3.3,3.6,steel);
  gates.box(x-s*1.25,1.44,z,.12,2.62,2.75,ink);
  gates.box(x,3.35,z,2.85,.18,3.94,mint);
  board(root,x-s*1.34,2.88,z,3.35,.53,'↓ 地下避難所','#207252',-s*Math.PI/2);
  board(root,x,2.65,z+1.83,2.34,.49,'地下避難所','#207252');
 }
 gates.mesh(root);
 let evac=0,quietShoppingStreet=false;
 const routes=spots.map((fn,i)=>{
  let path;
  return t=>{
   if(!evac){path=null;return fn(t)}
   if(evac>=1)return null;
   if(!path){
    const start=fn(t);if(!start)return null;
    const p=start[0],pts=[p];
    if(p.z>800){
     const shop=1029-Math.round((1029-p.z)/14)*14;
     pts.push(new V(p.x,p.y,shop),new V(-360+Math.sign(p.x+360)*8.5,p.y,shop));
    }else if(p.z<-1200){
     // Follow the nearest flight to the school or the station side.
     const x=p.x<1096?1055:1137,s=p.z>-1335?1:-1;
     if(p.y>905.25)pts.push(new V(x,905.3,-1335+s*4.5),new V(x-s*1.35,905.3,-1335+s*4.5));
     pts.push(new V(x-s*12,900,-1335+s*4.5),new V(x-s*12,900,-1335+s*6.4));
    }else if(p.z<-700){
     pts.push(new V(-326,667,p.z),new V(-326,667,-819),new V(-345,667,-818),new V(-345,658,-798));
    }else{
     const local=root.worldToLocal(p.clone()),s=Math.sign(local.x-152)||1;
     if(local.y>5.95)pts.push(world(152+s*10.4,6,local.z),world(152+s*10.4,6,351.85));
     if(local.y>.4)pts.push(world(local.y>5.95?152+s*10.4:local.x,.35,362.65));
     const z=mouths.reduce((a,b)=>Math.abs(a-local.z)<Math.abs(b-local.z)?a:b);
     pts.push(world(152+s*9.65,.35,z),world(152+s*12,.35,z));
    }
    pts.push(pts.at(-1).clone().add(new V(0,-2.3,0)));
    path=new T.CurvePath();
    for(let j=1;j<pts.length;j++)if(pts[j].distanceTo(pts[j-1])>.001)path.add(new T.LineCurve3(pts[j-1],pts[j]));
   }
   const f=evac/(Math.min(.88,.23+path.getLength()/42)+i%5*.023);
   if(f>=1)return null;
   const p=path.getPoint(f),d=path.getPoint(Math.min(1,f+.001)).sub(p);
   return [p,Math.atan2(d.x,d.z),'Walk'];
  };
 });
 const central=downtown(scene,root,kit,board,world,angle,sidewalks);
 routes.push(...central.walkers.map(walk=>time=>walk(time,evac)));
 const people=pedestrians(scene,kit,routes);
 let t=27;
 return (dt,p,night,stillPeople=false)=>{
  quietShoppingStreet=stillPeople;
  evac=Math.min(1,p/.08);
  if(!evac)t+=dt;const a=t%90;
  deck.position.y=3.5*(T.MathUtils.smoothstep(a,66,73)-T.MathUtils.smoothstep(a,81,88));
  central.streetLighting(night,p);central.signals(t,evac);cars(t,dt,evac);people(stillPeople?27:t,dt,camera);
 };
}
