import {recessedSlots,liftThroughSlot} from './recessed_slots.mjs?v=ground-drop2';
import {weatherEquipment,weatherPaint} from './equipment_patina.mjs?v=baked2';
import {displayRank} from './display_rank.mjs?v=well4';
import {displayBearing} from './display_direction.mjs';
import {scenicBattery} from './scenic_battery.mjs?v=well4';
import {overlapsJunction} from './junction_islands.mjs';
import {applyDisplayMesh} from './display_mesh.mjs';
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {perimeterPose,stagedRise} from './lift.mjs?v=042';

// Scenic shells only. The four verges face block E, outside the vault collars.
const chalk=0xbac3c5,ink=0x293546,steel=0x647586,red=0xc33421,trim=0x793532;
import {lots as candidateLots} from './verges.mjs?v=043';
const lots=candidateLots.filter(([x,z])=>Math.abs(x+208)>58||z< -254||z> -120);
const rimPods=[[-60,-169,0],[60,-169,0],[-171,-60,1],[-171,60,1],
 [-60,169,2],[60,169,2],[171,-60,3],[171,60,3]];
const craneLots=new Set(lots.filter(([x,z,r,d,layer])=>layer===0&&
 ((Math.abs(x)>780&&Math.abs(z)===70)||(Math.abs(z)>810&&Math.abs(x)===70))));
