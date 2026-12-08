import * as T from 'three';
import {kit} from './city_life.mjs?v=043';
// Screen miniature: stepped passenger cabins and a level silhouette above the incline.
export function inclineCar(root){
 const car=new T.Group();root.add(car);
 const k=kit(),b=k.box,red=0xb23325,cream=0xded5bd,black=0x222f39,steel=0x647277;
 b(0,.81,0,2.86,.53,14.6,black);
 b(0,1.29,0,2.96,.48,14.5,red);
 for(const s of [-1,1]){
  for(const z of [-6,-5,-4,4,5,6]){
   k.wheel(s*.78,.48,z,.47,.22,black);k.wheel(s*.92,.48,z,.29,.09,steel);
  }
  for(let j=0;j<16;j++)b(s*1.46,1.64,j*.88-6.65,.055,.45,.07,steel);
  b(s*1.49,1.36,0,.04,.09,14.44,cream);
  b(s*1.45,1.93,0,.058,.06,14.42,cream);
 }
 const pitch=Math.atan2(233,480);
 function upright(z,y){
  const g=new T.Group();car.add(g);g.position.set(0,y,z);g.rotation.x=-pitch;return g;
 }
 for(const s of [-1,1]){
  const cabin=upright(s*5.8,1.75),q=kit(),c=q.box;
  c(0,.19,0,2.48,1.83,2.54,red);c(0,1.6,0,2.54,1.13,2.58,0x234054);
  c(0,2.24,0,2.73,.2,2.78,cream);c(0,2.44,0,1.56,.21,1.48,steel);
  c(0,.91,0,2.57,.18,2.6,cream);
  for(const a of [-1,1]){
   for(const z of [-1.26,0,1.26])c(a*1.27,1.6,z,.07,1.18,.09,cream);
   c(a*.89,.61,s*1.29,.27,.18,.08,0xffde8e);
   c(0,1.6,a*1.3,.09,1.12,.06,cream);
  }
  q.mesh(cabin);
 }
 const upper=upright(0,2.58),h=kit(),u=h.box;
 u(0,.24,0,2.55,2.14,4.82,steel);u(0,1.48,0,2.93,.42,5.57,black);
 const shell=new T.Mesh(new T.CylinderGeometry(1.19,1.54,1.67,8),new T.MeshStandardMaterial({color:0x7e8987,flatShading:true}));
 shell.scale.z=1.65;shell.position.y=2.5;upper.add(shell);
 u(0,3.39,-.54,1.52,.19,1.72,black);
 u(0,3.71,5,.4,.43,8,black,-.3);
 u(0,4.89,8.82,.55,.57,.72,steel,-.3);
 const canvas=document.createElement('canvas');canvas.width=384;canvas.height=128;
 const ctx=canvas.getContext('2d');ctx.fillStyle='#273546';ctx.fillRect(0,0,384,128);
 ctx.fillStyle='#ffddaa';ctx.font='bold 56px sans-serif';ctx.fillText('箱根  03',32,62);
 ctx.font='32px sans-serif';ctx.fillText('TOKYO-Ⅲ',38,105);
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
 for(const s of [-1,1]){
  for(let i=0;i<6;i++)u(s*1.3,.78,-2+i*.24,.08,.57,.13,black);
  const plate=new T.Mesh(new T.PlaneGeometry(2.2,.74),new T.MeshBasicMaterial({map:tex}));
  plate.rotation.y=s*Math.PI/2;plate.position.set(s*1.31,.74,.58);upper.add(plate);
  u(s*1.43,1.46,0,.09,.16,5.48,red);
  for(let j=0;j<6;j++)b(s*1.36,1.7+j*.25,2.18,.16,.07,.74,steel);
 }
 h.mesh(upper);k.mesh(car);return car;
}
