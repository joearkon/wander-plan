import * as THREE from 'three';

// Only the window meshes and the bare mapped walls receive a room grid.
export function homeType(name){
 if(name==="SM_District_6")return 1;
 if(/^SM_(Fixed_City_Horizontal_Ribbon_Windows|Frontage_Windows|Housing_Windows)/.test(name))return 1;
 if(/^SM_(OSM_Context_Footprints|02_Inferred_Infill)/.test(name))return 2;
 if(/^SM_Approach_6$/.test(name))return 3;
 if(/^SM_Lakeside_07_08_6$/.test(name))return 4;
 if(/^SM_Study_Misato_Residential/.test(name))return 5;
 return 0;
}
export const homeLight={value:0},centralRetraction={value:0};
export const roomDensityScale={value:1};
const occupancy={night:1.18,sunset:.48};
export function roomDensity(tod,blend){
 if(!blend)return occupancy[tod]??1;
 const [from,to,t]=blend;
 return (occupancy[from]??1)*(1-t)+(occupancy[to]??1)*t;
}
const power={day:0,violetRim:0,rimDawn:0,dawn:0,sunset:.28,blue:.88,night:1,midnight:.48};
export function lightLevel(tod,blend){
 if(!blend)return power[tod]??0;
 const [a,b,f]=blend;return power[a]*(1-f)+power[b]*f;
}
// A rectangular wall's two triangles share the same bounding interval.
// Local coordinates keep room divisions aligned even on oblique OSM streets.
export function roomGrid(g,type){
 const p=g.attributes.position.array,data=new Float32Array(p.length/3*4);
 for(let i=0;i<p.length;i+=9){
  const lo=Math.min(p[i+1],p[i+4],p[i+7]),hi=Math.max(p[i+1],p[i+4],p[i+7]),h=hi-lo;
  if(h<.98||type===1&&h>2.8||type===2&&h<3||type===3&&Math.abs(h-1.61)>.035||
    type===4&&Math.abs(h-1.65)>.035||type===5&&Math.min(Math.abs(h-24),Math.abs(h-8))>.05)continue;
  const x=Math.min(p[i],p[i+3],p[i+6]),z=Math.min(p[i+2],p[i+5],p[i+8]);
  const dx=Math.max(p[i],p[i+3],p[i+6])-x,dz=Math.max(p[i+2],p[i+5],p[i+8])-z;
  const w=Math.hypot(dx,dz);
  if(w<1.45||Math.abs((p[i+3]-p[i])*(p[i+8]-p[i+2])-(p[i+6]-p[i])*(p[i+5]-p[i+2]))>w*.025)continue;
  const bare=type===2||type===5;
  const nx=Math.max(1,Math.round(w/(bare?4.1:3.35))),ny=bare?Math.max(1,Math.round(h/3.45)):1;
  const cx=x+dx*.5,cz=z+dz*.5;
  const seed=(Math.imul(Math.round(cx/18),73856093)^Math.imul(Math.round(cz/18),19349663))&8191;
  const face=(Math.round(cx*2)+Math.round(cz*3)+Math.round(hi*2)*19)&8191;
  for(let a=i;a<i+9;a+=3){
   const b=a/3*4;
   data[b]=nx*(dx>=dz?(p[a]-x)/dx:(p[a+2]-z)/dz);
   data[b+1]=ny*(hi-p[a+1])/h;
   data[b+2]=seed+1;data[b+3]=(face+1)*(bare?-1:1);
  }
 }
 g.setAttribute('rooms',new THREE.BufferAttribute(data,4));
}
export function litHomes(original){
 const mat=original.clone();
 mat.customProgramCacheKey=()=> 'residential-026';
 mat.onBeforeCompile=s=>{
  s.uniforms.roomDensityScale=roomDensityScale;s.uniforms.homeLight=homeLight;s.uniforms.centralRetraction=centralRetraction;
  s.vertexShader='attribute vec4 rooms;varying vec4 flatRooms;varying vec3 homeWorld;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n homeWorld=position;flatRooms=rooms;');
  s.fragmentShader=`uniform float homeLight,centralRetraction,roomDensityScale;varying vec4 flatRooms;varying vec3 homeWorld;
  float randRoom(float n){return fract(sin(n*1.713)*4375.112);}
  `+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   if(flatRooms.w<0. && homeWorld.z>820. && homeWorld.z<4200. && homeWorld.x> -3450. && homeWorld.x<1600.){
    vec2 cell=fract(flatRooms.xy),q=abs(cell-.5),fw=max(fwidth(flatRooms.xy),vec2(.003));
    float variant=randRoom(floor(flatRooms.z+.5));
    vec3 plaster=mix(vec3(.89,.83,.72),vec3(.71,.77,.78),variant);
    vec2 frame=clamp((vec2(.32,.25)-q)/fw+.5,0.,1.);
    vec2 glass=clamp((vec2(.294,.226)-q)/fw+.5,0.,1.);
    float lintel=frame.x*frame.y,pane=glass.x*glass.y;
    float divider=1.-clamp((.012-q.x)/fw.x+.5,0.,1.);
    diffuseColor.rgb*=plaster;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.19,.19,.175),lintel*.85);
    diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.085,.135,.155),vec3(.22,.28,.29),cell.y),pane*divider*.94);
   }`).replace('#include <emissivemap_fragment>',`
  #include <emissivemap_fragment>
  if(homeLight>.001&&flatRooms.z>.5){
   vec2 uv=flatRooms.xy;
   float house=floor(flatRooms.z+.5),face=floor(abs(flatRooms.w)+.5);
   float block=randRoom(house);
   float floorId=face+floor(uv.y)*27.;
   float id=floorId+floor(uv.x)*83.;
   float pair=randRoom(floorId+floor(uv.x*.5)*83.);
   float r=randRoom(id+55.);
   float density=(.13+.34*block+.14*randRoom(floorId))*sqrt(roomDensityScale);
   float on=step(.14,block)*step(mix(r,pair,.43),density);
   vec2 extent=flatRooms.w<0.?vec2(.30,.235):vec2(.415,.46);
   vec2 fw=max(fwidth(uv),vec2(.001));
   vec2 q=abs(fract(uv)-.5);
   vec2 mask=clamp((extent-q)/fw+.5,0.,1.);
   mask=mix(mask,extent*2.,smoothstep(vec2(.45),vec2(1.),fw));
   float mullion=smoothstep(.008,.025,q.x);
   float pane=mask.x*mask.y*mix(mullion,1.,min(1.,fw.x*25.));
   float central=(1.-smoothstep(1035.,1095.,abs(homeWorld.x)))*(1.-smoothstep(792.,852.,abs(homeWorld.z)));
   float switchTime=.04+.5*randRoom(floorId+house);
   float reserve=step(.966,randRoom(id+house+17.));
   on*=1.-central*(1.-reserve)*smoothstep(switchTime,switchTime+.28,centralRetraction);
   float hue=randRoom(id+41.);
   vec3 bulb=hue<.14?vec3(.61,.82,1.):mix(vec3(1.,.25,.035),vec3(1.,.83,.52),hue);
   float start=.45*randRoom(id+87.);
   float gain=smoothstep(start,start+.5,homeLight)*(.62+1.58*randRoom(id+96.));
   totalEmissiveRadiance+=bulb*pane*gain*on*(1.+.6*smoothstep(.25,1.,max(fw.x,fw.y)));
  }`);
 };
 return mat;
}
