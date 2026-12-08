import * as T from 'three';

// Soft intersecting lobes share one mipmapped sprite across the nine shafts.
export function dustMap(){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=64;
 const ctx=canvas.getContext('2d');
 for(let i=0;i<12;i++){
  const angle=i*2.4,r=3+(i%4)*2.1;
  const x=32+r*Math.cos(angle),y=32+r*Math.sin(angle),size=15+i%5;
  const cloud=ctx.createRadialGradient(x,y,0,x,y,size);
  cloud.addColorStop(0,'rgba(255,255,255,.26)');cloud.addColorStop(.47,'rgba(255,255,255,.13)');cloud.addColorStop(1,'rgba(255,255,255,0)');
  ctx.fillStyle=cloud;ctx.fillRect(x-size,y-size,size*2,size*2);
 }
 return new T.CanvasTexture(canvas);
}
export function armorDust(scene,towers){
 const count=256,particles=Array.from({length:count},()=>({life:0}));
 const pos=new T.Float32BufferAttribute(new Float32Array(count*3),3);
 const puff=new T.Float32BufferAttribute(new Float32Array(count*2),2);
 const geom=new T.BufferGeometry();geom.setAttribute('position',pos);geom.setAttribute('puff',puff);
 const mat=new T.PointsMaterial({map:dustMap(),transparent:true,depthWrite:false,size:1});
 mat.onBeforeCompile=s=>{
  s.vertexShader='attribute vec2 puff; varying float dustAlpha;\n'+s.vertexShader.replace('gl_PointSize = size;','dustAlpha=puff.y;gl_PointSize=size*puff.x;');
  s.fragmentShader='varying float dustAlpha;\n'+s.fragmentShader.replace('#include <map_particle_fragment>','#include <map_particle_fragment>\ndiffuseColor.a*=dustAlpha;if(diffuseColor.a<.002)discard;');
 };
 const cloud=new T.Points(geom,mat);cloud.name='Armor seam dust';cloud.frustumCulled=false;cloud.visible=false;scene.add(cloud);
 const previous=new Float64Array(towers.length).fill(NaN),carry=new Float32Array(towers.length);
 let cursor=0;
 function emit(t,side,u,v,impact){
  const c=Math.cos(t.angle),s=Math.sin(t.angle),life=1.3+Math.random()*1.3;
  const p=particles[cursor];cursor=(cursor+1)%count;
  Object.assign(p,{x:t.x+c*u+s*v,y:t.base+.7,z:-t.y-s*u+c*v,life,total:life,
   vx:c*side*(impact?1.8:.7)+.6,vz:-s*side,vy:impact?1.8:.9,r:impact?8:5});
 }
 return {
  reset(){previous.fill(NaN);carry.fill(0);puff.array.fill(0);puff.needsUpdate=true;for(const p of particles)p.life=0;cloud.visible=false;},
  motion(i,open,width){
   const old=previous[i];previous[i]=open;
   if(!Number.isFinite(old)||old===open)return;
   const t=towers[i],delta=Math.abs(open-old);
   if(delta>.25){carry[i]=0;return;}
   carry[i]+=delta*(width/2+1)*.68;
   while(carry[i]>=1){
    carry[i]--;const side=Math.random()<.5?-1:1;
    emit(t,side,side*open*(width/2+1),(Math.random()-.5)*(t.openingD-2*t.chamfer)*.94,false);
   }
   if(open===0&&old>0)for(let j=0;j<12;j++){
    emit(t,j%2?1:-1,0,((j+Math.random())/12-.5)*t.openingD*.83,true);
   }
  },
  tick(dt,night){
   let alive=0;
   for(let i=0;i<count;i++){
    const p=particles[i];if(p.life<=0)continue;
    p.life=Math.max(0,p.life-dt);const age=1-p.life/p.total;
    p.x+=dt*p.vx;p.z+=dt*p.vz;p.y+=dt*p.vy;
    pos.setXYZ(i,p.x,p.y,p.z);
    puff.setXY(i,p.r*(1+1.6*age),.4*Math.min(1,age*12)*(1-age)**1.5);
    alive++;
   }
   if(alive){pos.needsUpdate=puff.needsUpdate=true;mat.color.setHex(night?0x888a8c:0xb7ad99);}
   cloud.visible=alive>0;
  }
 };
}
