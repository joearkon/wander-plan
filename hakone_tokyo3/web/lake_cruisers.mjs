import {markDisplayHead} from './display_direction.mjs';
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// Miniature fleet silhouettes for the lake display, using the dome as the scale reference.
function cruiser(){
 const parts=[],hull=0x59646b,deck=0x424d54,wall=0x90989a,edge=0xb7bcb6,shade=0x303d43;
 function add(g,color){
  const flat=g.index?g.toNonIndexed():g;
  flat.deleteAttribute('uv');flat.computeVertexNormals();
  const c=new T.Color(color),rgb=new Float32Array(flat.attributes.position.count*3);
  for(let i=0;i<rgb.length;i+=3)c.toArray(rgb,i);
  flat.setAttribute('color',new T.BufferAttribute(rgb,3));parts.push(flat);
 }
 function box(x,y,z,w,h,d,color){
  add(new T.BoxGeometry(w,h,d).translate(x,y,z),color);
 }
 function rod(a,b,r,color,top=r){
  const A=new T.Vector3(...a),B=new T.Vector3(...b),axis=B.clone().sub(A);
  const g=new T.CylinderGeometry(top,r,axis.length(),8);
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),axis.normalize()));
  const mid=A.lerp(B,.5);add(g.translate(mid.x,mid.y,mid.z),color);
 }
 function plate(coords,color){
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(coords.flat(),3));add(g,color);
 }
 // Cross sections from squared stern to flared bow, with sheer towards the stem.
 const stations=[[-57,5.9,4],[-51,7.1,4],[-32,7.9,4.1],[9,8.1,4.5],[27,7.1,5],[44,4.5,5.8],[57,.16,6.7]];
 const ring=(z,w,h)=>[[-w*.74,-2,z*.966],[-w*.91,.62,z*.98],[-w,h,z],[w,h,z],[w*.91,.62,z*.98],[w*.74,-2,z*.966]];
 const rings=stations.map(s=>ring(...s));
 for(let i=1;i<rings.length;i++){
  const a=rings[i-1],b=rings[i];
  for(let k=0;k<5;k++)plate([a[k],a[k+1],b[k+1],a[k],b[k+1],b[k]],k===2?deck:k===0||k===4?0x944039:hull);
 }
 for(const r of [rings[0],rings.at(-1)])for(let k=1;k<5;k++)plate([r[0],r[k],r[k+1]],hull);
 function cabin(z,y,w,d,h){
  box(0,y+h/2,z,w,h,d,wall);box(0,y+h,z,w+.45,.36,d+.55,edge);
 }
 cabin(-2,4.6,13.5,48,3.6);cabin(6,8.3,10.6,19,3.6);
 cabin(10,12,8.8,9,3.15);
 box(0,14.05,14.53,8.65,1.05,.14,0xcaac7e);
 for(const side of [-1,1]){
  box(side*4.44,14.05,10,.14,1.05,8.7,0xb7a080);
  for(let z=7;z<15;z+=1.8)box(side*4.54,14.05,z,.16,1.05,.13,wall);
  for(let z=-22;z<19;z+=3)box(side*6.79,6.6,z,.14,.69,1.1,shade);
 }
 for(const z of [-16,-3]){
  rod([0,8,z],[0,15,z-1.7],2.45,wall,2);
  rod([0,14.9,z-1.7],[0,16.25,z-2],2.06,shade,2);
 }
 for(const [z,base,top] of [[4,12,29],[-23,8.5,21]]){
  for(const s of [-1,1]){
   rod([s*2.6,base,z-1.2],[s*.28,top,z],.32,hull,.19);
   rod([s*1.7,base+4,z],[s*-1.2,base+8,z],.17,hull);
  }
  rod([0,base,z+2.1],[0,top+1,z],.31,hull,.16);
  for(const [h,w] of [[top-5,7],[top-2,5]])box(0,h,z,w,.32,.48,hull);
  box(0,top+.9,z,4.2,1.15,.46,shade);
 }
 const mounts=[];
 for(const z of [-42,32]){
  rod([0,4.8,z],[0,6.1,z],2.5,hull);
  const start=parts.length;
  rod([0,6.1,z],[0,8,z],2.65,wall,1.8);
  const sign=Math.sign(z);rod([0,7.25,z],[0,7.85,z+sign*6],.36,hull,.23);
  const pieces=parts.splice(start),g=mergeGeometries(pieces).translate(0,0,-z);pieces.forEach(p=>p.dispose());mounts.push({z,g});
 }
 for(const side of [-1,1]){
  for(let z=-45;z<28;z+=4)rod([side*6.9,4.65,z],[side*6.9,5.6,z],.09,edge);
  rod([side*6.9,5.59,-45],[side*6.9,5.59,27],.085,edge);
 }
 const g=mergeGeometries(parts);parts.forEach(p=>p.dispose());
 const mesh=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.81,side:T.DoubleSide}));
 for(const {z,g} of mounts){
  const head=new T.Mesh(g,mesh.material);head.position.z=z;head.castShadow=head.receiveShadow=true;
  mesh.add(markDisplayHead(head,z<0?Math.PI:0));
 }
 mesh.castShadow=mesh.receiveShadow=true;return mesh;
}

export function berthLakeCruisers(scene,waterLevel){
 const lead=cruiser(),second=lead.clone();
 for(const [ship,x,z,yaw,id] of [[lead,-2135,1534,1.18,1],[second,-2104,1630,1.23,2]]){
  const waterline=new T.Mesh(new T.CircleGeometry(1,48),new T.MeshBasicMaterial({color:0x1d393a,transparent:true,opacity:.25,depthWrite:false}));
  waterline.rotation.x=-Math.PI/2;waterline.scale.set(8.1,53,1);waterline.position.y=.07;ship.add(waterline);
  ship.name='08 · Lake cruiser '+id;ship.rotation.y=yaw;ship.position.set(x,waterLevel,z);scene.add(ship);
 }
}
