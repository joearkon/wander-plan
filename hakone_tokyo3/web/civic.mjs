import {cityRail} from './city_rail.mjs';
import {passengerWindow} from './passenger_window.mjs';
import {schoolVector,campusTurn} from './school_grade.mjs';
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
export function progress(t,d,pause=8){
 const cycle=d+pause,u=t%(2*cycle);
 const f=Math.max(0,(u%cycle-pause)/d);
 const ease=f*f*(3-2*f);
 return u>=cycle?1-ease:ease;
}
export function transit(scene,signs){
 const cream=0xf5e6cf,red=0xb93226,black=0x26313d,glass=0x244465;
 function train(){
  const parts=[],trainGroup=new T.Group(),paint=new T.MeshStandardMaterial({vertexColors:true,roughness:.48});
  function box(x,y,z,w,h,d,color){
   const g=new T.BoxGeometry(w,h,d);g.translate(x,y,z);
   const col=new T.Color(color),a=[];
   for(let i=0;i<g.attributes.position.count;i++)a.push(col.r,col.g,col.b);
   g.setAttribute('color',new T.Float32BufferAttribute(a,3));parts.push(g);
  }
  const L=18.6;
  for(const x of [-19,0,19]){
   box(x,2.14,0,L,2.72,2.78,0xc7ccce);
   box(x,1.18,0,L+.01,.78,2.81,cream);
   box(x,1.76,0,L+.02,.53,2.82,0xc9692c);
   box(x,3.59,0,L,.21,2.74,0x929799);
   box(x,3.85,0,3,.36,1.9,cream);
   for(const s of [-1,1]){
    for(const flank of [-1,1]){
     box(x+s*L*.31,-.12,flank*.92,3.6,1.65,.48,black);
     box(x+s*L*.31,-.38,flank*1.17,2.8,.55,.08,0x48515b);
    }
    box(x+s*L*.5,2.6,0,.08,1.35,2.44,glass);
    for(const z of [-.92,.92])box(x+s*L*.501,1.61,z,.08,.21,.24,0xffd482);
    const n=13;
    for(let j=0;j<n;j++){
     const q=x+(j-(n-1)/2)*(L-.8)/n;
     if(j%5===1)box(q,2.1,s*1.405,1.23,2.28,.032,0xa54b3b);
     box(q,2.56,s*1.43,1.03,1.08,.06,glass);
     box(q,2.54,s*1.47,.035,1.09,.024,black);
    }
   }
   for(const u of [-6,6])for(let j=0;j<8;j++)box(x+u+j*.17,3.76,0,.09,.09,1.78,0x525c63);
   const g=mergeGeometries(parts);g.translate(-x,0,0);parts.forEach(p=>p.dispose());parts.length=0;
   const car=new T.Mesh(g,paint);car.receiveShadow=true;
   if(x!==0){
    const destination=document.createElement('canvas');destination.width=512;destination.height=128;
    const c=destination.getContext('2d');c.fillStyle='#19252b';c.fillRect(0,0,512,128);
    c.fillStyle='#ffc15b';c.textAlign='center';c.font='bold 62px sans-serif';c.fillText('新真鶴',256,68);
    c.font='32px sans-serif';c.fillText('Shin-Manazuru',256,110);
    const tex=new T.CanvasTexture(destination);tex.colorSpace=T.SRGBColorSpace;
    const display=new T.Mesh(new T.PlaneGeometry(1.25,.32),new T.MeshBasicMaterial({map:tex}));
    display.position.set(Math.sign(x)*(L*.5+.085),3.18,0);display.rotation.y=Math.sign(x)*Math.PI/2;car.add(display);
   }
   trainGroup.add(car);
  }
  scene.add(trainGroup);return trainGroup;
 }
 const metro=train(),cars=metro.children.slice(),paint=cars[0].material;
 let loop;
 for(const [text,x,y,z,w,h,bg] of signs){
  const c=document.createElement('canvas');c.width=text==='CLOCK'?256:1024;c.height=text==='CLOCK'?256:128;
  const a=c.getContext('2d');a.fillStyle=bg;a.fillRect(0,0,c.width,c.height);
  a.textAlign='center';a.textBaseline='middle';a.fillStyle='#fff4dc';
  if(text==='CLOCK'){
   a.translate(128,128);a.beginPath();a.arc(0,0,119,0,Math.PI*2);a.fill();
   a.fillStyle=bg;for(let i=0;i<12;i++){a.fillRect(-4,-111,8,15);a.rotate(Math.PI/6);}
   a.rotate(Math.PI*.8);a.fillRect(-5,-91,10,98);a.rotate(Math.PI*.6);a.fillRect(-7,-61,14,70);
  }else{a.font='bold 91px sans-serif';a.fillText(text,512,66,983);}
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({map:tex,emissiveMap:tex,emissive:0x777777}));
  m.position.set(x,y,z);
  if(text==='CLOCK'||text==='屋 上'){
    [m.position.x,m.position.z]=campusTurn(x,z);m.rotation.y=Math.PI;
  }
  scene.add(m);
  if(['LAWSON','箱根ベーカリー','文具 ・ 書籍','野沢金属','展望茶屋'].includes(text)){
   const panel=document.createElement('canvas');panel.width=1536;panel.height=256;
   const g=panel.getContext('2d');g.fillStyle='#374553';g.fillRect(0,0,1536,256);
   for(let j=0;j<8;j++){
    const u=j*192;g.fillStyle='#faedcb';g.fillRect(u+25,19,118,4);
    if(j===3||j===4){g.fillStyle='#d3cec1';g.fillRect(u+14,105,5,62);continue;}
    for(let k=0;k<4;k++){
     const v=84+38*k;g.fillStyle='#a49d88';g.fillRect(u+7,v,175,5);
     for(let b=0;b<13;b++){
      const h=15+(b*23+k*11+j)%14;
      g.fillStyle=['#637c80','#a57453','#c8b897','#80866d','#914e45'][(b*b+j+k)%5];
      g.fillRect(u+10+13*b,v-h,10,h);
     }
    }
    if(j%3===1){
     g.fillStyle='#fde4b1';g.fillRect(u+46,65,91,122);
     g.fillStyle='#a73528';g.font='bold 24px sans-serif';g.fillText(text==='LAWSON'?'お弁当':'新入荷',u+54,100);
     g.fillStyle='#244b63';g.fillRect(u+56,119,71,52);
    }
   }
   const t=new T.CanvasTexture(panel);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;
   const front=new T.Mesh(new T.PlaneGeometry(w/.84-.58,2.60),new T.MeshStandardMaterial({map:t,emissiveMap:t,emissive:0x999999,roughness:.24}));
   front.position.set(x,y-1.86,z-1.054);scene.add(front);
  }
 }
 // Filtered chain-link overlay on the existing structural rails.
 const canvas=document.createElement('canvas');canvas.width=canvas.height=64;
 const ctx=canvas.getContext('2d');ctx.strokeStyle='#345952';ctx.lineWidth=2.7;
 ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(64,64);ctx.moveTo(0,64);ctx.lineTo(64,0);ctx.stroke();
 const map=new T.CanvasTexture(canvas);map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=4;map.colorSpace=T.SRGBColorSpace;
 const nets=[];
 for(const [x,y,z,w,d,H] of [[1195,1460,915.8,21,93,1.65],[1140,1516,915.8,160,18,1.65],[1183,1388,901.1,36,23,2.45]]){
  for(const side of [-1,1])for(const axis of [0,1]){
   const L=axis?d:w,g=new T.PlaneGeometry(L,H),uv=g.attributes.uv;
   for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*L/.105,uv.getY(i)*H/.12);
   if(axis)g.rotateY(Math.PI/2);
   g.translate(x+(axis?side*w/2:0),z+H/2,-y+(axis?0:side*d/2));g.rotateY(Math.PI);g.translate(2240,0,-2900);nets.push(g);
  }
 }
 scene.add(new T.Mesh(mergeGeometries(nets),new T.MeshStandardMaterial({map,side:T.DoubleSide,transparent:true,depthWrite:false})));
 nets.forEach(g=>g.dispose());
 const crowd=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial(),14*8);
 crowd.frustumCulled=false;scene.add(crowd);
 const pose=new T.Object3D(),part=new T.Object3D(),matrix=new T.Matrix4();
 function walking(t){
  let n=0;
  for(let i=0;i<14;i++){
   const a=(t*1.3+i*39+(i%2)*11)%322,back=a>161,s=back?322-a:a;
   const road=s<130, stride=Math.sin(t*10+i)*.39;
   pose.position.set(road?1030+s:1160+(back?.65:0),900+(s>146?.16:.01),road?-1339.35-(back?.65:0):-1339.35-(s-130));
   schoolVector(pose.position);pose.rotation.y=(road?Math.PI/2:Math.PI)+(back?Math.PI:0);pose.updateMatrix();
   function limb(x,y,z,w,h,d,col,angle=0){
    part.position.set(x,y,z);part.scale.set(w,h,d);part.rotation.x=angle;part.updateMatrix();
    crowd.setMatrixAt(n,matrix.multiplyMatrices(pose.matrix,part.matrix));
    if(!initialized)crowd.setColorAt(n,new T.Color(col));n++;
   }
   limb(0,1,0,.37,.54,.24,i%4?cream:glass);
   limb(0,1.39,0,.21,.24,.21,0xd6a37b);limb(0,1.51,-.02,.24,.13,.23,black);
   limb(0,1,-.17,.32,.38,.18,0x5e4337);
   for(const j of [-1,1]){
    limb(.095*j,.39,-stride*j*.34,.14,.76,.16,black,stride*j);
    limb(.23*j,.97,stride*j*.22,.08,.49,.1,cream,-stride*j);
   }
  }
  initialized=true;crowd.instanceMatrix.needsUpdate=true;
 }
 let elapsed=0,initialized=false;
 const trim=passengerWindow();cars[1].add(trim);
 function placeTrain(distance){
  for(let i=0;i<cars.length;i++){
   const s=distance+(1-i)*19,p=loop.sample(s),ahead=loop.sample(s+1);
   cars[i].position.set(p.x,p.y,p.z);
   cars[i].rotation.set(0,Math.PI-p.angle,-Math.atan2(ahead.y-p.y,1),'YXZ');
  }
 }
 function tick(dt,p){
  crowd.visible=p<.074;
  if(crowd.visible){elapsed+=dt;walking(elapsed);}
  if(trim.visible)return;
  metro.visible=crowd.visible;
  if(metro.visible)placeTrain(loop.distanceAt(elapsed));
 }
 tick.windowPosition=(seconds,eye)=>{
  // Run on the same timetable and graded track as the ordinary train.
  placeTrain(1345-1307*progress(165+seconds,91));metro.visible=trim.visible=true;
  paint.visible=false;
  return cars[1].localToWorld(eye.set(.12,2.38,-.82));
 };
 tick.leaveWindow=()=>{trim.visible=false;paint.visible=true;};
 tick.buildLoop=(ground,buildings)=>{loop=cityRail(scene,ground,buildings);if(new URLSearchParams(location.search).get("preset")==="cityRail")elapsed=loop.centralArrival;};
 return tick;
}
