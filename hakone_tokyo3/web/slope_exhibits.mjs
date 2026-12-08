import {recessedSlots,openSlot,liftThroughSlot} from './recessed_slots.mjs?v=ground-drop2';
import {displayBearing,markDisplayHead} from './display_direction.mjs';
import {applyDisplayMesh} from './display_mesh.mjs';
import {ridgeCenter,ridgeDiorama} from './ridge_diorama.mjs';
import {serviceSkirt} from './service_skirt.mjs';
import {serialPlates} from './serial_plates.mjs';
import {recordOpening,animateTerrain,forestEdge} from './mountain_cut.mjs';
import {kit} from './city_life.mjs?v=043';
import {paintedArmor,navalMiniature} from './miniature_armor.mjs';
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// Miniature scenery panels. Heights follow the rendered mesh; the clip supplies
// the repeating silhouettes, rather than the dimensions of individual props.
const strips=[
 [-2400,130,.25],[-3160,840,-.65],[-460,1870,.62],[-3020,1480,-.3],
 [1240,2850,.85],[680,3480,2.5],[-2900,2050,.37],[990,3550,2.45]
];

// Fixed poses from the reference drawing, in the miniature's local X/Z plane.
const displayYaw=[Math.PI/6,Math.PI/3,Math.PI/2,-Math.PI/7,-Math.PI/7];

function unit(pod,shaft=false,headYaw=0){
 const parts=[];
 function paint(g,c){
  const color=new T.Color(c),a=new Float32Array(g.attributes.position.count*3);
  for(let i=0;i<a.length;i+=3)color.toArray(a,i);
  g.setAttribute('color',new T.BufferAttribute(a,3));parts.push(g);
 }
 function box(x,y,z,w,h,d,c){paint(new T.BoxGeometry(w,h,d).translate(x,y,z),c)}
 if(shaft){
  // The moving skirt fills its own well even along the downhill edge.
  box(0,-3.5,0,12.12,13,11.31,0x646862);
  box(0,3.1,0,12.12,.25,11.31,0x82847a);
  for(const side of [-1,1]){
   for(const x of [-4,0,4])box(x,1.1,side*5.66,.13,3.6,.09,0x92968a);
   box(2,1.8,side*5.67,2.8,1.08,.12,0x414946);
   for(let j=0;j<3;j++)box(2,1.49+j*.28,side*5.75,2.47,.09,.1,0x8a8e82);
  }
 }
 box(0,1,0,11.8,2,9,0x545b58);
 box(0,4,0,11.4,5,8.7,pod?0x999b8d:0xacb3b1);
 for(const s of [-1,1])box(s*5.5,4.4,4.4,.32,5,.35,0x76544c);
 box(0,6.48,0,11.65,.42,8.95,0x663f40);
 for(const side of [-1,1]){
  box(0,3.35,side*4.37,11.36,.18,.12,0x41484c);
  box(-4.85,4.7,side*4.39,.17,2.9,.12,0x625455);
 }
 for(const side of [-1,1]){
  for(const x of [-4.55,4.55]){
   box(x,5.43,side*4.39,1.04,1.3,.14,0x5d6462);
   for(let i=0;i<4;i++)box(x,5.02+i*.23,side*4.49,.8,.09,.10,0x959991);
  }
 }
 const firstHeadPart=parts.length;
 if(pod&&shaft){
  for(const s of [-1,1])box(s*4.92,7.19,-3,.62,1.38,1.7,0x59605b);
 }else if(pod){
  box(0,6.8,0,10.8,3.6,8,0x777e71);
  for(let i=0;i<5;i++)paint(new T.CylinderGeometry(.91,.91,.26,12).rotateX(Math.PI/2).translate(i*2-4,6.9,4.1),0x2d3433);
 }else{
  paint(new T.CylinderGeometry(3.5,3.65,.32,20).translate(0,6.79,0),0x515b5b);
  box(-1.05,9.05,-.3,1.25,.19,1,0x747d78);
  paint(new T.CylinderGeometry(2.1,3.4,2.6,16).translate(0,7.7,0),0x858e8c);
  for(const x of [-.78,.78])box(x,8.4,2.65,.38,.48,5.5,0x464e50);
 }
 const movingHead=pod?[]:parts.splice(firstHeadPart);
 for(const head of parts.slice(firstHeadPart))head.rotateY(headYaw);
 box(-3.7,4,4.43,1.9,.32,.12,0xd5c9a2);
 const g=mergeGeometries(parts);
 if(movingHead.length){g.userData.head=mergeGeometries(movingHead);g.userData.restYaw=headYaw;movingHead.forEach(p=>p.dispose());}
 parts.forEach(p=>p.dispose());return g;
}

