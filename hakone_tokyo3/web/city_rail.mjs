import {pierFoot} from './pier_foot.mjs';
import {homeLight} from './home_lights.mjs';
import {kit} from './city_life.mjs?v=043';
import * as T from 'three';
import {schoolPoint} from './school_grade.mjs';

// Closed guideway clearance, including the landward platforms.
export function railVerge(x,z,radius=0){

 const dx=Math.abs(x-30)-1040,dz=Math.abs(z-107)-770;
 const distance=Math.hypot(Math.max(0,dx),Math.max(0,dz))+Math.min(0,Math.max(dx,dz))-150;
 return Math.abs(distance)<10+radius;
}

// Record remaining building envelopes while the source meshes still have names.
export function railBuildings(){
 const cells=new Map(),size=8;
 function capture(g,name){
  if(!/^SM_(Collector_District_Dome|Study_NonRetractable|Study_Roof_Planes|Fixed_City_Horizontal|OSM_Context_Footprints|Inferred_Frontage|Estate_Homes|Study_East_Hillside|Housing_Roofs|District_[126]$|02_Inferred_Infill|Lakeside_07_08_[126]$)/.test(name))return;
  const p=g.attributes.position;
  for(let i=0;i<p.count;i+=3){
   if(!railVerge(p.getX(i),p.getZ(i),320))continue;
   let xmin=Infinity,xmax=-Infinity,zmin=Infinity,zmax=-Infinity,top=-Infinity;
   for(let j=i;j<i+3;j++){
    const [x,y,z]=schoolPoint([p.getX(j),p.getY(j),p.getZ(j)]);
    xmin=Math.min(xmin,x);xmax=Math.max(xmax,x);zmin=Math.min(zmin,z);zmax=Math.max(zmax,z);top=Math.max(top,y);
   }
   if(!railVerge((xmin+xmax)/2,(zmin+zmax)/2,Math.hypot(xmax-xmin,zmax-zmin)/2+10))continue;
   for(let a=Math.floor(xmin/size);a<=Math.floor(xmax/size);a++)for(let b=Math.floor(zmin/size);b<=Math.floor(zmax/size);b++){
    const key=a+','+b;cells.set(key,Math.max(cells.get(key)??-Infinity,top));
   }
  }
 }
 function roof(x,z,r){
  let h=-Infinity;
  for(let a=Math.floor((x-r)/size);a<=Math.floor((x+r)/size);a++)for(let b=Math.floor((z-r)/size);b<=Math.floor((z+r)/size);b++)h=Math.max(h,cells.get(a+','+b)??-Infinity);
  return h;
 }
 return {capture,roof};
}