function model(crane,bank=false){
 const parts=[],V=T.Vector3;
 function put(g,c){
  const a=new Float32Array(g.attributes.position.count*3),color=new T.Color(c);
  for(let i=0;i<a.length;i+=3)color.toArray(a,i);
  g.setAttribute('color',new T.BufferAttribute(a,3));parts.push(g);
 }
 const b=(x,y,z,w,h,d,c)=>put(new T.BoxGeometry(w,h,d).translate(x,y,z),c);
 function strut(x,y,z,X,Y,Z,r,c){
  const delta=new V(X-x,Y-y,Z-z);
  put(new T.BoxGeometry(r,delta.length(),r).applyQuaternion(new T.Quaternion().setFromUnitVectors(new V(0,1,0),delta.normalize())).translate((X+x)/2,(Y+y)/2,(Z+z)/2),c);
 }
 if(!crane&&bank>=2){
  // Narrow waist, cantilevered sign band and three distinct silhouettes.
  const tone=bank===3?0x646f75:0xa3afaf;
  b(0,2,0,15,4,8,ink);
  b(0,13,0,bank===3?6:11,20,6.5,tone);
  b(0,25,0,14.2,5.72,8.49,steel);
  for(const s of [-1,1]){
   b(0,22.1,s*4,14.65,.53,.46,trim);
   for(const t of [-1,1]){
    strut(t*7,3,s*3.6,t*5.2,22,s*3.6,.66,chalk);
    if(bank===3)for(let i=0;i<3;i++)
     strut(t*5.75,4+i*6,s*3.77,-t*5.75,10+i*6,s*3.77,.34,steel);
   }
   if(bank!==3)for(let j=0;j<8;j++)b(0,5+j*1.84,s*3.35,8.4,.53,.2,ink);
  }
  if(bank===2){
   for(const s of [-1,1]){
    const x=s*3.65;
    put(new T.CylinderGeometry(2.13,3.14,3.47,8).translate(x,29.5,0),chalk);
    for(const dx of [-.5,.5])strut(x+dx,29.8,2,x+dx,32,6,.46,ink);
   }
  }else if(bank===3){
   b(0,31,0,5,7,4,ink);
   put(new T.BoxGeometry(12.6,6.2,1.1).rotateX(-.39).translate(0,34.2,1),steel);
   for(let j=0;j<9;j++)strut(j*1.42-5.7,31.62,2.73,j*1.42-5.7,37,.52,.17,chalk);
   b(-5,33,-2,.24,10,.24,trim);
  }else{
   // Repeating carousel silhouette from the city-side cutaway.
   for(const row of [-1,1])for(const x of [-5,-1.7,1.7,5]){
    const rack=new T.BoxGeometry(2.9,4.8,1.9).rotateX(.42).translate(x,32,row*2.45);
    put(rack,steel);b(x,30,row*2.45,3.15,.55,2.2,trim);
   }
   b(-3.7,32,0,5.9,8.4,7,chalk);
   b(-3.7,36.4,0,6.2,.49,7.2,trim);
   b(3.2,29,0,5.7,2.41,7,ink);
   for(let j=0;j<3;j++)b(1.4+j*1.7,30.2,0,.73,1,6.41,steel);
   b(-4.3,38,0,.23,3.2,.23,ink);
   for(let j=0;j<4;j++)b(-3.7,31+j,3.54,4.35,.42,.13,ink);
  }
 }else if(!crane){
  b(0,14,0,15,28,8,ink);
  for(const s of [-1,1]){
   b(-3,3,s*4.11,3.24,4.62,.14,steel);
   b(-3,3,s*4.22,2.94,4.34,.12,ink);
   b(-3,4.36,s*4.29,1.23,.24,.08,0xe9ad4e);
   b(4,9.6,s*4.12,2.78,1.72,.18,steel);
   for(const x of [-6.3,6.3])for(let j=0;j<6;j++)b(x,1+j*4,s*4.09,.29,.34,.11,ink);
  }
  for(let i=0;i<7;i++)b(0,2+i*4,0,15.12,3.83,8.12,chalk);
  for(const s of [-1,1]){
   b(0,25,s*4.13,13.95,5.5,.25,steel);
   for(const t of [-1,1]){
    b(t*7.21,14,s*4,.62,28,.55,steel);
    for(let j=0;j<7;j++)b(t*7.21,3.74+j*4,s*4.26,.93,.52,.21,ink);
    b(t*7.24,25,s*4,.89,6.3,.82,trim);
   }
   b(0,28,s*4,15.5,.64,.58,trim);
   for(let j=0;j<9;j++)b(4,16+j*.36,s*4.1,3.64,.2,.19,ink);
   b(-4,19,s*4.1,2.7,.22,.16,red);
  }
  if(bank){
   for(let i=0;i<4;i++){
    const x=(i-1.5)*3.56;
    b(x,33,0,3.18,10,6.75,chalk);b(x,38,0,3.31,.54,6.95,ink);
    b(x,34,3.42,2.44,7,.17,steel);
    for(const y of [32.1,34.05,36]){
     put(new T.CylinderGeometry(.73,.73,.18,12).rotateX(Math.PI/2).translate(x,y,3.58),trim);
     put(new T.CylinderGeometry(.51,.51,.1,12).rotateX(Math.PI/2).translate(x,y,3.71),ink);
    }b(x,36.92,3.55,1.83,.32,.18,trim);
    for(let j=0;j<5;j++)b(x,31+j*.72,3.57,1.9,.21,.14,ink);
   }
  }else{
  for(const z of [-2.25,2.25]){
   const y=z<0?29.6:28.5;
   b(0,(28+y)/2,z,14.3,y-28,3.2,steel);
   for(const x of [-4.7,0,4.7]){
    put(new T.CylinderGeometry(1.02,1.5,1.65,8).translate(x,y+.82,z),chalk);
    strut(x,y+1.05,z+.9,x,y+1.7,z+2.65,.38,ink);
   }
  }
 }
 }else{
  b(0,11,0,8.2,22,7.4,trim);
  for(const s of [-1,1])for(let j=0;j<4;j++){
   const y=j*5.5;
   for(const t of [-1,1])strut(4*t,y,3.83*s,-4*t,y+5.5,3.83*s,.38,chalk);
   b(0,y,s*3.8,8.4,.42,.37,steel);
  }
  b(0,22,0,9,1,8.5,chalk);
  for(const s of [-1,1])for(const t of [-1,1]){
   b(s*1.85,35,t*1.85,.44,25,.44,red);
   for(let j=0;j<6;j++){
    const y=22.5+j*4;
    strut(s*1.85,y,t*1.85,-s*1.85,y+4,t*1.85,.21,red);
    strut(s*1.85,y,t*1.85,s*1.85,y+4,-t*1.85,.21,red);
   }
  }
  b(0,38,0,7,3.6,5.7,red);b(-1,38.7,2.91,3.77,1.48,.15,ink);
  b(0,36,0,8,.41,6.4,steel);b(-10,39,0,4,3.7,3.4,red);
  // Cab glazing wraps both returns. The machinery enclosure carries louvres
  // and individual counterweight courses that catch low-angle light.
  for(const side of [-1,1]){
   b(-.7,38.55,side*2.91,4.75,1.85,.13,0x536674);
   for(const x of [-3.1,-1.55,.05,1.68])b(x,38.55,side*3,.10,1.95,.11,steel);
   b(-.7,39.62,side*3.02,5.35,.17,.42,trim);
   for(let j=0;j<6;j++)b(2.58,37.46+j*.22,side*2.94,1.18,.09,.20,steel);
   for(let j=0;j<4;j++)b(-10,37.65+j*.9,side*1.73,3.93,.75,.17,0x726e65);
   b(side*3.55,38.55,0,.14,1.83,3.65,0x556976);
   b(side*3.66,38.55,0,.10,1.92,.12,steel);
  }
  for(const s of [-1,1]){
   for(let j=0;j<12;j++){
    const x=j*3-12,c=j>=7&&j<=9?chalk:red;
    for(const y of [40,42.4])b(x+1.5,y,s*1.25,3,.25,.25,c);
    strut(x,40,s*1.25,x+3,42.4,s*1.25,.17,c);
    strut(x,42.4,s*1.25,x+3,40,s*1.25,.17,c);
   }
   for(const x of [-11,22])strut(0,47,s*1.25,x,42.4,s*1.25,.12,ink);
   b(22,37,s*.48,.12,6,.12,ink);
  }
  b(22,34,0,1.24,1.38,1.3,0xf5b130);
 }
 const g=mergeGeometries(parts);parts.forEach(p=>p.dispose());return g;
}
let gantryGeometry;
export function constructionGantry(){return gantryGeometry??=model(true);}
export async function perimeter(scene,equipment){
 const root=new T.Group();root.position.set(-100,650,-80);root.rotation.y=31.3*Math.PI/180;scene.add(root);
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.61});
 mat.userData.varyFinishByInstance=true;
 const total=32+lots.length+rimPods.length-craneLots.size,rows=Math.ceil(total/8);
 const towers=new T.InstancedMesh(model(false),mat,total),cranes=new T.InstancedMesh(constructionGantry(),mat,craneLots.size);
 const banks=new T.InstancedMesh(model(false,true),mat,total);
 const types=[towers,banks,...[2,3,4].map(v=>new T.InstancedMesh(model(false,v),mat,total))];
 await Promise.all(types.map((mesh,i)=>applyDisplayMesh(mesh,['Battery','Locker','Twin','Radar','Rack'][i])));
 const atlas=document.createElement('canvas');atlas.width=1024;atlas.height=64*rows;
 const ctx=atlas.getContext('2d');ctx.scale(.5,.5);
 const tex=new T.CanvasTexture(atlas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;
 const front=new T.PlaneGeometry(12.8,5.25).translate(0,25,4.29);
 const label=mergeGeometries([front,front.clone().rotateY(Math.PI)]);
 const stamps=new T.MeshStandardMaterial({map:tex,transparent:true,depthWrite:false,roughness:.96,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
 stamps.onBeforeCompile=s=>{
  s.vertexShader='attribute vec2 cell;\n'+s.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\nvMapUv=(vMapUv+cell)/vec2(8.,'+rows+'.);');
 };
 const cells=[],signs=new T.InstancedMesh(label,stamps,total);
 const candidates=[];
 function stampSerial(row,j,sideTile=false){
  ctx.save();ctx.translate(j*256+128,row*128);ctx.scale(.80,1);
  ctx.textAlign='center';ctx.shadowColor='#303332';ctx.shadowOffsetY=1;
  ctx.fillStyle='#e3e3d9';ctx.font='300 86px "Segoe UI Light", "Arial Narrow", sans-serif';
  ctx.fillText((row+1)+'-0'+(j+1),0,85);
  ctx.font=(sideTile?'15px':'21px')+' "Arial Narrow", sans-serif';ctx.fillText('TOKYO-III',0,sideTile?105:113);ctx.restore();
 }
 for(let row=0;row<4;row++){
  const rot=row*Math.PI/2,z=row%2?-171:-169;
  function item(x,id,crane,phase){
   const o=new T.Object3D();o.position.set(x,0,z).applyAxisAngle(new T.Vector3(0,1,0),rot);
   o.rotation.y=rot+(crane&&x>0?Math.PI:0);
   candidates.push({o,id,crane,phase});
  }
  for(let j=0;j<8;j++){
   const id=row*8+j,x=[-96,-77,-42,-23,23,42,77,96][j];
   item(x,id,false,1+Math.floor((3.5-Math.abs(j-3.5))/2));
   cells.push(j,rows-1-row);
   stampSerial(row,j);
  }
 }
 let nt=32,nc=0;
 [...lots,...rimPods].forEach((lot,i)=>{
  const [x,z,r,depth=5,layer=1]=lot;
  const crane=craneLots.has(lot),o=new T.Object3D(),id=crane?nc++:nt++;
  o.position.set(x,0,z);o.rotation.y=r*Math.PI/2;
  o.scale.set(crane?.64:.69,crane?1.25: .34+.39*layer+.29*((i*17%11)/10),depth*.19);
  const rank=(x===-788||x===-817)&&z>=-42&&z<=56;
  candidates.push({o,id,crane,phase:crane?0:layer+1,rimPod:i>=lots.length,rank});
  if(!crane){
   const j=id%8,row=Math.floor(id/8);
   cells.push(j,rows-1-row);
   stampSerial(row,j,rank);
  }
 });
 label.setAttribute('cell',new T.InstancedBufferAttribute(new Float32Array(cells),2));
 for(const m of [...types,cranes,signs]){root.add(m);m.frustumCulled=false}
 function bankOf(id,phase){
  const family=phase===2?[1,3,4,1,0,3,1,4]:[0,2,0,4,2,0,3,2];
  return id<32?0:family[(id+Math.floor(id/5))%8];
 }
 root.updateMatrixWorld(true);
 for(const item of candidates){
  item.bank=item.rimPod?1:bankOf(item.id,item.phase);
  item.group=item.crane?'gantry':item.rank?'gatling':item.bank===1?'pod':'tower';
 }
 // Deployment moves vertically. The transformed horizontal bounds therefore
 // cover the entire lift, including the projecting shell, sign and footing.
 const hidden=new T.Matrix4().makeScale(0,0,0);
 const items=candidates.filter(({o,id,crane,bank})=>{
  const geometry=(crane?cranes:types[bank]).geometry;
  if(!geometry.boundingBox)geometry.computeBoundingBox();
  const bounds=geometry.boundingBox.clone();
  const halfWidth=crane?5.1:8.45;
  bounds.expandByPoint(new T.Vector3(-halfWidth,0,-4.79));
  bounds.expandByPoint(new T.Vector3(halfWidth,0,4.79));
  if(!crane&&id<32){bounds.expandByPoint(new T.Vector3(-8.45,0,-6.2));bounds.expandByPoint(new T.Vector3(8.45,0,6.2));}
  o.updateMatrix();
  if(!overlapsJunction(bounds.applyMatrix4(o.matrix)))return true;
  (crane?cranes:signs).setMatrixAt(id,hidden);
  return false;
 });
 const pads=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial(),items.length*4);
 items.forEach(({o,crane},i)=>{
  const width=crane?10.2:16.9;
  for(let j=0;j<4;j++){
   const b=o.clone();
   b.position.y=j===0?.18:j===1?.39:.44;
   if(j>=2)b.translateZ((j===2?-1:1)*4.69*o.scale.z);
   b.scale.set(j===0?width:j===1?width-.72:width*.73,j===0?.39:.08,j===0?9.58:j===1?9.06:.14);
   b.scale.x*=o.scale.x;b.scale.z*=o.scale.z;b.updateMatrix();pads.setMatrixAt(i*4+j,b.matrix);
   pads.setColorAt(i*4+j,new T.Color([steel,ink,0xffae30,0xffae30][j]));
  }
 });
 const padTransforms=pads.instanceMatrix.array.slice();
 const hiddenPad=new T.Matrix4().makeScale(0,0,0);
 root.add(pads);
 root.visible=false;
 for(const id of ['gantry','tower','pod'])equipment.pins(id,items.filter(t=>t.group===id).map(t=>{
  const v=root.localToWorld(t.o.position.clone());return [v.x,v.z];
 }));
 const tieredItems=items.filter(i=>!i.crane&&i.id<32);
 const tiered=await scenicBattery(root,tieredItems);
 const displayItems=items.filter(i=>i.rank);
 equipment.pins('gatling',displayItems.map(({o,id})=>{
  const pos=root.localToWorld(o.position.clone());
  const scale=o.position.x===-817?2.04:1.58;
  const serial=(Math.floor(id/8)+1)+'-0'+(id%8+1);
  return [pos.x,pos.z,pos.y+5*scale,root.rotation.y+o.rotation.y,serial];
 }));
 // The fifth ceramic side tile of the Blender frame is centred at height 3.90.
 // Keep the stencil within its bevels and orient it to read normally on either side.
 const sideTiles=[-1,1].map(side=>new T.PlaneGeometry(1.79,.63)
  .rotateY(side*Math.PI/2).translate(side*2.608,3.90,.04));
 const rankLabel=mergeGeometries(sideTiles);
 sideTiles.forEach(tile=>tile.dispose());
 rankLabel.setAttribute('cell',new T.InstancedBufferAttribute(new Float32Array(displayItems.flatMap(({id})=>cells.slice(id*2,id*2+2))),2));
 const rankSigns=new T.InstancedMesh(rankLabel,stamps,displayItems.length);
 rankSigns.name='Rank facade number plates';rankSigns.frustumCulled=false;root.add(rankSigns);
 for(const {id} of displayItems)signs.setMatrixAt(id,hidden);
 const slots=recessedSlots(root,items.map(({o,rank,crane})=>{
  const scale=o.position.x===-817?2.04:1.58;
  return [o.position.x,.16,o.position.z,o.rotation.y,
   rank?6.45*scale:(crane?10.2:16.9)*o.scale.x,rank?5.4*scale:9.58*o.scale.z];
 }));
 const rank=displayRank(root,displayItems.length);
 await rank.ready;
 await weatherEquipment(root,stamps);
 // The well is ray-traced over uncut terrain. Show the real locker through
 // that same opening while below grade, with depth sorted inside the lip.
 function shadeWell(shader,vary){
  shader.fragmentShader=vary+shader.fragmentShader.replace('#include <logdepthbuf_fragment>',`#include <logdepthbuf_fragment>
   if(lockerP.y<0.){
    vec3 toEye=lockerEye-lockerP;
    if(toEye.y<=.001||lockerWindow.z<=0.)discard;
    vec2 mouth=lockerP.xz-toEye.xz*lockerP.y/toEye.y;
    vec2 limit=lockerWindow.xy*vec2(1.,lockerWindow.z);
    if(any(greaterThan(abs(mouth),limit-.015)))discard;
    float depth=-lockerP.y,minWidth=min(lockerWindow.x,lockerWindow.y)*2.;
    if(depth>minWidth*.68)discard;
    #ifdef USE_LOGDEPTHBUF
     float eyeDepth=(vFragDepth-1.)*(lockerEye.y+.035*min(depth/minWidth,1.))/toEye.y;
     gl_FragDepth=log2(1.+eyeDepth)*logDepthBufFC*.5;
    #endif
   }`).replace('#include <color_fragment>',`#include <color_fragment>
    diffuseColor.rgb*=mix(1.,.56,smoothstep(0.,min(lockerWindow.x,lockerWindow.y),-lockerP.y));`);
 }
 // Every child of a moving display shares its shaft coordinates, including
 // the parts whose own instance transforms pivot or translate within the bay.
 function showInside(mesh,units,repeats,isRank){
  const geom=mesh.geometry.clone(),material=mesh.material.clone();
  if(mesh.geometry.hasAttribute('pocketPlane'))geom.setAttribute('pocketPlane',mesh.geometry.getAttribute('pocketPlane'));
  mesh.geometry=geom;
  const layout=new T.InstancedBufferAttribute(new Float32Array(units.length*4),4,false,repeats);
  const span=new T.InstancedBufferAttribute(new Float32Array(units.length*3),3,false,repeats);
  units.forEach(({o},i)=>{
   const k=o.position.x===-817?2.04:1.58;
   layout.setXYZW(i,o.position.x,o.position.z,Math.cos(o.rotation.y),Math.sin(o.rotation.y));
   span.setXYZ(i,isRank?3.225*k:8.45*o.scale.x,isRank?2.7*k:4.79*o.scale.z,0);
  });
  geom.setAttribute('wellOrigin',layout);geom.setAttribute('wellSpan',span);
  const prior=mesh.material.onBeforeCompile,key=mesh.material.customProgramCacheKey();
  material.customProgramCacheKey=()=>key+'-display-in-well';
  material.onBeforeCompile=(shader,renderer)=>{
   prior.call(material,shader,renderer);
   const vary='varying vec3 lockerP,lockerEye,lockerWindow;\n';
   shader.vertexShader=vary+'attribute vec4 wellOrigin;attribute vec3 wellSpan;\n'+shader.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
    vec3 center=(modelMatrix*vec4(wellOrigin.x,.15,wellOrigin.y,1.)).xyz;
    vec3 X=mat3(modelMatrix)*vec3(wellOrigin.z,0.,-wellOrigin.w);
    vec3 Z=mat3(modelMatrix)*vec3(wellOrigin.w,0.,wellOrigin.z);
    vec3 delta=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz-center;
    vec3 eye=cameraPosition-center;
    lockerP=vec3(dot(delta,X),delta.y,dot(delta,Z));
    lockerEye=vec3(dot(eye,X),eye.y,dot(eye,Z));lockerWindow=wellSpan;
   `);
   shadeWell(shader,vary);
  };
  mesh.material=material;
  return ()=>{units.forEach((u,i)=>span.setZ(i,u.mouth||0));span.needsUpdate=true;};
 }
 const updateMouths=[
  ...tiered.batches.map(([mesh,n])=>showInside(mesh,tieredItems,n,false)),
  ...rank.meshes.map(mesh=>showInside(mesh,displayItems,1,true))
 ];
 const opening=new T.InstancedBufferAttribute(new Float32Array(total),1);
 banks.geometry=banks.geometry.clone();banks.geometry.setAttribute('lockerOpening',opening);
 banks.material=banks.material.clone();
 const painted=banks.material;weatherPaint(painted);
 const finish=painted.onBeforeCompile,cache=painted.customProgramCacheKey();
 painted.customProgramCacheKey=()=>cache+'-well-interior';
 painted.onBeforeCompile=(shader,renderer)=>{
  finish.call(painted,shader,renderer);
  const vary='varying vec3 lockerP,lockerEye,lockerWindow;\n';
  shader.vertexShader=vary+'attribute float lockerOpening;\n'+shader.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
   mat4 basis=modelMatrix*instanceMatrix;
   vec3 X=normalize(basis[0].xyz),Z=normalize(basis[2].xyz);
   vec3 offset=(basis*vec4(transformed,1.)).xyz-basis[3].xyz;
   vec3 eye=cameraPosition-basis[3].xyz;
   float lip=modelMatrix[3].y+.15;
   lockerP=vec3(dot(offset,X),offset.y+basis[3].y-lip,dot(offset,Z));
   lockerEye=vec3(dot(eye,X),cameraPosition.y-lip,dot(eye,Z));
   lockerWindow=vec3(8.45*length(basis[0].xyz),4.79*length(basis[2].xyz),lockerOpening);
  `);
  shadeWell(shader,vary);
 };
 const scenicPose=new T.Object3D();
 let prev=-1,lastRevision=-1;
 function update(q,force=false){
  q=equipment.progress(q);
  if(q===prev&&!force&&lastRevision===equipment.revision)return;
  lastRevision=equipment.revision;prev=q;root.visible=q>0;
  types.forEach(m=>m.count=0);
  const poses=[],bearing=displayBearing(equipment.approach);
  for(const [index,{o,id,crane,phase,group,bank}] of items.entries()){
   const selected=items[index].rank,back=o.position.x===-817;
   const delay=(id%8)*.045;
   const f=(!crane&&id<32?stagedRise(q,.03+delay,.62+delay):selected?stagedRise(q,back?.31:.03,back?.99:.78):perimeterPose(q,phase))*equipment.group[group].value;
   if(!crane&&id<32){
     // The cover runs on its own clock once the chassis clears the street.
     items[index].coverTravel=T.MathUtils.clamp((q-delay-.32)/.32,0,1)*equipment.group[group].value;
   }
   items[index].mouth=T.MathUtils.smootherstep(f,.32,.52);
   const lift=liftThroughSlot(f);slots.set(index,f);
   // Keep the pavement continuous until this particular mechanism emerges.
   for(let j=0;j<4;j++){
    const k=index*4+j;
    if(lift>0){pads.instanceMatrix.array.set(padTransforms.subarray(k*16,k*16+16),k*16);pads.instanceMatrix.array[k*16+13]-=(1-lift)*20*o.scale.y;}
    else pads.setMatrixAt(k,hiddenPad);
   }
   if(selected){
    const slot=displayItems.indexOf(items[index]);
    const scale=back?2.04:1.58;
    scenicPose.position.copy(o.position);scenicPose.position.y=.48-(1-lift)*11.4*scale;
    scenicPose.rotation.copy(o.rotation);scenicPose.scale.setScalar(scale);scenicPose.updateMatrix();
    rankSigns.setMatrixAt(slot,lift>0?scenicPose.matrix:hidden);
    poses.push({slot,raised:lift===1,transform:scenicPose.matrix.clone(),yaw:bearing===null?0:(bearing-root.rotation.y-o.rotation.y)*T.MathUtils.smootherstep(f,.55,1),tilt:.24*T.MathUtils.smootherstep(f,.55,1)});
    continue;
   }
   const locker=bank===1&&!crane;
   const travel=locker?banks.geometry.boundingBox.max.y*o.scale.y+Math.min(16.9*o.scale.x,9.58*o.scale.z)*.43:(crane?49:bank?40:id<32?41:34)*o.scale.y;
   o.position.y=-travel*(1-lift);o.updateMatrix();
   if(locker)opening.setX(banks.count,T.MathUtils.smootherstep(f,.32,.52));
   const m=crane?cranes:types[bank];if(crane||id>=32)m.setMatrixAt(crane?id:m.count++,o.matrix);
   if(!crane)signs.setMatrixAt(id,o.matrix);
  }
  for(const updateMouth of updateMouths)updateMouth();
  opening.needsUpdate=true;rankSigns.instanceMatrix.needsUpdate=true;rank.paint(poses);tiered.pose(bearing);pads.instanceMatrix.needsUpdate=true;
  for(const m of [...types,cranes,signs])m.instanceMatrix.needsUpdate=true;
 }
 // Fixed cinematic views, all relative to the two selected verge rows.
 update.deploymentShot=(seconds,eye,look)=>{
   const index=seconds<6?1:seconds<11?4:6;
   const unit=tieredItems.find(item=>item.id===index)??tieredItems[0];
   const {x,y,z}=unit.o.position;
   const roof=Math.max(1.5,y+31);
   if(seconds<6){
     eye.set(x-26,24,z+57);look.set(x+18,roof,z);
   }else if(seconds<11){
     eye.set(x+13,roof+6,z+16);look.set(x,roof,z);
   }else{
     eye.set(x-19,roof+12,z-19);look.set(x,roof,z);
   }
   root.localToWorld(eye);root.localToWorld(look);
 };
 update.spin=rank.spin;
 return update;
}
