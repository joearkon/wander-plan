import {miniatureTrees} from './woodland_forms.mjs';
import * as T from 'three';
import {powerTether} from './power_tether.mjs';
import {figure} from './central_stage.mjs?v=actor-shadow1';

import {kit} from './city_life.mjs?v=043';
// Lower the planted apron; taper the displacement into the fixed hillside.
export function schoolSlope(city,scene){
 const ridge=city.getObjectByName('SM_School_Rock_Ridge'),V=T.Vector3;
 const src=ridge.geometry.clone().applyMatrix4(ridge.matrixWorld);
 const pos=src.attributes.position,crest=new Map();
 for(let i=0;i<pos.count;i++)if(Math.abs(pos.getZ(i)+1416)<.2){
  const x=Math.round(pos.getX(i));crest.set(x,Math.max(crest.get(x)||0,pos.getY(i)));
 }
 const keys=[...crest.keys()].sort((a,b)=>a-b);
 function height(x){
  const i=keys.findIndex(k=>k>=x),a=keys[i-1],b=keys[i];
  return i<=0?980:T.MathUtils.lerp(crest.get(a),crest.get(b),(x-a)/(b-a));
 }
 let seed=91;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const smooth=T.MathUtils.smoothstep,updates=[],trees=[[],[]];
 function plant(p,dx,r){
  const scale=new V(r,r*(1.2+rand()*.62),r*(.8+.3*rand()));
  if(Math.abs(p.x-960)<17)return;
  p.y-=.12;
  trees[rand()<.5?0:1].push({p,dx,scale});
 }
 const rock=ridge.material.clone();rock.side=T.DoubleSide;
 rock.onBeforeCompile=ridge.material.onBeforeCompile;rock.customProgramCacheKey=ridge.material.customProgramCacheKey;
 for(const s of [-1,1]){
  const v=[],ix=[],delta=[];
  function point(u,t){
   const x=960+s*u,foot=-1310+7*Math.sin(x*.12);
   const z=T.MathUtils.lerp(foot,-1422,t);
   const h=height(x)+1.2;
   const y=884+(h-884)*smooth(t,0,.96)+Math.sin(Math.PI*t)*(2.3*Math.sin(x*.22+t*9)+1.4*Math.cos(x*.39-t*18));
   return new V(x,y,z);
  }
  const travel=u=>-124*(1-smooth(u,19,32));
  function add(p,d){v.push(...p.toArray());delta.push(d)}
  for(let j=0;j<=40;j++)for(let i=0;i<=20;i++){
   add(point(i*2,j/40),travel(i*2));
   if(i&&j){
    const n=j*21+i;
    ix.push(n-22,n-21,n,n-22,n,n-1);
   }
  }
  // Independent normals at the cut; the inner rock face only shows when open.
  for(let j=0;j<=40;j++){
   const t=j/40,p=point(0,t),n=delta.length;
   add(p,travel(0));p.y=878;add(p,travel(0));
   if(j)ix.push(n-2,n,n+1,n-2,n+1,n-1);
  }
  if(s<0)ix.reverse();
  const g=new T.BufferGeometry(),a=new T.Float32BufferAttribute(v,3);
  g.setAttribute('position',a);g.setIndex(ix);g.computeVertexNormals();
  const m=new T.Mesh(g,rock);m.userData.plantSoil=true;m.receiveShadow=true;scene.add(m);
  updates.push(f=>{
   delta.forEach((d,i)=>a.setY(i,v[3*i+1]+d*f));
   a.needsUpdate=true;g.computeVertexNormals();
  });
  const sill=kit();
  for(let j=2;j<=37;j++){
   const a=point(.4,j/40),b=point(.4,(j+1)/40);
   const d=b.clone().sub(a),mid=a.clone().lerp(b,.5);
   sill.box(mid.x,mid.y+.14,mid.z,.38,.24,d.length()+.09,0x72766a,-Math.atan(d.y/d.z));
  }
  const seam=sill.mesh(scene);
  let seamFraction=0;updates.push(f=>{seam.position.y+=travel(.4)*(f-seamFraction);seamFraction=f;});
  for(let j=0;j<198;j++){
   const u=rand()*38,t=.16+rand()*.84;
   const col=Math.floor(u/2),row=Math.min(39,Math.floor(t*40)),du=u/2-col,dv=t*40-row;
   const corner=point(2*col,row/40),opposite=point(2*col+2,(row+1)/40);
   const middle=du>dv?point(2*col+2,row/40):point(2*col,(row+1)/40);
   const anchored=corner.multiplyScalar(1-Math.max(du,dv)).addScaledVector(middle,Math.abs(du-dv)).addScaledVector(opposite,Math.min(du,dv));
   plant(anchored,T.MathUtils.lerp(travel(2*col),travel(2*col+2),du),2+rand()*2.65);
  }
 }
 // Break up the exposed school-facing escarpment with clusters of scrub.
 const tri=new T.Triangle();
 for(let i=0;i<(src.index?.count||pos.count);i+=3){
  [tri.a,tri.b,tri.c].forEach((p,j)=>p.fromBufferAttribute(pos,src.index?src.index.getX(i+j):i+j));
  const p=tri.getMidpoint(new V());
  if(p.x<983||p.y<902||p.x>999||rand()>tri.getArea()/37)continue;
  plant(p.lerp(tri.a,rand()*.62),0,2+rand()*3.2);
 }
 src.dispose();
 trees.forEach((list,i)=>{
  const m=miniatureTrees(i+1,list.length),pose=new T.Object3D();
  function place(f){
   list.forEach(({p,scale,dx},j)=>{
    pose.position.copy(p);pose.position.y+=dx*f;pose.rotation.y=j*2.4;
    pose.scale.copy(scale).multiplyScalar(1.65);pose.updateMatrix();m.setMatrixAt(j,pose.matrix);
   });
   m.instanceMatrix.needsUpdate=true;m.computeBoundingSphere();
  }
  place(0);scene.add(m);
  let previousOffset=0;
  updates.push(f=>{
   // Campus grading can translate the planted instances after construction.
   for(let j=0;j<list.length;j++)m.instanceMatrix.array[j*16+13]+=(f-previousOffset)*list[j].dx;
   previousOffset=f;m.instanceMatrix.needsUpdate=true;m.computeBoundingSphere();
  });
 });
 const leaves=['L','R'].map(s=>city.getObjectByName('SM_Eva_S_Cover_'+s));
 const starts=leaves.map(o=>o.position.x);
 const interior=new T.Group();interior.position.set(960,899,-1419);scene.add(interior);
 const lining=kit(),track=kit(),platform=kit();
 const dark=0x29333d,steel=0x687881,cream=0xcacac0,amber=0xf1b143;
 // The tunnel extends behind the door plane. The lift meets the fixed rails
 // at its upper stop; only the two cradles travel past the threshold.
 lining.box(0,33,-32,40,67,1.5,dark);
 for(const side of [-1,1]){
  lining.box(side*19.6,33,-14,.8,66,35,dark);
  for(let z=-29;z<=0;z+=7){
   lining.box(side*19,33,z,.7,66,.7,steel);
   lining.box(side*18.6,48,z,.32,.6,3,amber);
  }
 }
 const tunnel=lining.mesh(interior);
 const railY=3,home=-17,end=27;
 const grade=.46,angle=-Math.atan(grade),span=54,mid=home+span/2;
 const deckY=z=>railY+(z-home)*grade;
 const run=span*Math.hypot(1,grade);
 track.box(0,deckY(mid)-1.1,mid,35,1.8,run,dark,angle);
 // Continuous foundation extends below the lowered apron, including at the toe.
 const foundationTop=-6,foundationFoot=-142;
 track.box(0,(foundationTop+foundationFoot)/2,mid,33,foundationTop-foundationFoot,span+2,0x525957);
 track.box(0,foundationTop,mid,35,1.2,span+2,0x78817c);
 function brace(x,z0,y0,z1,y1,width,depth,color){
  const dz=z1-z0,dy=y1-y0;
  track.box(x,(y0+y1)/2,(z0+z1)/2,width,depth,Math.hypot(dy,dz),color,-Math.atan2(dy,dz));
 }
 const bays=5,bay=span/bays;
 for(let i=0;i<=bays;i++){
  const z=home+i*bay,top=deckY(z)-1.5;
  track.box(0,top-.55,z,35,1.1,1.4,0x829294);
  for(const side of [-1,1]){
   const x=side*15.5;
   track.box(x,(top+foundationTop)/2,z,1.65,top-foundationTop,1.8,steel);
   track.box(x,foundationTop+.4,z,3.1,.8,3.1,cream);
   if(i===bays)continue;
   const endZ=z+bay;
   brace(x,z,foundationTop+.8,endZ,deckY(endZ)-2.1,1.05,1.2,0x97a39d);
   if(i>1){
    const h=foundationTop+3.4;
    brace(x+side*1.3,z,h,endZ,deckY(endZ)-3,.64,.64,0xb9ada0);
    brace(x+side*1.3,z,h,z+bay*.54,h+(deckY(endZ)-3-h)*.54,1.18,1.18,0x92744e);
   }
  }
 }
 for(const side of [-1,1]){
  track.box(side*17,deckY(mid)+.1,mid,1.25,1.3,run,steel,angle);
  for(let z=home+2;z<home+span;z+=5)
   track.box(side*17,deckY(z)+.8,z,.85,.12,2,amber,angle);
 }
 platform.box(0,-.9,0,35,1.3,26,steel);
 const lift=new T.Group();interior.add(lift);lift.position.z=home;
 for(const lane of [-9,9]){
  for(const dx of [-4.4,4.4]){
   track.box(lane+dx,deckY(mid),mid,.48,.62,run,cream,angle);
   platform.box(lane+dx,0,0,.48,.62,26,cream);
  }
  for(let z=home;z<home+span;z+=3)track.box(lane,deckY(z)-.35,z,10,.24,.53,steel,angle);
 }
 platform.mesh(lift);track.mesh(interior);
 const carriers=[];let unit,tether;
 for(const [i,x] of [-9,9].entries()){
  const carriage=new T.Group(),chassis=kit();lift.add(carriage);
  carriage.position.x=x;
  chassis.box(0,1,0,15.6,1.25,12,dark);
  chassis.box(0,1.72,0,15.2,.28,11.8,steel);
  for(const side of [-1,1]){
   chassis.box(side*6.65,2,0,.39,.3,11.7,amber);
   chassis.box(side*4.4,.24,4,1.16,.92,1.9,steel);
   chassis.box(side*4.4,.24,-4,1.16,.92,1.9,steel);
  }
  chassis.mesh(carriage);
  const body=new T.Group();body.position.y=1.88;body.scale.setScalar(.76);carriage.add(body);
  const model=figure(body,i===0?1:0);if(i===0)unit=model;carriers.push(carriage);
 }
 let previous=-1;
 return p=>{
  if(p===previous)return;
  const lowered=smooth(p,.04,.32),opening=smooth(p,.33,.48);
  if(lowered!==smooth(previous,.04,.32))updates.forEach(fn=>fn(lowered));
  leaves.forEach((o,i)=>o.position.x=starts[i]+(i?1:-1)*19.9*opening);
  interior.visible=opening>0;
  const rise=smooth(p,.49,.73);
  lift.position.y=railY-49*(1-rise);
  carriers.forEach((c,i)=>{
   const advance=(end-home-i*17)*smooth(p,.73+i*.055,.95+i*.045);
   c.position.z=advance;c.position.y=grade*advance;
  });
  if(opening>0)tether??=powerTether(tunnel,unit,true);
  tether?.(opening>0);
  previous=p;
 };
}