// Distance in scene metres, starting at the eastern end of the original viaduct.
export function cityRail(scene,ground,buildings){
 const V=T.Vector3,parts=[];let length=0,x=1044,z=-813,heading=Math.PI;
 function segment(run,turn=0){
  const ox=x,oz=z,a=heading,k=turn/run;
  function point(s){
   const b=a+k*s;
   return {x:ox+(turn?(Math.sin(b)-Math.sin(a))/k:s*Math.cos(a)),z:oz+(turn?(Math.cos(a)-Math.cos(b))/k:s*Math.sin(a)),angle:b};
  }
  parts.push({start:length,point});length+=run;({x,z}=point(run));heading+=turn;
 }
 const bend=150*Math.PI/2;
 segment(2054);segment(bend,-Math.PI/2);segment(1540);segment(bend,-Math.PI/2);
 segment(2080);segment(bend,-Math.PI/2);segment(1540);segment(bend,-Math.PI/2);segment(26);
 function flat(distance){
  const d=((distance%length)+length)%length;
  const part=parts.findLast(p=>p.start<=d);
  return part.point(d-part.start);
 }
 const stops=[{s:38,name:'山麓'},{s:1345,name:'中央北'},
  {s:2054+bend+790,name:'西通り'},{s:2054+2*bend+1540+1040,name:'桃源台中央'},
  {s:2054+3*bend+1540+2080+770,name:'東口'}];
 const count=Math.ceil(length/6),step=length/count;
 const heights=Array.from({length:count},(_,i)=>{
  const d=i*step,p=flat(d);
  return d<=1384?666:Math.max(666,ground(p.x,p.z)+14,buildings.roof(p.x,p.z,8)+6);
 });
 for(const stop of stops.slice(2)){
  const mid=Math.round(stop.s/step),level=Math.max(...heights.slice(mid-8,mid+9));
  for(let i=mid-8;i<=mid+8;i++)heights[i]=level;
 }
 // Ease into terrain rises ahead of the train, keeping station decks level.
 for(let pass=0;pass<2;pass++)for(const direction of [1,-1])for(let j=0;j<count;j++){
  const i=direction===1?j:count-1-j;
  if(i*step<=1384)continue;
  heights[i]=Math.max(heights[i],heights[(i-direction+count)%count]-.10*step);
 }
 // Meet the fixed northern deck tangentially at both ends.
 for(let i=0;i<count;i++){
  const d=i*step,approach=Math.max(0,Math.min(d-1384,length-d));
  heights[i]=Math.min(heights[i],666+.08*approach);
 }
 function sample(distance){
  const d=((distance%length)+length)%length,p=flat(d),u=d/step,i=Math.floor(u);
  p.y=d<=1384?666:T.MathUtils.lerp(heights[i],heights[(i+1)%count],u-i);return p;
 }
 const root=new T.Group();root.name='City elevated loop';scene.add(root);
 const canopyLights=kit();
 const sections=[],pose=new T.Object3D();
 function box(p,w,h,d,color,turn=0,tilt=0){
  pose.position.copy(p);pose.rotation.set(0,turn,tilt,'YXZ');pose.scale.set(w,h,d);pose.updateMatrix();sections.push([pose.matrix.clone(),color]);
 }
 function near(p,along,up,side){
  return new V(p.x+along*Math.cos(p.angle)-side*Math.sin(p.angle),p.y+up,p.z+along*Math.sin(p.angle)+side*Math.cos(p.angle));
 }
 const n=Math.ceil(length/6),span=length/n;
 for(let i=0;i<n;i++){
  const s=i*span,p=sample(s+span/2),dy=sample(s+span).y-sample(s).y;
  const tilt=Math.atan2(dy,span);
  for(const [up,h,width,col] of [[-1.32,2.15,1.05,0x828a90],[-.12,.24,1.20,0xd5d2c4],[-.72,.24,1.16,0x586571],[-1.62,.18,1.14,0x616c74]]){
   box(near(p,0,up,0),span+.08,h,width,col,-p.angle,tilt);
  }
  if(i%6===0&&s>1384){
   const foot=pierFoot(ground,p.x,p.z,2.4,2.8,-p.angle),h=p.y-2.4-foot;
   if(h>0&&buildings.roof(p.x,p.z,2.5)<foot+1)box(new V(p.x,foot+h/2,p.z),2.4,h,2.8,0x92938a,-p.angle);
  }
 }
 for(const station of stops.slice(2)){
  const p=sample(station.s),yaw=-p.angle;
  const place=(s,y,l,w,h,d,col)=>box(near(p,s,y,l),w,h,d,col,yaw);
  if(station.name==='桃源台中央'){
   for(let u=-28;u<=28;u+=7){
     const q=near(p,u,7.28,5.2);canopyLights.box(q.x,q.y,q.z,2.6,.08,.17,0xffebc4,0,-p.angle);
     place(u,1.051,2.52,1.54,.042,.42,0xbca866);
   }
   // Head house across two paths with a visible diverging guide beam at the throat.
   for(const side of [-1,1]){
    const l=side<0?-11:11;
    for(const u of [-28,-4,24]){
     const pier=near(p,u,0,l),base=pierFoot(ground,pier.x,pier.z,2.2,3.4,yaw),high=p.y-.78;
     if(high>base)place(u,(high+base)/2-p.y,l,2.2,high-base,3.4,0x929b9b);
     place(u,-1.12,l,3.7,.75,6.2,0xa6acab);
    }
    place(0,2,l,67,5.6,6,0xbfc6c8);
    for(const u of [-33.55,33.55]){
     place(u,2.3,l,.14,1.15,5.6,0x556875);
     place(u,1.42,l,.24,.16,5.88,0x838f95);
     for(const off of [-1.8,0,1.8])place(u,2.3,l+off,.17,1.2,.1,0xa2adae);
    }
    place(0,5.2,l,66,1.05,6.08,0x434f58);
    place(0,6.7,l,67,1.85,6.2,0xd8dcdb);
    for(let u=-31;u<=31;u+=5)place(u,5.25,l,.18,1.2,6.13,0x8a969d);
   }
   const sidewalk=near(p,-25,0,18),street=ground(sidewalk.x,sidewalk.z)-p.y;
   place(-25,street+1.95,18,14,4.1,6.2,0xc7c8bd);
   place(-25,street+2,21.16,11.7,3.3,.13,0x526773);
   place(-25,street+4.11,21.9,15,.28,3.5,0x758987);
   for(const u of [-31,-26,-21])place(u,street+1.88,23,.17,3.9,.17,0x707e80);
   place(0,8.05,-2,67,.55,25,0xacb6ba);
   for(let u=-30;u<=30;u+=6)place(u,7.6,-2,.3,.55,24,0x72818a);
   for(let j=0;j<66;j++){
    const at=u=>-5.8*T.MathUtils.smoothstep(u,-75,-39);
    const u=-74+j*1.6,branch=s=>near(sample(station.s+s),0,-1.025,at(s)),a=branch(u),b=branch(u+1.6);
    const dir=b.clone().sub(a);
    box(a.lerp(b,.5),dir.length()+.03,2.05,1.04,0x879298,-Math.atan2(dir.z,dir.x),Math.atan2(dir.y,Math.hypot(dir.x,dir.z)));
   }
   for(let j=0;j<4;j++){
    place(-43-j*3,1.1,4.5,1.5,2.3,1.05,0x97a4a9);
    place(-43-j*3,1.2,3.94,.96,1.74,.08,0x617078);
   }
   const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=256;
   const c=canvas.getContext('2d');c.fillStyle='#e4e7e4';c.fillRect(0,0,1024,256);
   c.fillStyle='#304752';c.textAlign='center';
   for(const [text,font,y] of [['第３新東京市モノレール',38,49],['桃源台中央駅',102,155],['Tougendai Chūō Station',39,221]]){
    c.font='bold '+font+'px sans-serif';c.fillText(text,512,y);
   }
   const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
   const board=new T.Mesh(new T.PlaneGeometry(8.6,2.15),new T.MeshBasicMaterial({map:tex}));
   board.position.copy(near(p,-33.55,5.95,-10));board.rotation.y=-p.angle-Math.PI/2;root.add(board);
  }
  place(0,.1,5,72,1.8,6.7,0xb0ada1);place(0,1.03,2.15,71,.06,.32,0xe5b950);
  if(station.name!=='桃源台中央')place(0,4.75,5.1,50,.38,6.4,0x587672);
  for(const s of [-22,-8,8,22]){
   place(s,2.9,6.5,.24,3.65,.24,0x727b7e);place(s,1.55,5.5,3.7,.4,.8,0xa88161);
  }
  const foot=ground(p.x,p.z),rise=p.y+1-foot,steps=Math.ceil(rise/.19);
  for(let j=0;j<steps;j++)place(36+j*.30,.98-(j+.5)*rise/steps,5, .31,.25,2.3,0xa9aba2);
  const c=document.createElement('canvas');c.width=512;c.height=80;
  const g=c.getContext('2d');g.fillStyle='#254e50';g.fillRect(0,0,512,80);g.fillStyle='#fff4d8';g.font='bold 45px sans-serif';g.textAlign='center';g.fillText(station.name,256,55);
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
  const sign=new T.Mesh(new T.PlaneGeometry(9,1.35),new T.MeshBasicMaterial({map:tex,side:T.DoubleSide}));
  sign.position.copy(near(p,0,3.8,2.15));sign.rotation.y=yaw+Math.PI;root.add(sign);
 }
 const mesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial({roughness:.82}),sections.length);
 sections.forEach(([matrix,col],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,new T.Color(col));});root.add(mesh);
 const legs=stops.map(({s},i)=>{
  const run=(stops[(i+1)%stops.length].s-s+length)%length;
  return {s,run,duration:run/21+4};
 });
 const period=legs.reduce((sum,l)=>sum+6+l.duration,0);
 function distanceAt(t){
  t=((t%period)+period)%period;
  for(const l of legs){
   if(t<6)return l.s;t-=6;
   if(t<=l.duration){
    const left=l.duration-t;
    const distance=t<4?21*t*t/8:left<4?l.run-21*left*left/8:21*(t-2);
    return l.s+distance;
   }
   t-=l.duration;
  }
  return stops[0].s;
 }
 let conflicts=0,fixedConflicts=0;
 for(let d=0;d<length;d+=2){
  const p=sample(d);
  if(buildings.roof(p.x,p.z,3.5)>p.y-2.5){if(d<=1384)fixedConflicts++;else conflicts++;}
 }
 const lamps=canopyLights.mesh(root,0,true);
 lamps.onBeforeRender=()=>lamps.material.color.setScalar(.25+1.5*homeLight.value);
 root.userData.clearance={conflicts,fixedConflicts};
 return {sample,distanceAt,length,stops,period,centralArrival:legs.slice(0,3).reduce((t,l)=>t+6+l.duration,0)-5};
}

