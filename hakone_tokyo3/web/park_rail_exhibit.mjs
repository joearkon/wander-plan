import {applyDisplayMesh} from './display_mesh.mjs';
import * as T from 'three';
import {kit} from './city_life.mjs?v=043';

// Static park diorama. The open end of the siding is local +Z.
export function parkRailExhibit(parent,x,y,z){
 const root=new T.Group();root.name='04 · 山腹轨道炮展台';root.position.set(x,y,z);root.rotation.y=-.9;parent.add(root);
 const k=kit(),b=k.box,iron=0x3f4244,edge=0x646768,dark=0x25292b,cement=0xb6ad9a;
 // Portal with splayed shoulders, recessed lining and a dark end wall.
 for(const s of [-1,1]){
  b(s*3.05,2.53,-4.7,.65,5.06,3.5,cement);
  b(s*2.64,4.95,-4.7,.65,1.5,3.5,cement,0,0,s*-.59);
  b(s*2.70,2.14,-4.85,.08,4.28,3.15,0x575652);
 }
 b(0,5.58,-4.7,5.55,.78,3.5,cement);
 b(0,2.72,-6.38,5.6,5.45,.16,0x212323);
 for(let j=0;j<30;j++)b(0,.08,-6+j*.43,3.75,.16,.23,0x726b5f);
 for(const s of [-1,1])b(s*1.22,.19,0,.14,.18,13.35,edge);
 // The shallow forward deck exposes the separate wheel groups below the walkway.
 for(const s of [-1,1]){
  for(const center of [-3.75,-1.15,1.8,4.52]){
   b(s*1.16,.69,center,.28,.42,1.96,dark);
   for(const d of [-.67,0,.67]){
    k.wheel(s*1.22,.61,center+d,.33,.24,iron);
    k.wheel(s*1.36,.61,center+d,.15,.055,edge);
   }
  }
  b(s*1.24,1.04,.2,.55,.32,10.45,iron);
  b(s*1.68,1.37,.24,.42,.15,10.2,edge);
 }
 b(0,1.28,.15,3.04,.38,10.62,iron);
 b(0,1.85,-1.1,2.72,.84,7.85,iron);
 for(const s of [-1,1]){
  b(s*.9,2.38,-.58,.51,.28,6.7,edge);
  b(s*.82,1.87,4.25,.96,.83,1.45,iron);
 }
 function railing(side,floor,start,end,offset){
  for(const h of [.42,.78])b(side*offset,floor+h,(start+end)/2,.045,.045,end-start,edge);
  const spans=Math.ceil((end-start)/.92);
  for(let i=0;i<=spans;i++)b(side*offset,floor+.4,start+(end-start)*i/spans,.055,.8,.055,edge);
 }
 for(const s of [-1,1]){
  railing(s,1.46,-4.8,5.3,1.84);
  b(s*1.29,3.04,-2.08,.55,.14,4.7,edge);
  railing(s,3.11,-4.4,.24,1.53);
  k.wheel(s*.92,3.08,-1.42,.86,.31,iron);
  for(let j=0;j<7;j++)b(s*1.38,1.65+j*.18,-.09,.2,.055,.51,edge);
 }
 const pivot=new T.Group();pivot.position.set(0,3.10,-1.43);pivot.rotation.x=-.64;root.add(pivot);
 function sleeve(start,end,r1,r2,color){
  const g=new T.CylinderGeometry(r2,r1,end-start,24).rotateX(Math.PI/2);
  const m=new T.Mesh(g,new T.MeshStandardMaterial({color,roughness:.82}));
  m.position.z=(start+end)/2;pivot.add(m);
 }
 sleeve(-1.65,1.65,.78,.69,iron);sleeve(1.65,4.4,.60,.49,iron);
 sleeve(4.4,8.7,.49,.34,iron);sleeve(8.69,8.77,.34,.34,edge);sleeve(8.77,8.78,.265,.265,dark);
 for(const t of [.65,1.64,4.38])sleeve(t,t+.12,t<2?.73:.51,t<2?.73:.51,edge);
 const trim=kit();for(const s of [-1,1])trim.box(s*.68,.14,.72,.22,.24,3.38,dark);
 trim.mesh(pivot);applyDisplayMesh(k.mesh(root),'RailDeck');
}
