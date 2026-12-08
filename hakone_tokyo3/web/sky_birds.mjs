import * as T from 'three';

// Each flock has a home range. The birds keep flying in world space while the camera moves.
const species={
 gull:{wing:1.48,chord:.68,sweep:.42,beat:3.2,glide:.70,body:0xdfdfd0,feather:0xbfc4c0,tip:0x424f56},
 kite:{wing:1.94,chord:.88,sweep:.29,beat:2.1,glide:.93,body:0x57463c,feather:0x715b48,tip:0x453e37},
 swift:{wing:.76,chord:.37,sweep:.83,beat:5.4,glide:.40,body:0x465059,feather:0x53616a,tip:0x363c48}
};
function wingShape(b,side){
 const w=b.wing,c=b.chord;
 const outline=[[.05,0,.32*c],[.53,.13,.42*c],[1,-.04,-b.sweep],[.59,.045,-.54*c],[.07,0,-.46*c]];
 const pos=[],colors=[];
 for(const [a,d,e,tint] of [[0,1,3,b.feather],[0,3,4,b.feather],[1,2,3,b.tip]]){
  const color=new T.Color(tint);
  for(const j of [a,d,e]){
   const [x,y,z]=outline[j];pos.push(side*x*w,y*w,z*w);colors.push(color.r,color.g,color.b);
  }
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));return g;
}
export function skyBirds(scene,ground,districts){
 const [sx,sy,sz]=districts.school,[px,py,pz]=districts.park;
 const ranges=[
  ['gull',-2070,1630,740,97,40,8,3.1],
  ['kite',px-134,pz-35,py+35,80,48,2,.7],
  ['swift',sx,sz+84,sy+34,32,18,5,1.4],
  ['swift',40,1026,687,48,14,5,.1],
  ['gull',1390,8320,756,71,35,4,2.2]
 ];
 const layers=[];
 for(const [name,x,z,base,rx,rz,count,seed] of ranges){
  const b=species[name],height=Math.max(base, ...Array.from({length:32},(_,i)=>{
   const a=i*Math.PI/16;return ground(x+rx*Math.cos(a),z+rz*Math.sin(a))+(name==='kite'?32:22);
  }));
  function batch(geometry,material){
   const m=new T.InstancedMesh(geometry,material,count);m.name=name+' flock';m.frustumCulled=false;
   m.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(m);return m;
  }
  const bodyGeo=new T.SphereGeometry(1,8,5);bodyGeo.scale(.095*b.wing,.093*b.wing,.44*b.wing);
  const body=batch(bodyGeo,new T.MeshBasicMaterial({color:b.body}));
  const feathers=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
  const wings=[-1,1].map(side=>batch(wingShape(b,side),feathers));
  layers.push({name,x,z,rx,rz,count,seed,height,b,body,wings});
 }
 const pose=new T.Object3D(),hinge=new T.Matrix4(),matrix=new T.Matrix4();let time=0;
 return (dt,tod)=>{
  const visible=tod!=='night'&&tod!=='midnight';time+=dt;
  for(const f of layers){
   const {b,wings,body}=f;body.visible=wings[0].visible=wings[1].visible=visible;
   if(!visible)continue;
   for(let i=0;i<f.count;i++){
    const seed=f.seed+i*2.39996,speed=f.name==='swift'?9:7;
    const a=time*speed/f.rx+f.seed+i*(f.name==='kite'?2.7:.10),r=1+.10*Math.sin(seed);
    const x=f.x+r*f.rx*Math.cos(a),z=f.z+r*f.rz*Math.sin(a)+4*Math.cos(seed);
    const y=f.height+3.2*Math.sin(a*2+seed)+i*.52;
    pose.position.set(x,y,z);pose.rotation.set(-.055*Math.cos(a*2+seed),Math.atan2(-f.rx*Math.sin(a),f.rz*Math.cos(a)),.18+.12*Math.sin(a+seed),'YXZ');
    pose.scale.setScalar(.94+.12*Math.cos(seed));pose.updateMatrix();body.setMatrixAt(i,pose.matrix);
    const flap=T.MathUtils.smoothstep(Math.sin(time*.78+seed),2*b.glide-1,1)*Math.sin(time*2*Math.PI*b.beat+seed);
    for(let side=0;side<2;side++){
     hinge.makeRotationZ((side?1:-1)*(.10+.63*flap));matrix.multiplyMatrices(pose.matrix,hinge);
     wings[side].setMatrixAt(i,matrix);
    }
   }
   body.instanceMatrix.needsUpdate=wings[0].instanceMatrix.needsUpdate=wings[1].instanceMatrix.needsUpdate=true;
  }
 };
}
