import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// North face of the rounded ridge between the basin and Lake Ashi.
import {ridgeCenter,ridgePlantClearance} from './ridge_layout.mjs';
import {miniatureTrees} from './woodland_forms.mjs';
export {ridgeCenter};

export function ridgeDiorama(scene,height){
 const pieces=[],root=new T.Group();
 root.name='Ridge 28–27 · fixed scenery';
 function paint(g,color){
  g=g.index?g.toNonIndexed():g;
  const c=new T.Color(color),a=new Float32Array(g.attributes.position.count*3);
  for(let i=0;i<a.length;i+=3)c.toArray(a,i);
  g.setAttribute('color',new T.BufferAttribute(a,3));pieces.push(g);
 }
 function box(x,y,z,w,h,d,color){
  paint(new T.BoxGeometry(w,h,d).translate(x,y,z),color);
 }
 function hood(x,y,z,w,h,d,color){
  const s=new T.Shape();
  s.moveTo(-w/2,0);s.lineTo(-w/2,h*.55);s.lineTo(-w*.32,h);
  s.lineTo(w*.32,h);s.lineTo(w/2,h*.55);s.lineTo(w/2,0);s.closePath();
  paint(new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:true,bevelSegments:1,bevelSize:h*.022,bevelThickness:h*.022}).translate(x,y,z),color);
 }
 function tube(x,y,z,r,len,color){
  const axis=new T.Vector3(0,.28,-1).normalize();
  const g=new T.CylinderGeometry(r,r*1.13,len,20);
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),axis));
  const midpoint=axis.multiplyScalar(len/2).add(new T.Vector3(x,y,z));
  paint(g.translate(midpoint.x,midpoint.y,midpoint.z),color);
 }
 function serial(x,y,z,id){
  const cv=document.createElement('canvas');cv.width=256;cv.height=160;
  const ctx=cv.getContext('2d');ctx.fillStyle='#b5b2a6';ctx.fillRect(0,0,256,160);
  ctx.fillStyle='#8a494b';ctx.font='bold 143px sans-serif';ctx.textAlign='center';ctx.fillText(id,134,135);
  ctx.save();ctx.beginPath();ctx.rect(0,0,25,160);ctx.clip();ctx.fillStyle='#383c39';ctx.fillRect(0,0,25,160);
  ctx.fillStyle='#c8aa59';for(let i=-40;i<190;i+=38){ctx.beginPath();ctx.moveTo(0,i);ctx.lineTo(25,i+22);ctx.lineTo(25,i+39);ctx.lineTo(0,i+17);ctx.fill()}ctx.restore();
  const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;
  const panel=new T.Mesh(new T.PlaneGeometry(13,8),new T.MeshStandardMaterial({map:tex,roughness:.94}));
  panel.rotation.y=Math.PI;panel.position.set(x,y,z);root.add(panel);
 }
 function pad(x,z,w,d){
  const hs=[-1,1].flatMap(a=>[-1,1].map(b=>height(x+a*w/2,z+b*d/2)));
  if(hs.some(h=>!Number.isFinite(h)))return;
  const top=Math.max(...hs)+.4,bottom=Math.min(...hs)-2;
  box(x,(top+bottom)/2,z,w,top-bottom,d,0x737873);
  return top;
 }
 const mounts=[],arrays=[];
 const [cx,cz]=ridgeCenter;
 for(let row=0;row<5;row++)for(let col=0;col<8;col++){
  const x=cx+(col-3.5)*15+(row%2)*3,z=cz+(row-2)*14;
  const y=pad(x,z,14.7,13.9);if(y===undefined)continue;
  arrays.push([x,z,y+4]);
  hood(x,y,z-5.8,12.8,6.9,11.6,0x767e82);
  hood(x,y+.15,z-5.95,7.4,5.8,1.2,0x414950);
  for(const side of [-1,1])tube(x+side*1.9,y+4.4,z-4,.68,10,0x31383e);
 }
 for(const [dx,id] of [[90,'28'],[-90,'27']]){
  const x=cx+dx,z=cz+3;
  const y=pad(x,z,43,30);if(y===undefined)continue;
  mounts.push([x,z,y+8,0,id]);
  hood(x,y,z-14,40,16,27,0x82898a);
  hood(x,y+.6,z-14.25,33,12.8,2,0x353f44);
  hood(x,y+.6,z-16.3,23,8.7,15,0x525d63);
  tube(x,y+7,z-15,2,40,0x333c42);tube(x,y+7,z-15,3,15,0x4b565a);
  for(const side of [-1,1]){
   for(const dz of [-8,-4,0,4,8])box(x+side*20.08,y+4,z+dz,.19,7.2,.23,0x626966);
   for(let j=0;j<7;j++)box(x+side*8,y+16.41,z+1+j*.64,4.6,.18,.29,0x626b6d);
  }
  serial(x+12.4,y+4.3,z-14.35,id);
 }
 // Low, broken pockets of regrowth at the foot of the concrete terraces.
 const shrubs=[],pose=new T.Object3D();
 let seed=2741;
 const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 for(let i=0;i<100;i++){
  const ax=cx+(random()-.5)*246,az=cz+(random()-.5)*112;
  if(ridgePlantClearance(ax,az)>14)continue;
  for(let j=0;j<5;j++){
   const x=ax+(random()-.5)*11,z=az+(random()-.5)*9;
   const gap=ridgePlantClearance(x,z),y=height(x,z);
   if(gap<3||gap>14||!Number.isFinite(y))continue;
   const h=1.5+random()*2;
   pose.position.set(x,y-.15,z);pose.rotation.y=random()*Math.PI*2;
   pose.scale.set(h*1.15,h*.8,h);pose.updateMatrix();shrubs.push(pose.matrix.clone());
  }
 }
 if(shrubs.length){
  const verge=miniatureTrees(1,shrubs.length);
  shrubs.forEach((m,i)=>verge.setMatrixAt(i,m));verge.name='Ridge woodland edge';root.add(verge);
 }
 if(pieces.length){
  const merged=mergeGeometries(pieces);
  pieces.forEach(g=>g.dispose());
  const mesh=new T.Mesh(merged,new T.MeshStandardMaterial({vertexColors:true,roughness:.92}));
  mesh.receiveShadow=true;root.add(mesh);scene.add(root);
 }
 return {mounts,arrays};
}
