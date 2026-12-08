import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';

let template;
const stageModels=[];
export async function loadUnit01(){
 const asset=await new GLTFLoader().loadAsync('/models/unit01-user.glb');
 asset.scene.traverse(part=>{
  if(!part.isMesh)return;
  part.castShadow=part.receiveShadow=true;
  if(!part.material.map)return;
  part.material.map.anisotropy=4;
  part.material.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
    float greenArmor=smoothstep(.018,.16,diffuseColor.g-max(diffuseColor.r,diffuseColor.b));
    totalEmissiveRadiance+=greenArmor*diffuseColor.rgb*vec3(.17,.38,.19);`);
  };
 });
 template=asset.scene;
}
export function unit01(parent){
 const model=template.clone(true);parent.add(model);stageModels.push(model);return model;
}
export function stageUnitPosition(school,target){
 // School and central stages both instantiate the same asset. Identify the central
 // model by its full-size carrier, independently of scene construction order.
 const model=stageModels.find(m=>(m.parent.scale.x<1)===school);
 return model?.getWorldPosition(target);
}

export function battleUnit(){
 const model=template.clone(true),smooth=T.MathUtils.smoothstep;
 model.traverse(part=>{
  if(!part.isMesh)return;
  const g=part.geometry=part.geometry.clone(),p=g.attributes.position;
  // The imported mesh has X forward, Y up, Z across the shoulders.
  // Blend joint rotations into adjacent armour to keep this pose a continuous skin.
  for(let i=0;i<p.count;i++){
   let x=p.getX(i),y=p.getY(i),z=p.getZ(i);
   const height=y,side=Math.sign(z);
   const arm=g.attributes._arm_weight.getX(i);
   const turn=(px,py,a)=>{const dx=x-px,dy=y-py,c=Math.cos(a),s=Math.sin(a);x=px+c*dx-s*dy;y=py+s*dx+c*dy;};
   const spread=(py,pz,a)=>{const dy=y-py,dz=z-pz,c=Math.cos(a),s=Math.sin(a);y=py+c*dy-s*dz;z=pz+s*dy+c*dz;};
   // Right hand guards the abdomen, left hand hangs outside the leading knee.
   const guard=side>0;
   turn(-.05,.59,arm*(1-smooth(height,.535,.62))*(guard?1.38:.38));
   spread(.76,side*.104,-side*arm*(guard?.56:.63));
   turn(-.045,.756,arm*(guard?.43:.20));
   if(guard)z-=.145*arm*(1-smooth(height,.445,.605));
   const leg=(1-arm)*(1-smooth(height,.48,.57))*smooth(Math.abs(z),.013,.045);
   const knee=(1-arm)*smooth(height,.035,.24)*(1-smooth(height,.26,.52));
   const stride=guard?.80:.89;
   const shin=guard?.24:.45;
   const grounded=1-smooth(height,.025,.485);
   spread(.054,side*.093,side*shin*leg*(1-smooth(height,.045,.09)));
   spread(.262,side*.079,side*(stride-shin)*leg*(1-smooth(height,.245,.292)));
   spread(.515,side*.052,-side*stride*leg);
   const lift=.253*(1-Math.cos(stride))+.208*(1-Math.cos(shin))-.027*Math.sin(stride)-.014*Math.sin(shin);
   y-=lift*(1-smooth(height,.08,.48));
   x+=side*.044*grounded*leg+.10*knee;
   y-=.085*smooth(height,0,.44);
   x+=.103*smooth(height,.53,.89);
   p.setXYZ(i,x,y,z);
  }
  p.needsUpdate=true;g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();
 });
 return model;
}
