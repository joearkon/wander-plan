import * as T from 'three';

// Art-directed screen-facing streaks and expanding light rings for the last shot.
export function angelBarrage(scene){
 const root=new T.Group();root.name='Angel encounter light effects';root.visible=false;scene.add(root);
 const canvas=document.createElement('canvas');canvas.width=canvas.height=128;
 const g=canvas.getContext('2d'),glow=g.createRadialGradient(64,64,0,64,64,64);
 for(const [stop,color] of [[0,'#fffbeeff'],[.14,'#ffdfa7f0'],[.4,'#ff974e88'],[1,'#f5702500']])glow.addColorStop(stop,color);
 g.fillStyle=glow;g.fillRect(0,0,128,128);
 const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;
 const make=(geo,count,map=null)=>{
  const mesh=new T.InstancedMesh(geo,new T.MeshBasicMaterial({map,transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide}),count);
  mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);root.add(mesh);return mesh;
 };
 const streaks=make(new T.PlaneGeometry(),96,texture),rings=make(new T.RingGeometry(.90,1,48),8),flashes=make(new T.PlaneGeometry(),8,texture);
 const light=new T.PointLight(0xff9955,0,190,2);root.add(light);
 const dummy=new T.Object3D(),color=new T.Color(),axis=new T.Vector3(0,0,1);
 let seed=42;const random=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);
 const bursts=Array.from({length:8},(_,i)=>{
  const side=i%2?1:-1;
  return {sx:side*(115+random()*100),sy:2+random()*20,sz:random()*100,
   ex:side*(12+random()*30),ey:14+random()*50,ez:random()*15,offset:random(),period:1.35+random()*.7};
 });
 const lanes=Array.from({length:96},(_,i)=>({b:bursts[i%8],delay:Math.floor(i/8)*.046,
  dx:random()*8-4,dy:random()*7-3.5,width:.9+random()*.9,length:11+random()*12}));
 function hide(){root.visible=false;light.intensity=0;}
 function frame(time,origin,eye){
  if(time<0||time>=8){hide();return;}
  const fade=Math.min(1,time*1.5,(8-time)*1.5);
  root.visible=true;root.position.copy(origin);root.position.y-=32;
  root.rotation.y=Math.atan2(eye.x-origin.x,eye.z-origin.z);
  let n=0;
  for(const l of lanes){
   const b=l.b,phase=((time+b.offset)%b.period-l.delay)/.61;
   if(phase<0||phase>1)continue;
   dummy.position.set(T.MathUtils.lerp(b.sx,b.ex+l.dx,phase),T.MathUtils.lerp(b.sy,b.ey+l.dy,phase),T.MathUtils.lerp(b.sz,b.ez,phase));
   dummy.quaternion.setFromAxisAngle(axis,Math.atan2(b.ey+l.dy-b.sy,b.ex+l.dx-b.sx));
   dummy.scale.set(l.length,l.width,1);dummy.updateMatrix();streaks.setMatrixAt(n,dummy.matrix);
   color.setRGB(2.8,1.65,.68).multiplyScalar(fade);streaks.setColorAt(n++,color);
  }
  streaks.count=n;let hits=0,strongest=0;
  for(const b of bursts){
   const age=((time+b.offset)%b.period-.65)/.58;if(age<0||age>1)continue;
   const energy=fade*(1-age)**2,r=1+13*age;
   dummy.position.set(b.ex,b.ey,b.ez);dummy.rotation.set(0,0,0);dummy.scale.set(r,r*.85,1);dummy.updateMatrix();
   rings.setMatrixAt(hits,dummy.matrix);rings.setColorAt(hits,color.setRGB(2.4,1,.34).multiplyScalar(energy));
   dummy.scale.setScalar(11+age*21);dummy.updateMatrix();flashes.setMatrixAt(hits,dummy.matrix);
   flashes.setColorAt(hits++,color.setRGB(3,2.1,1.15).multiplyScalar(energy));
   if(energy>strongest){strongest=energy;light.position.copy(dummy.position);}
  }
  light.intensity=strongest*3400;rings.count=flashes.count=hits;
  for(const m of [streaks,rings,flashes]){m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;}
 }
 return {frame,hide};
}
