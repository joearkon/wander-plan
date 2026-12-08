import {weatherPaint} from './equipment_patina.mjs?v=baked1';
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// Painted miniature armor: seams, rubbed edges, fasteners and rain marks.
export function paintedArmor(){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=256;
 const c=canvas.getContext('2d');c.fillStyle='#dfdfdb';c.fillRect(0,0,256,256);
 let seed=2749;const noise=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 for(let i=0;i<11000;i++){
  c.fillStyle=noise()>.5?'rgba(55,55,48,.09)':'rgba(255,255,249,.19)';
  c.fillRect(noise()*256,noise()*256,1+noise()*3,1);
 }
 for(const x of [2,128,253]){
  c.fillStyle='#a8aaa5';c.fillRect(x,0,1,256);c.fillStyle='#f3f2ed';c.fillRect(x+1,0,1,256);
  for(let y=9;y<256;y+=29){
   c.fillStyle='#969b94';c.fillRect(x+4,y,2,2);c.fillStyle='rgba(119,98,73,.15)';c.fillRect(x+4,y+2,2,3+noise()*12);
  }
 }
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
 return weatherPaint(new T.MeshStandardMaterial({map:tex,vertexColors:true,roughness:.82}));
}
export function navalMiniature(){
 const parts=[];
 function add(g,tone){
  const c=new T.Color(tone),a=new Float32Array(g.attributes.position.count*3);
  for(let i=0;i<a.length;i+=3)c.toArray(a,i);
  g.setAttribute('color',new T.BufferAttribute(a,3));parts.push(g);
 }
 function box(x,y,z,w,h,d,c){add(new T.BoxGeometry(w,h,d).translate(x,y,z),c)}
 function ring(y,top,bottom,h,length,c){add(new T.CylinderGeometry(top,bottom,h,8).rotateY(Math.PI/8).scale(1,1,length).translate(0,y,0),c)}
 ring(.3,5.8,6,2.8,.86,0x737871);ring(2.05,5,5.35,.85,.85,0x383f42);
 // Broad sloping cheeks and a long, flat rear deck seen in the miniature.
 const shell=new T.Shape();
 shell.moveTo(-4.1,-4.3);shell.lineTo(4.1,-4.3);shell.lineTo(4.6,-3.5);
 shell.lineTo(4.6,2.5);shell.lineTo(3.6,3.9);shell.lineTo(-3.6,3.9);
 shell.lineTo(-4.6,2.5);shell.lineTo(-4.6,-3.5);shell.closePath();
 const housing=new T.ExtrudeGeometry(shell,{depth:1.6,bevelEnabled:true,bevelSegments:1,bevelSize:.65,bevelThickness:1.14}).rotateX(-Math.PI/2).translate(0,3.7,0);
 // Shape coordinates become world -Z after rotation.
 housing.rotateY(Math.PI);
 const hp=housing.attributes.position,uv=housing.attributes.uv,norm=housing.attributes.normal;
 for(let i=0;i<hp.count;i++){
  const top=Math.abs(norm.getY(i))>.7,side=Math.abs(norm.getX(i))>.7;
  uv.setXY(i,((side?hp.getZ(i):hp.getX(i))+6)/12,((top?hp.getZ(i):hp.getY(i))+5)/12);
 }
 housing.setIndex(Array.from({length:hp.count},(_,i)=>i));
 housing.scale(1,1,1.16);
 add(housing,0x899293);
 for(const x of [-2.4,0,2.4]){
  const first=parts.length;
  box(x,4.65,3.65,1.28,1.33,1.16,0x3b4245);
  for(const [z,r,h,color] of [[4.98,.56,3.4,0x737b7c],[7.95,.38,3.2,0x6c7576],[9.23,.392,.48,0xb2b9b7]]){
   add(new T.CylinderGeometry(r*.94,r,h,12).rotateX(1.41).translate(x,4.66+(z-3.65)*.16,z),color);
  }
  add(new T.CylinderGeometry(.27,.27,.03,12).rotateX(1.41).translate(x,5.74,9.55),0x30373a);
  for(const part of parts.slice(first))part.translate(0,-4.65,-3.65).rotateX(-.34).translate(0,4.65,4.8);
 }
 box(-1.5,6.54,-.7,2.25,.21,1.65,0x848c8c);
 for(let i=0;i<7;i++)box(2,6.51,-1.9+i*.31,1.24,.20,.14,0x444c4f);
 box(-3.55,4.42,2.92,1.32,.26,.22,0xdcb371);
 const g=mergeGeometries(parts);parts.forEach(p=>p.dispose());return g;
}
