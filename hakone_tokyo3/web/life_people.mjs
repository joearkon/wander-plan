import {schoolVector} from './school_grade.mjs';
import * as T from 'three';

// Shared miniature commuter, including seated-camera distances where the hands and shoes read.
export function pedestrians(scene,kit,spots){
 const sphere=new T.SphereGeometry(1,9,7),coat=new T.CylinderGeometry(.88,1,1,8);
 const rod=new T.SphereGeometry(1,8,6),material=new T.MeshStandardMaterial({roughness:.91});
 const colors={face:[0xc99f85,0xd1aa93],hair:[0x393535,0x4e403b],coat:[0x485b70,0x847265,0x657369,0x6a6173],
  pants:[0x383e49,0x414451],shoe:[0x302f34]};
 const keys=['face','hair','coat',...Array.from({length:2},()=>['coat','face','pants','pants','shoe']).flat()];
 const batches=keys.map((key,j)=>{
  const mesh=new T.InstancedMesh(j===2?coat:j<2?sphere:rod,material,spots.length);
  mesh.frustumCulled=false;scene.add(mesh);
  for(let i=0;i<spots.length;i++)mesh.setColorAt(i,new T.Color(colors[key][i%colors[key].length]));
  return mesh;
 });
 const history=spots.map(()=>({last:new T.Vector3(),active:false,distance:0}));
 const body=new T.Object3D(),piece=new T.Object3D(),matrix=new T.Matrix4(),hidden=new T.Matrix4().makeScale(0,0,0);
 const up=new T.Vector3(0,1,0),direction=new T.Vector3();
 return time=>{
  spots.forEach((fn,i)=>{
   const item=fn(time),h=history[i];
   if(!item){h.active=false;for(const mesh of batches)mesh.setMatrixAt(i,hidden);return;}
   const [source,angle,clip]=item;schoolVector(body.position.copy(source));
   const dx=body.position.x-h.last.x,dz=body.position.z-h.last.z,dy=body.position.y-h.last.y;
   const run=Math.hypot(dx,dz),walking=clip==='Walk'&&h.active&&run>.00005&&run<1.8;
   if(walking){h.distance+=run;h.heading=Math.atan2(dx,dz);h.slope=T.MathUtils.clamp(dy/run,-.65,.65);}
   const moved=walking||(clip==='Walk'&&h.active&&run<.00005&&h.walking&&time===h.time);
   body.rotation.y=moved?h.heading:angle;h.walking=moved;h.time=time;h.last.copy(body.position);h.active=true;
   const female=i%2===1,scale=(female?.95:1.01)+.012*(i%3);
   body.scale.setScalar(scale);body.updateMatrix();
   let j=0;
   function shape(x,y,z,w,height,d){
    piece.position.set(x,y,z);piece.scale.set(w,height,d);piece.updateMatrix();
    batches[j++].setMatrixAt(i,matrix.multiplyMatrices(body.matrix,piece.matrix));piece.quaternion.identity();
   }
   function link(x,y,z,Y,Z,r){
    direction.set(0,Y-y,Z-z);const len=direction.length();
    piece.quaternion.setFromUnitVectors(up,direction.multiplyScalar(1/len));
    shape(x,(y+Y)/2,(z+Z)/2,r,len/2+.018,r);
   }
   const phase=h.distance/(1.10*scale)*Math.PI*2;
   const bob=moved?.017*Math.cos(phase*2):0;
   shape(0,1.53+bob,0,.117,.144,.113);
   shape(0,1.605+bob,female?-.035:-.017,.124,female?.112:.080,.118);
   shape(0,1.092+bob,0,female?.177:.206,female?.56:.52,.138);
   for(const side of [-1,1]){
    const t=(phase/(2*Math.PI)+(side>0?.5:0))%1;
    const reach=moved?(t<.5?.275-1.10*t:-.275+.55*T.MathUtils.smoothstep(t,.5,1)):0;
    const lift=moved&&t>.5?.113*Math.sin((t-.5)*2*Math.PI):0;
    const ankle=.088+lift+(moved?h.slope*reach:0),hip=.845+bob;
    const ky=(hip+ankle)/2,kz=reach/2;
    const kneeOffset=Math.sqrt(Math.max(0,.419**2-((hip-ankle)**2+reach**2)/4));
    const len=Math.hypot(hip-ankle,reach);
    const kneeY=ky+kneeOffset*reach/len,kneeZ=kz+kneeOffset*(hip-ankle)/len;
    const az=-reach*.59,ax=side*(female?.195:.222);
    link(ax,1.32+bob,0,1.065+bob,az*.52,.061);
    link(ax,1.065+bob,az*.52,.86+bob,az+.027,.045);
    link(side*.092,hip,0,kneeY,kneeZ,.078);
    link(side*.092,kneeY,kneeZ,ankle,reach,.061);
    shape(side*.092,ankle-.033,reach+.041,.067,.054,.123);
   }
  });
  for(const mesh of batches)mesh.instanceMatrix.needsUpdate=true;
 };
}
