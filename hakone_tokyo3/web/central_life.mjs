import {junctionRadius,onJunction} from './junction_islands.mjs';
import * as T from 'three';

const names=['稲葉青果','湖畔写真店','山崎ベーカリー','富士書房','中央薬局','花の水野','喫茶 松風','金時時計店','こまち食堂','箱根文具','三浦電器','朝市鮮魚'];
const paint=['#476450','#764f3f','#47637b','#7e6551','#4a726c','#876459'];

// Outer sidewalks alongside the two central avenues. Distances are in the
// same street-local coordinates as scripts/streets.py. Each run is entirely
// between crossings and leads to a fixed shelter entrance on that sidewalk.
const runs=[
 [0,1,235],[0,1,405],[0,1,-307],[0,-1,-255],[0,-1,374],
 [1,1,257],[1,1,-322],[1,-1,304],[1,-1,-383]
];
// All four crossings use the same two-phase plan with a stagger between blocks.
export function junctionPhase(t,x,z){
 const phase=(t+(x>0?8:0)+(z>0?5:0))%42;
 if(phase<17)return {green:0,amber:-1};
 if(phase<20)return {green:-1,amber:0};
 if(phase<38&&phase>=21)return {green:1,amber:-1};
 if(phase>=38&&phase<41)return {green:-1,amber:1};
 return {green:-1,amber:-1};
}
export function downtown(scene,root,kit,board,world,angle,sidewalks){
 const fixtures=kit(),b=fixtures.box,walkers=[],evacPaths=[];
 const vec=(axis,side,s,t,y=.34)=>axis?world(t,y,s*side):world(s*side,y,t);
 root.updateWorldMatrix(true,false);
 // Find actual street-facing walls of permanent blocks. Apply the storefront
 // to the existing building face so the shop retreats and steps with its host.
 const inverse=root.matrixWorld.clone().invert(),a=new T.Vector3(),d=new T.Vector3(),c=new T.Vector3(),walls=[];
 for(const mesh of scene.children){
  if(mesh.name!=='StaticBatch_M_Porcelain_Blockout')continue;
  const p=mesh.geometry.attributes.position;
  for(let i=0;i<p.count;i+=3){
   a.fromBufferAttribute(p,i).applyMatrix4(inverse);
   if(Math.abs(a.x)>550||Math.abs(a.z)>550)continue;
   d.fromBufferAttribute(p,i+1).applyMatrix4(inverse);c.fromBufferAttribute(p,i+2).applyMatrix4(inverse);
   const minY=Math.min(a.y,d.y,c.y),maxY=Math.max(a.y,d.y,c.y);
   if(minY>.8||minY< -1.5||maxY<4.5)continue;
   const loX=Math.min(a.x,d.x,c.x),hiX=Math.max(a.x,d.x,c.x),loZ=Math.min(a.z,d.z,c.z),hiZ=Math.max(a.z,d.z,c.z);
   const axis=hiX-loX<.03?0:hiZ-loZ<.03?1:-1;
   if(axis<0)continue;
   const s=axis?(loZ+hiZ)/2:(loX+hiX)/2,lo=axis?loX:loZ,hi=axis?hiX:hiZ;
   if(Math.abs(s)<163||Math.abs(s)>196||hi-lo<6||hi-lo>75)continue;
   walls.push({axis,side:Math.sign(s),s,lo,hi,height:maxY});
  }
 }
 const used=new Set(),shopLights=[];
 function furniture(axis,side,s,t,y,width,h,depth,color){
  if(axis)b(t,y,side*s,width,h,depth,color);
  else b(side*s,y,t,depth,h,width,color);
 }
 const stops=[];
 runs.forEach(([axis,side,t],i)=>{
  const f=(s,offset,y,w,h,d,color)=>furniture(axis,side,s,t+offset,y,w,h,d,color);
  const rot=axis?(side>0?Math.PI:0):-side*Math.PI/2;
  function sign(s,offset,y,w,h,name,color,store=false){return board(root,axis?t+offset:side*s,y,axis?side*s:t+offset,w,h,name,color,rot,store)}
  // Pad and timetable sit on the landward side of the walking strip.
  f(164,0,.19,14,.35,4.8,0xaaa69b);
  f(164.3,0,3.05,8.75,.19,2.45,0x5e7776);
  for(const off of [-3.7,3.7])f(165,off,1.68,.12,2.91,.14,0x505b5b);
  f(165,0,1.74,7.53,1.24,.13,0xabbab7);
  f(164.6,1,.73,3.4,.16,.65,0x897058);
  for(const off of [-.2,2.2])f(164.6,off,.51,.13,.34,.42,0x47525a);
  f(163.65,-5.6,1.65,.10,2.68,.12,0x444d4a);
  f(163.65,-5.6,2.7,1.05,.75,.15,0xe0d8b4);
  sign(163.53,-5.6,2.7,1.03,.69,'バス','#426f65');
  sign(164.89,-2.2,1.92,1.18,1.33,'時刻表','#456b7b');
  // Visible shelter entrance for this run and a separate waiting zone.
  f(165.5,19,.23,6,.44,5.2,0x9c9b8d);
  f(166.7,19,1.84,5.8,3.24,3.1,0x506366);
  for(const off of [16.2,21.8])f(165.3,off,1.83,.24,3.2,1.55,0x9b998d);
  f(165.7,19,3.49,6.3,.24,4.7,0x718588);
  sign(165.09,19,1.92,5.26,2.7,'↓ 地下避難所','#36594e');
  stops.push({axis,side,t});

  for(const offset of [-68,-25,27,66]){
   const target=t+offset;
   const choices=walls.filter(w=>w.axis===axis&&w.side===side&&w.lo<=target+13&&w.hi>=target-13)
    .sort((a,b)=>Math.abs(a.s)-Math.abs(b.s));
   for(const w of choices){
    const key=[axis,w.s.toFixed(1),w.lo.toFixed(1),w.hi.toFixed(1)].join('/');
    if(used.has(key))continue;
    used.add(key);const no=used.size-1,mid=(w.lo+w.hi)/2,dx=mid-t,width=Math.min(11,w.hi-w.lo-.5),near=Math.abs(w.s);
    const frontage=sign(near-.14,dx,1.71,width,2.88,names[no%names.length],paint[no%paint.length],true);
    shopLights.push(frontage.material);
    if(no%4===0&&w.height>=5&&w.height<=27){
     const metal=0x828b8a,oxide=0xa65244,bays=3,bay=2.45;
     const start=dx-width*.35,top=w.height+1;
     for(let j=0;j<=bays;j++)for(const off of [.3,1.42]){
      f(near-off,start+j*bay,top/2,.1,top,.1,metal);
     }
     for(let y=3.8;y<top;y+=2.55){
      f(near-.86,start+bay*bays/2,y,bay*bays,.13,1.25,0x686f72);
      f(near-1.42,start+bay*bays/2,y+.87,bay*bays,.085,.085,metal);
      for(let j=0;j<bays;j++){
       const along=t+start+(j+.5)*bay,lateral=side*(near-1.42),tilt=(j%2?1:-1)*Math.atan2(2.5,bay);
       if(axis)b(along,y+1.25,lateral,Math.hypot(bay,2.5),.09,.09,oxide,0,0,tilt);
       else b(lateral,y+1.25,along,.09,.09,Math.hypot(bay,2.5),oxide,-tilt);
      }
     }
     // Compact fixed roof davit with a hanging hook over the servicing deck.
     f(near+1,dx,w.height+1.6,.38,3.2,.38,oxide);
     f(near-.15,dx,w.height+3.15,.32,.32,2.75,oxide);
     f(near-1.4,dx,w.height+2.2,.07,1.75,.07,metal);
     if(!scene.userData.maintenanceView){
      const v=(u,h,r)=>axis?world(u,h,r*side):world(r*side,h,u);
      scene.userData.maintenanceView={p:v(mid-13,5.3,near-23).toArray(),t:v(mid,w.height*.64,near).toArray()};
     }
    }
    // Give each trade a different silhouette at pedestrian height.
    if(no%3===1){
     for(const side of [-1,1]){
      f(near-.60,dx+side*width*.29,.46,1.15,.64,.74,0x896444);
      for(let k=0;k<3;k++)f(near-.63,dx+side*width*.29+(k-1)*.33,.84,.29,.19,.36,k%2?0xa8aa59:0xbe803b);
     }
    }else if(no%3===2){
     f(near-.62,dx-width*.31,2.46,.12,.88,.91,0xc79965);
     f(near-.75,dx+width*.30,.60,.85,1.04,.18,0x4d6659);
    }
    f(near-.69,dx,3.18,width+.18,.19,1.36,paint[no%paint.length]);
    f(near-1.29,dx,3.03,width+.18,.22,.105,0xe6d8b3);
    if(width>5&&no%4===1){
     for(const end of [-1,1]){
      f(near-1.12,dx+end*(width/2-.14),1.56,.23,3.12,.28,0x81817a);
      f(near-.64,dx+end*(width/2-.14),.19,.34,.38,1.04,0x92918a);
     }
     f(near-.70,dx,3.05,width*.53,.07,.16,0xe5d5ac);
    }
    if(no%3===0){
     f(near-.51,dx+width*.32,.73,.84,1.32,.68,0x98514b);
     f(near-.87,dx+width*.32,.91,.69,.61,.06,0xd5d6c6);
    }
    break;
   }
  }
  for(let j=0;j<10;j++){
   const k=walkers.length,period=86+(j%3)*8;
   walkers.push((time,evac)=>{
    if(!evac)evacPaths[k]=null;
    if(evac>=1)return null;
    if(evac&&evacPaths[k]){
     const path=evacPaths[k],f=evac/path.duration;
     if(f>=1)return null;
     const along=f*path.length;let n=0;
     while(n<path.dists.length-1&&along>path.dists[n])n++;
     const p=path.points[n],q=path.points[n+1],l=n?path.dists[n-1]:0;
     return [p.clone().lerp(q,(along-l)/(path.dists[n]-l)),Math.atan2(q.x-p.x,q.z-p.z),'Walk'];
    }
    const v=(time+j*8.27+i*1.73)%period,travel=(period-12)/2;
    const forward=v<travel,wait=v>=travel&&v<travel+6||v>=period-6;
    const along=forward?v:wait?(v<travel+6?travel:0):period-6-v;
    const dist=j<3?-4.8+j*1.52:-31+62*along/travel;
    const s=j<3?164.1:161.9+(forward?.34:-.27);
    const p=vec(axis,side,s,t+dist);
    if(evac){
     const points=[p,vec(axis,side,s,t+19),vec(axis,side,165.4,t+19),vec(axis,side,166.6,t+19,-2.1)];
     const clean=points.filter((q,n)=>!n||q.distanceTo(points[n-1])>.001),dists=[];let length=0;
     clean.slice(1).forEach((q,n)=>{length+=q.distanceTo(clean[n]);dists.push(length)});
     evacPaths[k]={points:clean,dists,length,duration:.34+.54*Math.min(1,length/52)};
    }
    return [p,angle+(axis?Math.PI/2:0)+(forward?0:Math.PI),j<3||wait?'Idle':'Walk'];
   });
  }
 });
 const lamps=[],geo=new T.SphereGeometry(.20,8,6);
 const red=new T.MeshBasicMaterial({color:0xff5140}),green=new T.MeshBasicMaterial({color:0x56f2b2}),amber=new T.MeshBasicMaterial({color:0xffc05c});
 for(const x of [-152,152])for(const z of [-152,152])for(const axis of [0,1])for(const side of [-1,1]){
  const approach=junctionRadius(x,z)+4;
  const cornerX=x+side*(axis?approach:-11),cornerZ=z+side*(axis?11:approach);
  b(cornerX,3.3,cornerZ,.18,6.45,.18,0x576269);
  const sx=axis?cornerX:cornerX+side*4,sz=axis?cornerZ-side*4:cornerZ;
  b((cornerX+sx)/2,6.4,(cornerZ+sz)/2,axis?.16:4,.16,axis?4:.16,0x5a6163);
  b(sx,6.19,sz,axis?.45:1.65,.68,axis?1.65:.45,0x38413f);
  for(let h=0;h<3;h++){
   const m=new T.Mesh(geo,[green,amber,red][h]);m.position.set(sx+(axis?side*.22:(h-1)*.48),6.19,sz+(axis?(h-1)*.48:side*.22));
   root.add(m);lamps.push({m,x,z,axis,h});
  }
 }
 function signals(t,evac){
  for(const {m,x,z,axis,h} of lamps){
   const phase=junctionPhase(t,x,z);
   m.visible=h===(evac>=1?2:phase.green===axis?0:phase.amber===axis?1:2);
  }
 }
 // Fixed street furniture shares the two avenue axes and their four cross streets.
 const heads=kit(),spots=[];
 const roads=[];
 const down=new T.Raycaster(undefined,new T.Vector3(0,-1,0),0,4);
 function hasSidewalk(x,z){
  down.ray.origin.copy(world(x,2,z));
  return sidewalks.some(mesh=>down.intersectObject(mesh,false).length>0);
 }
 for(const axis of [0,1])for(const lane of [-152,152])roads.push([axis,lane,-935,935,22]);
 for(const axis of [0,1]){
  for(const lane of [460,881])roads.push([axis,lane,152,lane===460?881:889,16]);
  for(let lane=(axis?114:108)-184*7;lane<1360;lane+=184)if(Math.abs(lane)>190)roads.push([axis,lane,-1350,lane<0?1350:-152,9]);
 }
 roads.push([1,-480,-152,152,18],[1,519,-152,152,18],[0,-495,-152,152,14],[0,499,-152,152,16]);
 for(const [axis,lane,start,end,width] of roads){
  for(const side of [-1,1])for(let t=start+19+(side+1)*9;t<end-10;t+=42){
   if(roads.some(([a,l,min,max])=>a!==axis&&Math.abs(t-l)<15&&min-12<lane&&lane<max+12))continue;
   if(axis===1&&lane===152&&Math.abs(t-350)<15)continue;
   const curb=lane+side*(width/2-.85),head=curb-side*2.45;
   if(onJunction(axis?curb:t,axis?t:curb,8)||!hasSidewalk(axis?curb:t,axis?t:curb))continue;
   const place=(kit,s,y,w,h,d,color)=>kit.box(axis?s:t,y,axis?t:s,axis?d:w,h,axis?w:d,color);
   place(fixtures,curb,.62,.59,.59,.59,0x717775);
   place(fixtures,curb,4,.26,7.2,.26,0x596368);
   place(fixtures,(head+curb)/2,7.53,.21,.21,2.6,0x768185);
   place(fixtures,head,7.43,.87,.32,1.42,0x394246);
   place(heads,head,7.23,.77,.13,1.29,0xffe1ac);
   const center=head-side*1.65;
   spots.push([axis?center:t,axis?t:center,axis]);
  }
 }
 const bulbs=heads.mesh(root,0,true);bulbs.name='Central streetlamp lenses';
 const glow=document.createElement('canvas');glow.width=glow.height=64;
 const brush=glow.getContext('2d'),fade=brush.createRadialGradient(32,32,0,32,32,32);
 fade.addColorStop(0,'rgba(255,213,148,.75)');fade.addColorStop(.52,'rgba(255,210,144,.30)');fade.addColorStop(1,'rgba(255,210,144,0)');
 brush.fillStyle=fade;brush.fillRect(0,0,64,64);
 const tex=new T.CanvasTexture(glow);tex.colorSpace=T.SRGBColorSpace;
 const wash=new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,blending:T.AdditiveBlending});
 const pools=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),wash,spots.length);
 const stamp=new T.Object3D();
 spots.forEach(([x,z,axis],i)=>{stamp.position.set(x,.39,z);stamp.scale.set(axis?10:15,1,axis?15:10);stamp.updateMatrix();pools.setMatrixAt(i,stamp.matrix);});
 pools.name='Central streetlamp pavement pools';root.add(pools);
 function streetLighting(night,p){
  const brightness=night*(1-.66*T.MathUtils.smoothstep(p,.09,.81));
  shopLights.forEach((m,i)=>{m.emissiveIntensity=(.35+night*(.7+(i%4)*.1))*(1-(i%9===0?.68:.98)*T.MathUtils.smoothstep(p,.01,.45));});
  bulbs.material.color.setScalar(.12+1.6*brightness);wash.opacity=.42*brightness;pools.visible=brightness>.005;
 }
 const streetscape=fixtures.mesh(root);streetscape.name='Central sidewalks and bus stops';
 streetscape.userData.shopfronts=used.size;streetscape.userData.busStops=stops.length;
 return {walkers,signals,streetLighting};
}
