import {recessedSlots,liftThroughSlot} from './recessed_slots.mjs?v=ground-drop2';
import {weatherPaint} from './equipment_patina.mjs?v=baked1';
import * as T from 'three';
import {kit} from './city_life.mjs?v=043';
import {groundAt} from './lift.mjs?v=041';

// Two miniature silhouettes from the supplied frames, in the wharf's local coordinates.
export function groundExhibits(site,banks,dem){
 const iron=0x374349,panel=0xa5aba1,trim=0x66726e;
 const chain=kit();
 chain.box(0,5.4,0,4.4,10.8,5.2,panel);
 chain.wheel(-2.25,9.5,0,1.45,.38,trim);
 chain.box(-3.35,8.1,0,2.7,1,1.2,iron);
 chain.box(-1.1,11.1,0,2.8,.65,5.5,iron);
 for(const side of [-1,1]){
  chain.box(-2.46,5,side*1.5,.65,9,.62,iron,0,0,-.075);
  const arc=new T.CatmullRomCurve3([[0,11.2],[1.8,11.6],[3.3,10.7],[3.4,8],[2.8,5]].map(([x,y])=>new T.Vector3(x,y,side*2.3)));
  for(let n=0;n<16;n++){
   const a=arc.getPointAt(n/16),b=arc.getPointAt((n+1)/16),c=a.clone().lerp(b,.5);
   chain.box(c.x,c.y,c.z,a.distanceTo(b)*1.04,.48,n%2?.48:.64,n%2?iron:trim,0,0,Math.atan2(b.y-a.y,b.x-a.x));
  }
 }
 const pod=kit();
 pod.box(0,2.35,0,5.6,4.7,10.5,0xb9ac90);
 pod.box(0,4.98,0,5.4,.63,10.2,trim);
 for(let n=0;n<5;n++){
  const z=(n-2)*2.05;
  pod.wheel(-2.85,2.4,z,.99,.24,0x705748);
  pod.wheel(-3,2.4,z,.81,.15,0x3d3332);
  pod.wheel(-3.09,2.4,z,.61,.08,0x653e35);
  pod.box(.2,6.75,z,3.8,3.05,1.9,panel);
  for(const x of [-1.78,2.18])pod.box(x,6.8,z,.13,3.18,1.95,trim);
 }
 const slots=[],pads=kit(),ray=new T.Raycaster(),down=new T.Vector3(0,-1,0);
 for(const [type,count,x,start,step,width,depth] of [
  ['chain',7,34,-42,8,8,7],['chain',7,45,-38,8,8,7],
  ['pod',3,35,18,12,8,11],['pod',3,47,23,12,8,11]
 ]){
  for(let i=0;i<count;i++){
   const z=start+i*step;
   function height(dx,dz){
    const point=site.localToWorld(new T.Vector3(x+dx,0,z+dz));
    ray.set(new T.Vector3(point.x,3000,point.z),down);
    return (ray.intersectObject(banks,false)[0]?.point.y??groundAt(dem,point.x,point.z))-site.position.y;
   }
   const corners=[height(-width/2,-depth/2),height(width/2,-depth/2),height(width/2,depth/2),height(-width/2,depth/2)];
   const top=Math.max(...corners)+.14,bottom=Math.min(...corners)-.2;
   for(const sign of [-1,1]){
    pads.box(x+sign*(width/2-.16),(top+bottom)/2,z,.32,top-bottom,depth,trim);
    pads.box(x,(top+bottom)/2,z+sign*(depth/2-.16),width,top-bottom,.32,trim);
   }
   slots.push({type,x,z,y:top,width,depth});
  }
 }
 pads.mesh(site);
 const matrix=new T.Object3D();
 const doors=recessedSlots(site,slots.map(({x,y,z,width,depth})=>[x,y,z,Math.PI/2,depth,width]),true);
 const sets=[['chain',chain],['pod',pod]].map(([type,model])=>{
  const items=slots.filter(s=>s.type===type);
  const mesh=model.mesh(site,items.length);weatherPaint(mesh.material);mesh.name='Ground exhibit '+type;return {mesh,items,type};
 });
 function place(mesh,i,x,y,z,w,h,d){
  matrix.position.set(x,y,z);matrix.scale.set(w,h,d);matrix.updateMatrix();mesh.setMatrixAt(i,matrix.matrix);
 }
 let previous;
 return progress=>{
  if(previous===progress)return;previous=progress;
  const f=T.MathUtils.smoothstep(progress,.05,.9),rise=liftThroughSlot(f);
  doors.all(f);
  for(const {mesh,items,type} of sets){
   mesh.visible=rise>0;
   items.forEach(({x,y,z},i)=>place(mesh,i,x,y-(1-rise)*(type==='chain'?12:8.6),z,1,1,1));
   mesh.instanceMatrix.needsUpdate=true;
  }
 };
}
