import {recessedSlots,liftThroughSlot} from './recessed_slots.mjs?v=ground-drop2';
import {displayRank} from './display_rank.mjs?v=arrival-spin';
import * as T from 'three';
import {kit} from './city_life.mjs?v=043';
import {groundAt,stagedRise} from './lift.mjs?v=041';
import {groundExhibits} from './wharf_ground_exhibits.mjs?v=ground-drop2';

function shoreBunkers(scene,outline,dem){
 const banks=scene.getObjectByName('Ashi_Inlet_Bed_and_Banks');
 const ray=new T.Raycaster(),down=new T.Vector3(0,-1,0),caps=[];
 function ground(x,z){
  ray.set(new T.Vector3(x,2400,z),down);
  return ray.intersectObject(banks,false)[0]?.point.y??groundAt(dem,x,z);
 }
 // One annex beside the wharf and three separate shelters following the opposite bank.
 for(const [hintX,hintZ,bays] of [[-1690,1410,2],[-2264,1488,3],[-2320,1570,2],[-2365,1650,3]]){
  const i=outline.reduce((best,p,j)=>Math.hypot(p[0]-hintX,p[1]-hintZ)<Math.hypot(outline[best][0]-hintX,outline[best][1]-hintZ)?j:best,0);
  const [x,z]=outline[i],a=outline[(i+outline.length-1)%outline.length],b=outline[(i+1)%outline.length];
  const yaw=Math.atan2(b[0]-a[0],b[1]-a[1]),nx=Math.cos(yaw),nz=-Math.sin(yaw);
  const sign=ground(x+nx*24,z+nz*24)>ground(x-nx*24,z-nz*24)?1:-1;
  for(let j=0;j<bays;j++){
   const along=(j-(bays-1)/2)*13,px=x+sign*nx*25+along*Math.sin(yaw),pz=z+sign*nz*25+along*Math.cos(yaw);
   const corners=[];
   for(const dx of [-5.9,5.9])for(const dz of [-6.2,6.2])corners.push(ground(px+nx*dx+Math.sin(yaw)*dz,pz+nz*dx+Math.cos(yaw)*dz));
   const top=Math.max(...corners)+.16,low=Math.min(...corners)-.4;
   const base=new T.Group();base.name='08 shore shelter';base.position.set(px,top,pz);base.rotation.y=yaw+(sign<0?Math.PI:0);scene.add(base);
   const slab=kit(),s=slab.box;
   s(0,(low-top)/2,0,11.8,top-low,12.4,0x777b71);
   s(0,1.7,0,11.4,3.4,12,0x989b8e);s(0,3.52,0,11.8,.34,12.3,0xb2b1a1);
   s(0,3.74,0,8.7,.22,9.3,0x404b4f);
   s(5.73,1.35,2.3,.18,2.7,2.1,0x485252);
   for(const end of [-1,1])s(-5.75,2.45,end*3,.18,.45,3.1,0x394548);
   slab.mesh(base);
   const cap=kit();cap.box(0,.35,0,8.3,.7,9,0x64706b);
   cap.box(0,1.22,0,7.4,1.1,8.3,0x3f494c);cap.box(0,2.05,0,7.95,.62,8.75,0x92988b);
   for(const end of [-1,1])cap.box(-3.73,1.33,end*2.5,.16,.32,2,0x819899);
   const hood=cap.mesh(base),doors=recessedSlots(base,[[0,3.89,0,0,8.7,9.3]],true);caps.push({hood,doors});
  }
 }
 return progress=>{const phase=T.MathUtils.smoothstep(progress,.08,.83),lift=liftThroughSlot(phase);for(const {hood,doors} of caps){doors.all(phase);hood.visible=lift>0;hood.position.y=1.48+2.36*lift;}};
}