// A separate hinged shell for the miniature. Local origin is at its rear edge.
function podShell(){
 const k=kit(),holder=new T.Group();
 k.box(0,1.35,3.45,9.15,2.7,6.9,0x838977);
 k.box(0,2.78,3.45,9.25,.18,6.95,0x9ba28d);
 for(const z of [1.1,4.8])k.box(0,2.91,z,9.2,.12,.18,0x525a52);
 // kit wheels face the X axis; turn the recessed port strip to face forward.
 const ports=kit();
 for(let i=-2;i<=2;i++){
  ports.wheel(0,1.35,i*1.73,.81,.20,0x9a8873);
  ports.wheel(.12,1.35,i*1.73,.66,.10,0x353936);
 }
 const face=ports.mesh(holder).geometry.rotateY(-Math.PI/2).translate(0,0,6.96);
 const shell=k.mesh(holder).geometry;
 const joined=mergeGeometries([shell,face]);shell.dispose();face.dispose();
 holder.children.forEach(m=>m.material.dispose());return joined;
}

// Four small city displays follow the street-grid angle on fixed parcels.
const urban=[[-620,432,.546],[-424,-440,.546],[570,336,.546],[536,-421,.546]];
export function slopeExhibits(scene,city,terrain,equipment){
 // Index only triangles overlapping the miniature strips. Batch geometry can
 // span the entire map, so per-slot raycasts otherwise scan the whole city.
 const areas=[...strips,...urban,ridgeCenter];
 const cells=new Map(),step=20;
 const key=(i,j)=>i+2048*j;
 for(const [cx,cz] of areas)
  for(let i=Math.floor((cx-130)/step);i<=Math.floor((cx+130)/step);i++)
   for(let j=Math.floor((cz-130)/step);j<=Math.floor((cz+130)/step);j++)cells.set(key(i,j),[]);
 const verts=[new T.Vector3(),new T.Vector3(),new T.Vector3()];
 const terrainSet=new Set(terrain);
 city.traverse(o=>{
  const land=terrainSet.has(o)||o.name.startsWith("SM_Engineered_Ground_With_Actual_Vault_Openings");
  if(!o.isMesh||(!land&&!/^SM_(OSM_|Inferred_Frontage_Houses|Study_Avenues|Study_NonRetractable_City_Blocks|Study_Roof_Planes|Road_Markings|Sidewalk|Fixed_City_)/.test(o.name)))return;
  const {index,attributes}=o.geometry,p=attributes.position,n=index?.count??p.count;
  for(let k=0;k<n;k+=3){
   verts.forEach((v,j)=>v.fromBufferAttribute(p,index?index.getX(k+j):k+j).applyMatrix4(o.matrixWorld));
   const [a,b,c]=verts;
   const x0=Math.min(a.x,b.x,c.x),x1=Math.max(a.x,b.x,c.x),z0=Math.min(a.z,b.z,c.z),z1=Math.max(a.z,b.z,c.z);
   if(!areas.some(([x,z])=>x+130>x0&&x-130<x1&&z+130>z0&&z-130<z1))continue;
   const bx=b.x-a.x,bz=b.z-a.z,cx=c.x-a.x,cz=c.z-a.z,det=bx*cz-bz*cx;
   if(Math.abs(det)<.0001)continue;
   const tri={x:a.x,z:a.z,y:a.y,bx,bz,cx,cz,det,by:b.y-a.y,cy:c.y-a.y,land};
   for(let i=Math.floor(x0/step);i<=Math.floor(x1/step);i++)
    for(let j=Math.floor(z0/step);j<=Math.floor(z1/step);j++)cells.get(key(i,j))?.push(tri);
  }
 });
 function sample(x,z,land){
  let h;
  for(const t of cells.get(key(Math.floor(x/step),Math.floor(z/step)))??[]){
   if(t.land!==land)continue;
   const X=x-t.x,Z=z-t.z,u=(X*t.cz-Z*t.cx)/t.det,v=(Z*t.bx-X*t.bz)/t.det;
   if(u>=-.0001&&v>=-.0001&&u+v<=1.0001)h=Math.max(h??-Infinity,t.y+t.by*u+t.cy*v);
  }
  return h;
 }
 const height=(x,z)=>sample(x,z,true);
 const ridgeDisplay=ridgeDiorama(scene,height);
 equipment.pins('fixedMount',ridgeDisplay.mounts);equipment.pins('fixedArray',ridgeDisplay.arrays);
 function clearSlot(x,z){
  return [[0,0],[-5,-4],[5,-4],[-5,4],[5,4]].every(([u,v])=>sample(x+u,z+v,false)===undefined);
 }
 const material=paintedArmor();
 const turningRows=[];
 function addRowHeads(base,yaw){
  if(!base.geometry.userData.head)return;
  const heads=new T.InstancedMesh(base.geometry.userData.head,base.material,base.count);
  heads.castShadow=base.castShadow;heads.receiveShadow=base.receiveShadow;heads.frustumCulled=false;base.add(heads);
  turningRows.push({base,heads,yaw});
 }
 const models=[unit(false),unit(true)],naval=navalMiniature(),panels=[],pins=[],hulls=[];

 const mountainBeds=[],banks=[],patterns=[],units=[],hinges=[],shellGeometry=podShell();
 const lining=kit(),wallVertices=[];
 const carriageGeometry=new T.BoxGeometry(13.3,2.1,20.9);
 const carriageMaterial=new T.MeshStandardMaterial({color:0x636860,roughness:.91});
 const smooth=T.MathUtils.smoothstep;
 function well(p,w,d,yaw){
  const c=Math.cos(yaw),s=Math.sin(yaw);
  const edges=[[-w,-d],[w,-d],[w,d],[-w,d]];
  const corners=edges.map(([u,v])=>{const x=p.x+c*u+s*v,z=p.z-s*u+c*v;return new T.Vector3(x,height(x,z)??p.y,z)});
  const bottom=Math.min(...corners.map(v=>v.y))-16;
  lining.box(p.x,bottom-.25,p.z,w*2,.5,d*2,0x343a39,0,yaw);
  // Share exact edge endpoints; the soil meets a continuous wall on steep grades.
  for(let i=0;i<4;i++){
   const a=corners[i],b=corners[(i+1)%4],steps=Math.ceil(a.distanceTo(b)/1.5);
   const rim=t=>{const q=a.clone().lerp(b,t);q.y=(height(q.x,q.z)??q.y)-.035;return q};
   let left=rim(0);
   for(let j=1;j<=steps;j++){
    const right=rim(j/steps),lowerLeft=new T.Vector3(left.x,bottom,left.z),lowerRight=new T.Vector3(right.x,bottom,right.z);
    for(const q of [left,right,lowerRight,left,lowerRight,lowerLeft])wallVertices.push(q.x,q.y,q.z);
    left=right;
   }
  }
  return bottom;
 }
 for(const [x,z,yaw] of strips){
  const c=Math.cos(yaw),s=Math.sin(yaw);
  function point(u,v){const X=x+c*u+s*v,Z=z-s*u+c*v;return {x:X,z:Z,y:height(X,Z)}}
  const samples=[];
  for(let u=-83;u<=83;u+=5)for(let v=-40;v<=40;v+=5)samples.push(point(u,v));
  if(samples.some(p=>!Number.isFinite(p.y)||!clearSlot(p.x,p.z)))continue;
  const pose=displayYaw[pins.length%displayYaw.length];
  const slopeModels=[unit(false,true,pose-yaw),unit(true,true,pose-yaw)];
  const slots=[[],[]],ordered=[];
  for(let row=0;row<6;row++)for(let col=0;col<11;col++){
   if(row===3)continue; // An uninterrupted strip of hillside separates the two exhibits.
   const p=point((col-5)*15,(row-2.5)*13);
   const edges=[[-6,-5.7],[6,-5.7],[-6,5.7],[6,5.7]].map(([u,v])=>height(p.x+c*u+s*v,p.z-s*u+c*v)??p.y);
   p.level=Math.max(p.y-4.0,Math.min(...edges)-2.6);
   if(row>=4)p.level=Math.max(p.level,Math.max(...edges)-5.9);
   p.rear=row===4;
   ordered.push(p);
   slots[Number(row>=4)].push(p);well(p,6.1,5.7,yaw);
  }
  for(const [i,items] of slots.entries()){
   const mesh=new T.InstancedMesh(slopeModels[i],material,items.length),o=new T.Object3D();o.rotation.y=yaw;
   items.forEach((p,j)=>{o.position.set(p.x,p.level,p.z);o.updateMatrix();mesh.setMatrixAt(j,o.matrix)});
   mesh.name=i?'Hillside pod rows':'Hillside turret rows';mesh.visible=false;scene.add(mesh);panels.push(mesh);addRowHeads(mesh,yaw);
   if(i){
    const heads=new T.InstancedMesh(shellGeometry,material,items.length);
    heads.name='Hillside hinged pod shells';heads.frustumCulled=false;heads.visible=false;
    scene.add(heads);panels.push(heads);hinges.push({heads,items,yaw});
   }
  }
  mountainBeds.push(...ordered.map(p=>[p.x,p.y-.4,p.z,yaw,12.2,11.4]));
  const labels=serialPlates(ordered,yaw,pins.length+1);labels.visible=false;panels.push(labels);scene.add(labels);
  for(const [v,depth] of [[-19.5,39],[26,26]]){
   const center=point(0,v);
   patterns.push({x:center.x,z:center.z,c,s,depth});
   recordOpening(center.x,center.z,c,s,165,depth);
  }
  banks.push({point,w:165,d:78});pins.push([x,z,point(0,0).y+4,yaw]);
  // Isolated scenic units have individual terrain lids, pins and animation clocks.
  for(const [u,v] of [[-55,-70],[0,-85],[56,-68]]){
   const p=point(u,v);
   if(!Number.isFinite(p.y)||!clearSlot(p.x,p.z))continue;
   const mesh=new T.Group(),head=new T.Mesh(naval,material);
   mesh.add(markDisplayHead(head));applyDisplayMesh(head,'HillTurret');
   mesh.rotation.y=pose;mesh.visible=false;scene.add(mesh);
   const carriage=new T.Mesh(carriageGeometry,carriageMaterial);
   carriage.position.set(0,-2.12,1.8);mesh.add(carriage);
   const pc=Math.cos(pose),ps=Math.sin(pose);
   const center={x:p.x+ps*1.8,z:p.z+pc*1.8,y:p.y};
   const pitBottom=well(center,6.9,11,pose);
   const casing=serviceSkirt(6.64,10.44,-1.08,(u,v)=>{
    const ground=height(center.x+pc*u+ps*v,center.z-ps*u+pc*v)??p.y;
    return Math.min(pitBottom-p.y-.6,ground-p.y-1.75);
   });
   casing.position.z=1.8;mesh.add(casing);
   recordOpening(center.x,center.z,pc,ps,13.8,22);
   units.push({x:center.x,z:center.z,c:pc,s:ps,mesh,p,phase:0});hulls.push([p.x,p.z,p.y+4.8,pose]);
  }
 }
 if(patterns.length){
  lining.mesh(scene);
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(wallVertices,3));g.computeVertexNormals();
  scene.add(new T.Mesh(g,new T.MeshStandardMaterial({color:0x575e5b,side:T.DoubleSide,roughness:.96})));
 }
 const mountainDoors=recessedSlots(scene,mountainBeds);
 const singleDoors=recessedSlots(scene,units.map(u=>[u.x,u.p.y-.4,u.z,Math.atan2(u.s,u.c),13.8,22]));
 const aperture=animateTerrain(terrain,patterns,units);
 forestEdge(scene,banks);
 const cityBatches=[];
 for(const [x,z,yaw] of urban){
  const c=Math.cos(yaw),s=Math.sin(yaw),slots=[[],[]];
  for(let row=0;row<4;row++)for(let col=0;col<22;col++){
   const u=(col-10.5)*8,v=(row-1.5)*7+(row<2?-3.5:3.5);
   const X=x+c*u+s*v,Z=z-s*u+c*v,Y=height(X,Z);
   if(Y===undefined||Math.abs(Y-650)>.35||!clearSlot(X,Z))continue;
   slots[Number(row>=2)].push([X,Y,Z]);
  }
  slots.forEach((entries,type)=>{
   if(!entries.length)return;
   const m=new T.InstancedMesh(models[type],material,entries.length),o=new T.Object3D();
   o.rotation.y=yaw;o.scale.setScalar(.58);
   entries.forEach(([X,Y,Z],i)=>{o.position.set(X,Y-.65,Z);o.updateMatrix();m.setMatrixAt(i,o.matrix)});
   m.name='Urban display '+(type?'pods':'turrets');m.visible=false;scene.add(m);const slots=recessedSlots(scene,entries.map(([x,y,z])=>[x,y+.21,z,yaw,7.2,5.5]));cityBatches.push({m,type,slots});addRowHeads(m,yaw);
   const id=type?'pod':'tower';equipment.pins(id,[...equipment.group[id].pins,...entries.map(([X,Y,Z])=>[X,Z])]);
  });
 }
 equipment.pins('slope',pins);equipment.pins('naval',hulls);
 const hingePose=new T.Object3D();hingePose.rotation.order='YXZ';let lastTilt=-1;

 let lastCue=null;
 const poseMatrix=new T.Matrix4(),rotation=new T.Matrix4();
 return (q,dt)=>{
  if(lastCue!==equipment.approach){
   lastCue=equipment.approach;const bearing=displayBearing(lastCue);
   for(const {base,heads,yaw} of turningRows){
    rotation.makeRotationY(bearing===null?base.geometry.userData.restYaw:bearing-yaw);
    for(let i=0;i<base.count;i++){base.getMatrixAt(i,poseMatrix);heads.setMatrixAt(i,poseMatrix.multiply(rotation));}
    heads.instanceMatrix.needsUpdate=true;
   }
  }

  for(const {m,type,slots} of cityBatches){
   const a=T.MathUtils.smoothstep(q,type?.48:.29,.93)*equipment.group[type?'pod':'tower'].value;
   const lift=liftThroughSlot(a);slots.all(a);m.visible=lift>0;m.position.y=-7*(1-lift);
  }
  const t=T.MathUtils.smoothstep(q,.12,.84)*equipment.group.slope.value;
  mountainDoors.all(t);aperture.array.value=openSlot(t);
  for(const mesh of panels){
   mesh.visible=t>.52;mesh.position.y=-15*(1-smooth(t,.52,.84));
  }
  const tilt=smooth(t,.76,1);
  if(tilt!==lastTilt){
   for(const {heads,items,yaw} of hinges){
    items.forEach((p,i)=>{
     hingePose.position.set(p.x-3*Math.sin(yaw),p.level+7.48,p.z-3*Math.cos(yaw));
     hingePose.rotation.set(-tilt*(p.rear?.61:.32),yaw,0,'YXZ');
     hingePose.updateMatrix();heads.setMatrixAt(i,hingePose.matrix);
    });
    heads.instanceMatrix.needsUpdate=true;
   }
   lastTilt=tilt;
  }
  units.forEach((u,i)=>{
   const allowed=equipment.unitEnabled(i),target=allowed?1:0;
   u.phase=T.MathUtils.clamp(u.phase+Math.sign(target-u.phase)*Math.min(Math.abs(target-u.phase),dt*1.3),0,1);
   const f=smooth(q,.12,.84)*equipment.group.naval.value*u.phase;
   singleDoors.set(i,f);aperture.amount.value[i]=openSlot(f);
   u.mesh.visible=f>.52;u.mesh.position.set(u.p.x,u.p.y+.55-16*(1-liftThroughSlot(f)),u.p.z);
  });
 };
}
