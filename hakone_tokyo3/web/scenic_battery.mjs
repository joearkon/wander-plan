import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// Each numbered chassis carries two independent covers on each of three terraces.
export async function scenicBattery(root,items){
 const enamel=0xb3bdc1, panel=0x89969c, steel=0x55636d, seam=0x313b45, rim=0x753c41;
 const casing=[];
 function part(parts,geo,x,y,z,color){
  geo.translate(x,y,z);
  const rgb=new Float32Array(geo.attributes.position.count*3),c=new T.Color(color);
  for(let i=0;i<rgb.length;i+=3)c.toArray(rgb,i);
  geo.setAttribute('color',new T.BufferAttribute(rgb,3));parts.push(geo);
 }
 function box(parts,x,y,z,w,h,d,color){part(parts,new T.BoxGeometry(w,h,d),x,y,z,color);}
 const stations=[];
 box(casing,0,13,0,13.9,26,7.9,steel);
 box(casing,0,24.8,0,15.2,5.7,8.48,panel);
 for(const side of [-1,1]){
  for(const x of [-7.35,7.35])box(casing,x,18,side*4.15,.26,19,.22,enamel);
  for(let i=0;i<6;i++)box(casing,0,4+i*3,side*4.03,13.6,.07,.1,seam);
 }
 for(let row=0;row<3;row++)for(const side of [-1,1]){
  const x=side*3.65,z=2.8-row*2.8,deck=28.1+row*2.1;
  stations.push([x,deck,z]);
  if(row)box(casing,x,27.65+row*1.05,z,7.16,row*2.1,2.71,panel);
 }
 function batch(parts,n){
  const g=mergeGeometries(parts);parts.forEach(p=>p.dispose());
  const mesh=new T.InstancedMesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.65,metalness:.18}),n);
  mesh.material.userData.varyFinishByInstance=true;
  mesh.castShadow=mesh.receiveShadow=true;mesh.frustumCulled=false;root.add(mesh);return mesh;
 }
 // Reuse the original rounded shells and moving scenic tips above the Blender trays.
 const shells=[],tips=[];
 const profile=[[0,.02],[1.18,.02],[1.20,.20],[1.15,.55],[1.04,.90],[.86,1.21],[.62,1.44],[.32,1.58],[.04,1.62],[0,1.62]];
 part(shells,new T.LatheGeometry(profile.map(([x,y])=>new T.Vector2(x,y)),32),0,0,0,enamel);
 part(shells,new T.CylinderGeometry(1.24,1.30,.16,32),0,.05,0,seam);
 for(const side of [-1,1])part(shells,new T.CylinderGeometry(.36,.36,.13,20).rotateZ(Math.PI/2),side*1.05,.68,.19,steel);
 box(tips,0,0,.75,.53,.42,1.25,steel);
 part(tips,new T.CylinderGeometry(.155,.20,1.64,18).rotateX(Math.PI/2),0,0,1.96,seam);
 part(tips,new T.CylinderGeometry(.21,.22,.28,18).rotateX(Math.PI/2),0,0,2.66,steel);
 const heads=batch(shells,items.length*18),arms=batch(tips,items.length*18);
 const bodies=batch(casing,items.length);
 const {scene:model,animations}=await new GLTFLoader().loadAsync('/models/tiered-open-bay.glb?v=pocket1');
 // Sample the Blender cover and tray keyframes, keeping a separate draw batch per material.
 const mixer=new T.AnimationMixer(model),actions=animations.map(clip=>{
  const action=mixer.clipAction(clip);action.play();action.paused=true;return action;
 });
 const duration=Math.max(...animations.map(clip=>clip.duration)),draw=[];
 const cover=model.children.find(o=>o.name.startsWith('Cover'));
 const tray=model.children.find(o=>o.name.startsWith("Display"));
 // Two flush armour joints divide each carriage into three equal seats.
 const joints=[];
 for(const z of [-.86,.86])box(joints,0,.182,z,2.44,.012,.055,seam);
 const jointMesh=new T.Mesh(mergeGeometries(joints),new T.MeshStandardMaterial({vertexColors:true,roughness:.8}));
 joints.forEach(g=>g.dispose());tray.add(jointMesh);
 model.traverse(o=>{
  if(!o.isMesh)return;
  const mesh=new T.InstancedMesh(o.geometry,o.material,items.length*6);
  mesh.material.userData.varyFinishByInstance=true;
  mesh.castShadow=mesh.receiveShadow=true;mesh.frustumCulled=false;root.add(mesh);draw.push({mesh,source:o});
 });

 // Trim the upright leaf at its pocket mouth as it slides into the casing.
 for(const entry of draw.filter(({source})=>cover.getObjectById(source.id))){
  const g=entry.mesh.geometry.clone(),m=entry.mesh.material.clone();
  entry.mesh.geometry=g;entry.mesh.material=m;
  const cut=new T.InstancedBufferAttribute(new Float32Array(items.length*6*4),4);
  g.setAttribute('pocketPlane',cut);entry.cut=cut;
  m.onBeforeCompile=shader=>{
   shader.vertexShader='attribute vec4 pocketPlane; varying float pocketHeight;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\npocketHeight=dot(vec4(position,1.),pocketPlane);');
   shader.fragmentShader='varying float pocketHeight;\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\nif(pocketHeight<0.)discard;');
  };
 }
 const trayHeights=[];
 const frames=Array.from({length:88},(_,frame)=>{
  for(const a of actions)a.time=Math.min(frame/87*duration,a.getClip().duration);
  mixer.update(0);model.updateMatrixWorld(true);
  trayHeights.push(tray.position.y);
  return draw.map(entry=>{
    if(!entry.previous?.equals(entry.source.matrixWorld))entry.previous=entry.source.matrixWorld.clone();
    return entry.previous;
  });
 });
 const mount=new T.Matrix4().makeRotationY(-Math.PI/2).scale(new T.Vector3(.86,.89,1.23));
 const base=new T.Matrix4(),matrix=new T.Matrix4(),socket=new T.Matrix4(),pitch=new T.Matrix4(),turretScale=new T.Vector3(.34,.43,.34);
 const interpolated=new T.Matrix4();
 function pose(bearing){
  items.forEach(({o,coverTravel=0},i)=>{
   bodies.setMatrixAt(i,o.matrix);
   stations.forEach(([x,y,z],j)=>{
    const fraction=T.MathUtils.clamp((coverTravel-j*.045)/.775,0,1);
    const sample=fraction*(frames.length-1),index=Math.floor(sample),next=Math.min(index+1,frames.length-1);
    const blend=sample-index,frame=frames[index];
    base.copy(mount).setPosition(x,y-.42,z).premultiply(o.matrix);
    const turn=T.MathUtils.smoothstep(fraction,.71,1);
    const rest=-Math.PI/2, worldYaw=root.rotation.y+o.rotation.y;
    const delta=bearing===null?1:Math.atan2(Math.sin(bearing-worldYaw-rest),Math.cos(bearing-worldYaw-rest));
    const seatY=y-.42+(T.MathUtils.lerp(trayHeights[index],trayHeights[next],blend)+.18)*.89;
    for(let seat=0;seat<3;seat++){
     const slot=(i*6+j)*3+seat;
     matrix.makeRotationY(rest+turn*delta).scale(turretScale)
       .setPosition(x+(seat-1)*2.12,seatY,z).premultiply(o.matrix);
     heads.setMatrixAt(slot,matrix);
     arms.setMatrixAt(slot,matrix.multiply(socket.makeTranslation(0,.74,.39)).multiply(pitch.makeRotationX(-turn*.18)));
    }
    draw.forEach(({mesh},k)=>{
      const a=frame[k],b=frames[next][k];
      if(blend>0&&a!==b){
        for(let e=0;e<16;e++)interpolated.elements[e]=T.MathUtils.lerp(a.elements[e],b.elements[e],blend);
      }
      const local=blend>0&&a!==b?interpolated:a;
      if(draw[k].cut){
       const e=local.elements;
       draw[k].cut.setXYZW(i*6+j,e[1],e[5],e[9],e[13]-4.15);
      }
      mesh.setMatrixAt(i*6+j,matrix.multiplyMatrices(base,local));
    });
   });
  });
  for(const mesh of [bodies,heads,arms])mesh.instanceMatrix.needsUpdate=true;
  for(const {mesh,cut} of draw){mesh.instanceMatrix.needsUpdate=true;if(cut)cut.needsUpdate=true;}
 }
 return {pose,batches:[[bodies,1],[heads,18],[arms,18],...draw.map(({mesh})=>[mesh,6])]};
}