// A scenic service wharf on the model's inferred inlet. The frontage and roof
// silhouettes follow the reference frame; the exhibit has no targeting behavior.
export function waterfrontWorkshop(scene,outline,dem,view,groundView=false,equipment){
 const i=outline.reduce((best,p,i)=>p[0]>-1900&&Math.abs(p[1]-1470)<Math.abs(outline[best][1]-1470)?i:best,0);
 const [x,z]=outline[i],next=outline[(i+1)%outline.length],prev=outline[(i+outline.length-1)%outline.length];
 const yaw=Math.atan2(next[0]-prev[0],next[1]-prev[1]);
 const site=new T.Group();site.name='Inlet service wharf';site.rotation.y=yaw;
 site.position.set(x-16*Math.cos(yaw),725,z+16*Math.sin(yaw));scene.add(site);
 if(view){
  const here=(x,y,z)=>site.localToWorld(new T.Vector3(x,y,z)).toArray();
  Object.assign(view,groundView?{p:here(-27,46,91),t:here(38,9,-2),mm:37}:{p:here(-89,37,-82),t:here(1,6,0),mm:41});
 }
 const k=kit(),b=k.box,concrete=0xa39e8d,metal=0x46514f,light=0xc5c6b9;
 b(0,-1.8,0,36,3.6,100,concrete);
 for(let j=-46;j<50;j+=9){
  b(-17.97,-1.18,j,.46,1.7,1.06,0x35403f);b(-16.3,.55,j,.8,1.1,.8,metal);
 }
 // A landing reaches the adjacent bank at its sampled height.
 const end=site.localToWorld(new T.Vector3(31,0,45));
 const rise=groundAt(dem,end.x,end.z)-725;
 b(24.5,rise/2-.18,45,Math.hypot(13,rise),.4,4.5,concrete,0,0,Math.atan2(rise,13));
 const roofSites=[];
 for(const x of [-2.4,14.4])b(x,4,-1,.2,8,84,0xbabcb0);
 for(const z of [-42.9,40.9])b(6,4,z,17,8,.2,0xbabcb0);
 for(let j=0;j<8;j++){
  const at=-37+j*10.4;
  b(-2.54,3.5,at,.14,5.6,6.5,0x626e6c);
  for(let n=0;n<5;n++)b(-2.65,1.4+n*.83,at,.1,.13,6.15,0x83908a);
  b(-3.48,6.55,at,2.3,.25,7.1,0x839993);
  // Leave the opening in the roof geometry; its two leaves slide over the fixed roof.
  b(-.175,8.24,at,5.05,.46,10.4,light);
  b(12.375,8.24,at,4.65,.46,10.4,light);
  for(const sign of [-1,1]){
   b(6.2,8.24,at+sign*4.73,7.7,.46,.94,light);
  }
  roofSites.push([6.2,8.33,at,Math.PI/2,8.52,7.7]);
  b(14.56,6,at,.14,1.45,8.4,0x687d83);
 }
 // The nearest silhouette is an open pipe bridge, with gaps between the trusses.
 for(let j=0;j<=8;j++){
  const at=-35+j*8;
  for(const u of [-13.5,-9.6]){
   b(u,2.5,at,.33,5,.33,metal);
   if(j<8){b(u,5.6,at+4,.22,.22,8.2,metal);b(u,4.1,at+4,.22,.2,8.2,metal);
    b(u,4.85,at+4,.16,.16,8.12,metal,-Math.atan2(1.5,8));}
  }
  b(-11.55,4.1,at,4.2,.28,.3,metal);
 }
 for(let j=0;j<3;j++)b(-13+j*1.2,4.44, -3,.61,.58,66,[0x805b49,0x77827b,0x5c6768][j]);
 // Service fittings stay below the truss line so its open silhouette remains visible.
 for(const along of [-28,5,27]){
  b(-5.5,1.2,along,2.8,2.4,5.1,0x646c62);
  for(let n=0;n<4;n++)b(-6.94,1+n*.28,along,.1,.13,3.8,0x383f43);
  b(-8.2,.84,along-3,1.6,1.65,2.2,0x795943);
 }
 for(let j=0;j<5;j++)b(-7,.66,-40+j*15,2.6,1.3,2.5,0x83725e);
 k.mesh(site);
 const doors=recessedSlots(site,roofSites,true);
 const rank=displayRank(site,8),display=new T.Object3D();
 display.rotation.y=-Math.PI/2;
 const banks=scene.getObjectByName('Ashi_Inlet_Bed_and_Banks');
 const groundSets=[groundExhibits(site,banks,dem)],pins=[[site.position.x,site.position.z]];
 // Follow the modelled shoreline. The local +X axis of each row points inland.
 for(const [half,station] of [[1,1730],[1,2020],[1,2410],[-1,1820],[-1,2130],[-1,2480]]){
  const idx=outline.reduce((best,p,j)=>{
   const error=([x,z])=>Math.abs(z-station)-half*x*.05;
   return error(p)<error(outline[best])?j:best;
  },0);
  const [sx,sz]=outline[idx],a=outline[(idx+outline.length-1)%outline.length],b=outline[(idx+1)%outline.length];
  const row=new T.Group();row.name='08 retractable shore exhibits';
  row.position.set(sx,725,sz);row.rotation.y=Math.atan2(b[0]-a[0],b[1]-a[1]);
  if(Math.sign(Math.cos(row.rotation.y))!==half)row.rotation.y+=Math.PI;
  scene.add(row);groundSets.push(groundExhibits(row,banks,dem));
  const center=row.localToWorld(new T.Vector3(40,0,0));pins.push([center.x,center.z]);
 }
 equipment?.pins('shore',pins);
 const updateBunkers=shoreBunkers(scene,outline,dem);
 let lastRankProgress=-1;
 return (progress,dt=0)=>{
  rank.spin(dt);
  updateBunkers(progress);
  for(const update of groundSets)update(progress);
  if(lastRankProgress===progress)return;
  lastRankProgress=progress;
  const poses=[];
  for(let j=0;j<8;j++){
   const phase=T.MathUtils.smoothstep(progress,.03+j*.034,.71+j*.034);doors.set(j,phase);const f=liftThroughSlot(phase);
   if(f<=0)continue;
   display.position.set(7,-4+11*f,-37+j*10.4);display.updateMatrix();
   poses.push({slot:j,raised:f===1,transform:display.matrix.clone(),tilt:.24*T.MathUtils.smootherstep(f,.55,1)});
  }
  rank.paint(poses);
 };
}
