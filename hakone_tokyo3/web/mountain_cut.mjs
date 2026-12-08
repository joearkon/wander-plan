import {miniatureTrees} from './woodland_forms.mjs';
import * as T from 'three';

const openings=[];
export function inMountainOpening(x,z,margin=0){
 return openings.some(p=>{
  const dx=x-p.x,dz=z-p.z;
  return Math.abs(dx*p.c-dz*p.s)<p.w/2+margin && Math.abs(dx*p.s+dz*p.c)<p.d/2+margin;
 });
}
export function recordOpening(x,z,c,s,w,d){openings.push({x,z,c,s,w,d})}
// Array cells share a reveal amount. Each detached model has its own hatch.
export function animateTerrain(terrain,patterns,units){
 const array={value:0},amount={value:new Float32Array(Math.max(1,units.length))};
 const regions=[...patterns,...units].map((p,i)=>{
  const index=i-patterns.length,n=v=>v.toFixed(6);
  const local=`vec2 off=hillWorld-vec2(${n(p.x)},${n(p.z)});vec2 uv=vec2(dot(off,vec2(${n(p.c)},${n(-p.s)})),dot(off,vec2(${n(p.s)},${n(p.c)})));`;
  if(index>=0)return `{${local}if(abs(uv.x)<6.9&&abs(uv.y)<11.*singleOpen[${index}])discard;}`;
  const half=n(p.depth/2);
  return `{${local}if(abs(uv.x)<82.5&&abs(uv.y)<${half}){vec2 tile=mod(uv+vec2(82.5,${half}),vec2(15.,13.))-vec2(7.5,6.5);if(abs(tile.x)<6.1&&abs(tile.y)<5.7*arrayOpen)discard;}}`;
 }).join('\n');
 for(const mat of new Set(terrain.map(o=>o.material))){
  const prev=mat.onBeforeCompile,key=mat.customProgramCacheKey();mat.customProgramCacheKey=()=>key+'detachedCut5';
  mat.onBeforeCompile=(sh,r)=>{
   prev.call(mat,sh,r);sh.uniforms.arrayOpen=array;sh.uniforms.singleOpen=amount;
   sh.vertexShader='varying vec2 hillWorld;\n'+sh.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nhillWorld=(modelMatrix*vec4(transformed,1.)).xz;');
   sh.fragmentShader=`varying vec2 hillWorld;uniform float arrayOpen;uniform float singleOpen[${amount.value.length}];\n`+sh.fragmentShader.replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>\n${regions}`);
  };
 }
 return {array,amount};
}
export function forestEdge(scene,banks){
 let seed=31833;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const stands=[[],[],[]],o=new T.Object3D();
 for(const {point,w,d} of banks){
  for(let i=0;i<95;i++){
   const u=(rand()-.5)*(w+48),v=(rand()-.5)*(d+48);
   const p=point(u,v);
   if(!Number.isFinite(p.y)||inMountainOpening(p.x,p.z,6))continue;
   const h=2+rand()**1.3*9;
   const kind=Math.floor(rand()*3);
   o.position.set(p.x,p.y,p.z);o.rotation.y=rand()*Math.PI*2;o.scale.setScalar(h);o.updateMatrix();
   stands[kind].push(o.matrix.clone());
  }
 }
 stands.forEach((poses,kind)=>{
  const mesh=miniatureTrees(kind,poses.length);
  poses.forEach((pose,i)=>mesh.setMatrixAt(i,pose));
  mesh.name='Mountain forest edge';mesh.receiveShadow=true;scene.add(mesh);
 });
}
