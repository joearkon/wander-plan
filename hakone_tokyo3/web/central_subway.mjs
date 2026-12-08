import {pierFoot} from './pier_foot.mjs';
import * as T from 'three';
import {kit} from './city_life.mjs?v=043';
import {commuterCar} from './monorail.mjs';

// Two shuttle tunnels follow the street grid between the retracting blocks.
export function centralSubway(scene,shots,ground){
 const root=new T.Group();root.name='Central underground monorail';scene.add(root);
 const builders=kit(),lamps=kit(),services=[];
 const yaw=31.3*Math.PI/180;
 // Lift shafts occupy grid rows 0 and 330 and columns 0 and 340.
 const originX=-100+160*Math.cos(yaw)+165*Math.sin(yaw);
 const originZ=-80-160*Math.sin(yaw)+165*Math.cos(yaw);
 for(const [line,level,orange] of [['northSouth',613,true],['eastWest',598,false]]){
  const turn=yaw+(orange?0:Math.PI/2);
  const point=(s,side,y)=>new T.Vector3(originX+Math.sin(turn)*s+Math.cos(turn)*side,level+y,originZ+Math.cos(turn)*s-Math.sin(turn)*side);
  function part(s,side,y,w,h,l,col,light=false){
   const p=point(s,side,y);(light?lamps:builders).box(p.x,p.y,p.z,w,h,l,col,0,turn);
  }
  part(0,0,-2.05,12,.65,2070,0x555d61);
  part(0,0,5.32,12,.55,2070,0x555d61);
  for(const side of [-5.9,5.9])part(0,side,1.65,.45,7.4,2070,0x666e70);
  part(0,0,-.77,1.12,1.55,2070,0x9ba0a0);
  part(0,0,-.62,1.18,.18,2070,0x545f65);
  for(let s=-1000;s<=1000;s+=25)part(s,-5.57,3.65,.1,.13,3.1,0xffedc2,true);
  for(const stop of [-980,0,980]){
   for(let post=-20;post<=20;post+=10){
    part(stop+post,5.36,2.64,.32,4.72,.46,0x94a3a4);
    part(stop+post,4.85,1.18,.72,.27,3.15,0x9c8774);
    part(stop+post,4.85,.96,.46,.32,1.35,0x6c7474);
   }
   part(stop,5.53,2.48,.13,.22,48,orange?0xc08036:0x953d46);
   part(stop,3.52,.30,4,.98,49,0x989e99);
   part(stop,1.68,.81,.27,.06,49,orange?0xe5a03a:0xc95253);
   for(let s=-20;s<=20;s+=10)part(stop+s,3.7,4.88,.45,.14,4.6,0xe7efe9,true);
  }
  // Keep the sloping section enclosed through the soil surface. The actual
  // opening is at its outer end, with enough headroom to see a train emerge.
  const terminal=1570,lip=1520;
  const elevation={};
  for(const sign of [-1,1]){
   const end=point(sign*terminal,0,0),mouth=point(sign*lip,0,0);
   elevation[sign]=Math.max(ground(end.x,end.z),ground(mouth.x,mouth.z))+3-level;
  }
  function rise(s){return elevation[Math.sign(s)||1]*T.MathUtils.smoothstep(Math.abs(s),1030,lip);}
  for(const sign of [-1,1]){
   for(let d=1030;d<terminal+25;d+=5){
    const s=sign*(d+2.5),y=rise(s);
    const angle=-Math.atan((rise(sign*(d+5))-rise(sign*d))/(sign*5));
    function span(side,h,w,H,c){
     const p=point(s,side,y+h);
     builders.box(p.x,p.y,p.z,w,H,5.1,c,angle,turn);
    }
    span(0,-.74,1.12,1.5,0x8d9695);
    if(d<lip){
     for(const side of [-3.1,3.1])span(side,1.64,.6,7.1,0x646e70);
     span(0,5.12,6.8,.6,0x838b87);
    }else if(d===lip){
     for(const side of [-3.15,3.15])span(side,1.55,.85,7.6,0xb6b8ae);
     span(0,5.21,7.2,.85,0xc5c4b7);
    }else{
     if(d%20===0){const p=point(s,0,0),H=level+y-1.48-pierFoot(ground,p.x,p.z,1.2,1.9,turn);if(H>0)part(s,0,y-1.48-H/2,1.2,H,1.9,0x959c98);}
     if(d>terminal-30)span(3,.32,2.95,.96,0xa0a29c);
    }
   }
  }
  const cars=[commuterCar(root,12.3,orange,true),commuterCar(root,12.3,orange,true)];
  services.push({cars,turn,point,rise});
  Object.assign(shots[line],{p:point(-22,4.7,2.5).toArray(),t:point(19,-.1,1.8).toArray()});
 }
 builders.mesh(root);lamps.mesh(root,0,true);
 let time=0;
 return dt=>{
  time+=dt;
  services.forEach(({cars,turn,point,rise},i)=>{
   const t=(time+i*51)%416,leg=Math.floor(t/52),u=T.MathUtils.clamp((t%52-4)/48,0,1);
   const ends=[0,980,1570,980,0,-980,-1570,-980,0],s=T.MathUtils.lerp(ends[leg],ends[leg+1],u*u*(3-2*u));
   cars.forEach((car,j)=>{const d=s+(j?-6.45:6.45);car.position.copy(point(d,0,rise(d)));car.rotation.set(-Math.atan((rise(d+1)-rise(d-1))/2)*(j?-1:1),turn+(j?Math.PI:0),0,'YXZ');});
  });
 };
}
