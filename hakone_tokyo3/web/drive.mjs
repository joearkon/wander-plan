import {kit} from './city_life.mjs?v=043';
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {parkApproach} from './park_approach.mjs';
function coupe(){
 const wheels=[];let parts=[];const blue=0x1964a9,black=0x18202b,glass=0x304b60,steel=0xb8c4cd;
 function add(g,color,x=0,y=0,z=0){
  if(g.index)g=g.toNonIndexed();g.deleteAttribute('uv');g.translate(x,y,z);g.computeVertexNormals();
  const c=new T.Color(color),rgb=new Float32Array(g.attributes.position.count*3);
  for(let i=0;i<rgb.length;i+=3)c.toArray(rgb,i);
  g.setAttribute('color',new T.BufferAttribute(rgb,3));parts.push(g);
 }
 function box(c,x,y,z,w,h,d){add(new T.BoxGeometry(w,h,d),c,x,y,z);}
 function hull(c,rows){
  const out=[],rings=rows.map(([z,a,b,y,h])=>[[-a,y,z],[a,y,z],[b,h,z],[-b,h,z]]);
  function face(a,b,c,d){out.push(...a,...b,...c,...a,...c,...d);}
  face(...rings[0].slice().reverse());face(...rings.at(-1));
  rings.slice(1).forEach((r,i)=>{for(let j=0;j<4;j++){const k=(j+1)%4;face(rings[i][j],rings[i][k],r[k],r[j]);}});
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(out,3));add(g,c);
 }
 hull(blue,[[-2.09,.73,.83,.3,.78],[-1.27,.8,.89,.22,.84],[.78,.78,.85,.22,.73],[1.35,.8,.87,.24,.67],[2.12,.74,.8,.29,.47]]);
 hull(glass,[[-1.8,.74,.72,.76,.84],[-.69,.74,.59,.77,1.16],[.27,.73,.58,.7,1.15],[1.02,.73,.71,.67,.74]]);
 box(blue,0,1.164,-.22,1.2,.047,1.04);
 for(const s of [-1,1]){
  function strut(a,b,r){const A=new T.Vector3(...a),B=new T.Vector3(...b),mid=A.clone().lerp(B,.5);
   add(new T.CylinderGeometry(r,r,A.distanceTo(B),6).applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),B.sub(A).normalize())),blue,...mid.toArray());}
  for(const [a,b] of [[.28,1.02],[-.48,-.53],[-.69,-1.8]])strut([s*.59,1.16,a],[s*.74,.77,b],.046);
  box(blue,s*.9,.82,.64,.23,.105,.18);
  box(black,s*.856,.68,-.43,.03,.035,.15);
  box(0xc63020,s*.55,.62,-2.1,.42,.14,.042);
  for(const z of [-1.26,1.19]){
   const bodyParts=parts;parts=[];
   for(const [r,w,c] of [[.307,.215,black],[.194,.223,steel],[.14,.229,0x444956],[.066,.235,steel]])
    add(new T.CylinderGeometry(r,r,w,24).rotateZ(Math.PI/2),c,0,.307,0);
   const wheel=new T.Mesh(mergeGeometries(parts),new T.MeshStandardMaterial({vertexColors:true,roughness:.75}));wheel.position.set(s*.81,0,z);wheels.push(wheel);parts=bodyParts;
  }
 }
 for(let i=0;i<6;i++)box(black,0,.86+i*.044,-1.77+i*.15,1.34-i*.033,.035,.095);
 for(const z of [-2.11,2.12])box(black,0,.34,z,1.57,.11,.09);
 box(black,0,.49,2.01,1.48,.094,.18);
 for(let i=0;i<6;i++)box(0xfff5c7,(i-2.5)*.23,.512,2.091,.18,.073,.029);
 box(0xf3e8cf,0,.52,-2.12,.36,.18,.028);
 const mesh=new T.Mesh(mergeGeometries(parts),new T.MeshStandardMaterial({vertexColors:true,roughness:.36,side:T.DoubleSide}));
 mesh.castShadow=true;mesh.add(...wheels);mesh.userData.wheels=wheels;
 const shadow=new T.Mesh(new T.PlaneGeometry(2.45,5.1),new T.ShaderMaterial({
  transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,
  vertexShader:`varying vec2 p;
  #include <common>
  #include <logdepthbuf_pars_vertex>
  void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  #include <logdepthbuf_vertex>
  }`,
  fragmentShader:`varying vec2 p;
  #include <logdepthbuf_pars_fragment>
  void main(){
  #include <logdepthbuf_fragment>
  gl_FragColor=vec4(.026,.034,.051,.63*(1.-smoothstep(.32,1.,max(abs(p.x),abs(p.y)))));
  }`
 }));
 shadow.rotation.x=-Math.PI/2;shadow.position.y=.015;mesh.add(shadow);return mesh;
}
export function parkDrive(meta,scene,camera,controls,shots,ground,cutShoulder,roadHeight){
 const car=coupe();scene.add(car);
 const points=meta.drive.map(p=>new T.Vector3(...p)),dist=[0];
 for(let i=1;i<points.length;i++)dist.push(dist.at(-1)+points[i].distanceTo(points[i-1]));
 const lighting=parkApproach(scene,points,ground,cutShoulder);
 const turns=[380,620,830,1005,1150,1285].map(i=>[dist[i],dist[i+30]]);
 function speedAt(s){
  const gap=Math.min(...turns.map(([a,b])=>Math.max(a-s,0,s-b)));
  return Math.min(5.5+10.5*T.MathUtils.smoothstep(gap,0,60),7+9*T.MathUtils.smoothstep(end-s,85,155));
 }
 const end=dist.at(-1)-3;
 function sample(t){
  t=T.MathUtils.clamp(t,0,dist.at(-1));
  let a=0,b=dist.length-1;
  while(b-a>1){const j=(a+b)>>1;if(dist[j]<t)a=j;else b=j;}
  return points[a].clone().lerp(points[b],(t-dist[a])/(dist[b]-dist[a]));
 }
 const [x,y,z,angle]=meta.door;
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=120;
 const ctx=canvas.getContext('2d');ctx.fillStyle='#d3cbbc';ctx.fillRect(0,0,512,120);ctx.fillStyle='#252933';ctx.font='bold 76px serif';ctx.fillText('402　綾 波',18,88);
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;
 const plate=new T.Mesh(new T.PlaneGeometry(.81,.19),new T.MeshBasicMaterial({map:tex}));plate.position.set(x,y,z);plate.rotation.y=angle;scene.add(plate);
 const doorway=new T.Group();doorway.position.set(x,y,z);doorway.rotation.y=angle;scene.add(doorway);
 const hardware=kit();
 hardware.box(0,-.62,.01,.32,.07,.05,0x606866);
 hardware.box(.27,-.9,.055,.045,.17,.07,0xaaa598);
 hardware.mesh(doorway);
 shots.reiDoor.mm=32;shots.reiDoor.t=[x,y-.44,z];
 shots.reiDoor.p=[x+Math.sin(angle)*3.3+Math.cos(angle)*1.9,y+.14,z+Math.cos(angle)*3.3-Math.sin(angle)*1.9];
 shots.reiCorridor.mm=30;shots.reiCorridor.t=[x,y-.35,z];
 shots.reiCorridor.p=[x+Math.sin(angle)*4+Math.cos(angle)*7,y+.55,z+Math.cos(angle)*4-Math.sin(angle)*7];
 const bar=document.querySelector('#drive-progress'),pause=document.querySelector('#drive-pause');
 let startFraction=Number(new URLSearchParams(location.search).get('km'))*1000;
 let mode='',travel=end,paused=false;
 pause.onclick=()=>{paused=!paused;pause.textContent=paused?'继续':'暂停'};
 bar.oninput=()=>{travel=12+Number(bar.value)*(end-12)};
 function select(id){
  mode=id;const active=id==='uphill'||id==='downhill';
  bar.parentElement.hidden=!active;controls.enabled=!active;
  travel=id==='uphill'?12:id==='bridge'?dist[75]:end;
  if(active&&startFraction>0){travel=Math.min(end,Math.max(12,startFraction));startFraction=0;}
  paused=false;pause.textContent='暂停';
 }
 return {select,lighting,tick(dt,p){
  car.visible=p<.077;if(!car.visible)return;
  const active=mode==='uphill'||mode==='downhill',sign=mode==='downhill'?-1:1;
  if(active&&!paused)travel=T.MathUtils.clamp(travel+dt*sign*speedAt(travel),12,end);
  function lane(s,offset){
   const forward=sample(s+1).sub(sample(s-1));
   const side=new T.Vector3(forward.z,0,-forward.x).normalize();
   return sample(s).addScaledVector(side,offset*sign);
  }
  const rear=lane(travel-1.26*sign,1.77),front=lane(travel+1.19*sign,1.77);
  const lateral=new T.Vector3(front.z-rear.z,0,rear.x-front.x).normalize();
  function axle(point){
   const right=point.clone().addScaledVector(lateral,.81),left=point.clone().addScaledVector(lateral,-.81);
   right.y=roadHeight?.(right.x,right.z)??point.y;
   left.y=roadHeight?.(left.x,left.z)??point.y;
   point.y=(right.y+left.y)/2;
   return right.y-left.y;
  }
  const crossSlope=(axle(rear)+axle(front))/3.24;
  const dir=front.clone().sub(rear).normalize();
  lateral.y=crossSlope;
  const up=new T.Vector3().crossVectors(dir,lateral).normalize();
  lateral.crossVectors(up,dir).normalize();
  car.position.copy(rear).lerp(front,1.26/2.45);
  car.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(lateral,up,dir));
  if(roadHeight){
   car.updateMatrixWorld(true);
   for(const wheel of car.userData.wheels){
    const foot=new T.Vector3(wheel.position.x,0,wheel.position.z).applyMatrix4(car.matrixWorld);
    wheel.position.y=((roadHeight(foot.x,foot.z)??foot.y)-foot.y)/up.y;
   }
  }
  if(active){
   bar.value=(travel-12)/(end-12);
   const back=travel-7.8*sign;
   camera.position.copy(lane(back,.99));
   if(back>dist.at(-1))camera.position.addScaledVector(dir,dist.at(-1)-back);
   camera.position.y+=2.47;
   controls.target.copy(car.position).addScaledVector(dir,2.5);controls.target.y+=.76;
   if(mode==='uphill'){
    const reveal=T.MathUtils.smoothstep(travel,end-64,end);
    camera.position.y+=reveal*7;
    controls.target.lerp(new T.Vector3(...shots.park.p),reveal*.98);
   }
   camera.lookAt(controls.target);
  }
 }};
}
