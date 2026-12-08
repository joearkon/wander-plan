import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// Aircraft-local +Z is the nose. Each short wing carries a pivoted outer nacelle.
const shell=0xa6a69d,light=0xc6c6ba,steel=0x737979,trim=0x593e40,dark=0x292e33,amber=0xc58a43;
function builder(){
 const pieces=[];
 function add(geo,tint){
  const g=geo.index?geo.toNonIndexed():geo;g.deleteAttribute('uv');g.computeVertexNormals();
  const col=new T.Color(tint),rgb=new Float32Array(g.attributes.position.count*3);
  for(let i=0;i<rgb.length;i+=3)col.toArray(rgb,i);
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));pieces.push(g);
 }
 function box(x,y,z,w,h,d,c,rx=0){add(new T.BoxGeometry(w,h,d).rotateX(rx).translate(x,y,z),c);}
 function quad(a,b,c,d,tint){
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute([...a,...b,...c,...a,...c,...d],3));add(geo,tint);
 }
 function loft(rows,tint){
  // Chamfered fuselage stations [z, half beam, bottom, top].
  const rings=rows.map(([z,w,y,h])=>[[-w*.66,y,z],[w*.66,y,z],[w,y+(h-y)*.21,z],[w,h-(h-y)*.23,z],[w*.65,h,z],[-w*.65,h,z],[-w,h-(h-y)*.23,z],[-w,y+(h-y)*.21,z]]);
  for(let j=1;j<rings.length;j++)for(let i=0;i<8;i++){
   const k=(i+1)%8;quad(rings[j-1][i],rings[j-1][k],rings[j][k],rings[j][i],tint);
  }
  for(const r of [rings[0],rings.at(-1)])for(let i=1;i<7;i++)quad(r[0],r[i],r[i+1],r[0],tint);
 }
 function wheel(x,y,z,r,w,c){add(new T.CylinderGeometry(r,r,w,14).rotateZ(Math.PI/2).translate(x,y,z),c);}
 function finish(){const g=mergeGeometries(pieces);pieces.forEach(p=>p.dispose());return new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.66,side:T.DoubleSide}));}
 return {box,quad,loft,wheel,finish,add};
}
let template;
function build(){
 const b=builder(),gear=builder(),engine=builder();
 b.loft([[-4.85,.36,1.65,2.52],[-3.7,.5,1.47,2.76],[-1.65,.71,1.12,3.12],[.55,.98,.84,3.19],[2.5,.97,.86,3.12],[3.62,.75,1,2.88],[4.12,.53,1.09,2.42]],shell);
 // Separate upper flight deck and lower glazed chin with dark framing.
 for(const [y,h,z,w] of [[2.72,.74,3.05,.82],[1.05,.62,3.6,.62]]){
  b.loft([[z-.93,w*.82,y,y+h],[z+.44,w,y+.03,y+h*.93],[z+1.02,w*.70,y+.09,y+h*.45]],dark);
  for(const s of [-1,1]){
   // Inset panes follow the sloping canopy roof and the flat side below its bevel.
   b.quad([s*w*.055,y+h*.91+.035,z+.48],[s*w*.60,y+h*.91+.035,z+.48],[s*w*.44,y+h*.48+.035,z+.98],[s*w*.055,y+h*.48+.035,z+.98],amber);
   for(const [back,front] of [[-.81,-.33],[-.26,.30]]){
    const half=t=>w*(.82+.18*(t+.93)/1.37);
    b.quad([s*(half(back)+.025),y+h*.29,z+back],[s*(half(front)+.025),y+h*.29,z+front],[s*(half(front)+.025),y+h*.67,z+front],[s*(half(back)+.025),y+h*.67,z+back],amber);
    b.quad([s*.08*w,y+h+.02,z+back],[s*.48*w,y+h+.02,z+back],[s*.48*w,y+h+.02,z+front],[s*.08*w,y+h+.02,z+front],0xad763a);
   }
  }
 }
 for(const s of [-1,1]){
  b.quad([s*.68,2.24,1.06],[s*3.62,2.11,.31],[s*3.62,2.11,-1.35],[s*.68,2.24,-1.88],steel);
  b.box(s*2.1,2.17,-.16,2.86,.25,1.38,shell);
  b.box(s*2.12,2.29,.46,2.88,.065,.14,trim);
  b.wheel(s*3.05,2.38,-.45,.51,.42,dark);
  b.wheel(s*3.13,2.38,-.45,.40,.36,steel);
  b.quad([s*.38,2.42,-3.34],[s*1.58,2.52,-3.94],[s*1.43,2.52,-4.28],[s*.38,2.42,-3.92],shell);
  b.box(s*.68,2.49,-3.68,.46,.055,.1,trim);
  for(const z of [1.12,1.89])b.wheel(s*.977,2.22,z,.29,.075,steel);
  b.box(s*.74,1.14,.62,.68,.39,2.74,steel);
  b.box(s*.62,2.1,-3.25,.82,.14,1.23,shell);
  gear.box(s*.97,.81,.18,.13,.91,.16,steel,-.17);
  for(const z of [-.18,.42])gear.wheel(s*1.05,.30,z,.30,.28,dark);
 }
 gear.box(0,.72,3.12,.11,.74,.16,steel);gear.wheel(0,.226,3.15,.226,.26,dark);
 b.box(0,3.09,-.05,.54,.18,1.6,light);
 for(let i=0;i<6;i++)b.box(0,3.19,-.66+i*.19,.41,.035,.075,dark);
 b.loft([[-4.72,.14,2.40,3.42],[-4.07,.21,2.55,3.76],[-3.37,.23,2.51,2.91]],shell);
 // The forward lip and stepped dark intake turn with the striped housing.
 engine.loft([[-2.16,.60,-.46,.61],[-1.46,.82,-.56,.79],[.58,.86,-.65,.76],[1.88,.64,-.41,.71],[2.4,.36,-.13,.57]],shell);
 engine.loft([[-.61,.854,-.60,.79],[-.42,.865,-.61,.79]],trim);
 engine.box(0,.756,1.03,.76,.055,.91,dark,.035);
 for(const s of [-1,1]){
  engine.quad([s*.865,.03,.62],[s*.71,.08,1.69],[s*.71,.47,1.69],[s*.865,.45,.62],dark);
  for(let i=0;i<4;i++)engine.box(s*.846,.07,-.98+i*.15,.024,.24,.055,dark);
  engine.box(s*.42,.02,-2.11,.64,.70,.49,dark);
  engine.box(s*.42,.02,-2.365,.43,.48,.035,steel);
  engine.box(s*.42,.02,-2.39,.34,.36,.04,0x302f30);
  for(let vane=-1;vane<=1;vane++)engine.box(s*.42,.02+vane*.1,-2.415,.30,.025,.025,steel);
 }
 const flame=builder();
 flame.loft([[-2.37,.20,-.13,.17],[-2.55,.18,-.11,.15],[-3.05,.028,-.016,.04]],0xffbd54);
 const core=flame.finish();core.material.dispose();
 core.material=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
 const exhaust=new T.Group();
 for(const side of [-1,1]){const tip=core.clone();tip.position.x=side*.42;exhaust.add(tip);}
 const body=b.finish();
 const canvas=document.createElement('canvas');canvas.width=384;canvas.height=64;
 const ctx=canvas.getContext('2d');ctx.fillStyle='#403c39';ctx.font='bold 36px Arial';ctx.fillText('UN · 0757',8,46);
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;
 const markings=new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false});
 for(const side of [-1,1]){
  const mark=new T.Mesh(new T.PlaneGeometry(1.52,.26),markings);
  mark.rotation.y=side*Math.PI/2;mark.position.set(side*.987,2.66,1.58);body.add(mark);
 }
 return {body,gear:gear.finish(),engine:engine.finish(),exhaust};
}
export function scenicVTOL(parked,index=0){
 template??=build();
 const body=template.body.clone(),pivots=[];
 body.name=parked?'Parked headquarters VTOL':'Airborne headquarters VTOL';
 const colors=[0xe4b85a,0x6296ad];
 const band=new T.Mesh(new T.BoxGeometry(.56,.07,.42),new T.MeshStandardMaterial({color:colors[Math.floor(index/3)%2]}));
 band.position.set(0,3.20,.55);body.add(band);
 for(const side of [-1,1]){
  const light=new T.Mesh(new T.SphereGeometry(.10,8,6),new T.MeshBasicMaterial({color:side<0?0xf36053:0x74d5bc}));
  light.position.set(side*3.08,2.56,.31);body.add(light);
 }
 if(parked)body.add(template.gear.clone());
 for(const s of [-1,1]){
  const pivot=new T.Group();pivot.position.set(s*3.52,2.38,-.45);body.add(pivot);
  pivot.add(template.engine.clone());if(!parked)pivot.add(template.exhaust.clone());
  pivots.push(pivot);
 }
 function tilt(vertical){for(const p of pivots)p.rotation.x=-vertical*Math.PI*.475;}
 tilt(parked?1:0);
 return {body,tilt};
}
