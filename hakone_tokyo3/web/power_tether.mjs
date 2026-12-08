import * as T from 'three';
import {kit} from './city_life.mjs?v=043';

const V=(x,y,z)=>new T.Vector3(x,y,z);
const jacket=new T.MeshStandardMaterial({color:0x70392f,roughness:.57});
const ivory=new T.MeshStandardMaterial({color:0xd6d5c7,roughness:.53});
const graphite=new T.MeshStandardMaterial({color:0x393f44,roughness:.62});
const copper=new T.MeshStandardMaterial({color:0xa76b42,metalness:.45,roughness:.48});

function sleeve(parent,a,b,r1,r2,material){
 const axis=b.clone().sub(a);
 const m=new T.Mesh(new T.CylinderGeometry(r2,r1,axis.length(),14),material);
 m.position.copy(a).lerp(b,.5);m.quaternion.setFromUnitVectors(V(0,1,0),axis.normalize());parent.add(m);
}

function powerCabinet(parent,x,z){
 const shed=new T.Group();shed.name='NERV_Power_Store';shed.position.set(x,0,z);parent.add(shed);
 const k=kit(),box=k.box;
 box(0,.26,0,11.7,.52,6.6,0x666963);
 box(0,2.91,0,10.8,4.8,5.9,0xabb0a3);
 box(0,5.41,0,11.15,.24,6.2,0x535e5e);
 box(-2.8,2.48,2.99,3.65,3.9,.14,0x535c59);
 for(let j=0;j<8;j++)box(-2.8,1.12+j*.36,3.10,3.28,.11,.18,0x808b82);
 box(3.65,1.65,3.07,1.85,2.0,.34,0x43494a);
 box(-2.4,5.69,0,3.7,.45,2.6,0x75817d);
 for(let j=0;j<6;j++)box(-3.73+j*.53,5.94,0,.14,.08,2.2,0x444e50);
 k.mesh(shed);
 const c=document.createElement('canvas');c.width=512;c.height=144;
 const g=c.getContext('2d');g.fillStyle='#303b3b';g.fillRect(0,0,512,144);
 g.fillStyle='#ed7758';g.font='bold 82px sans-serif';g.fillText('NERV',18,87);
 g.fillStyle='#e1dfc9';g.font='bold 28px monospace';g.fillText('POWER SUPPLY',270,80);
 g.fillStyle='#ba9363';g.fillRect(18,110,473,6);
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
 const label=new T.Mesh(new T.PlaneGeometry(5.6,1.58),new T.MeshStandardMaterial({map,roughness:.9}));
 label.position.set(1.9,4.03,2.97);shed.add(label);
 sleeve(shed,V(3.65,1.65,3.17),V(3.65,1.65,3.72),.56,.44,graphite);
 return V(x+3.65,1.65,z+3.72);
}

export function powerTether(parent,unit,school=false){
 // Follow the actual GLB node, including the school stage's baked ground offset.
 const skin=unit.getObjectByProperty('isMesh',true),mount=new T.Group();
 mount.quaternion.copy(skin.quaternion).invert();mount.scale.set(1/skin.scale.x,1/skin.scale.y,1/skin.scale.z);
 mount.position.set(0,5.8/skin.scale.y,0);skin.add(mount);
 sleeve(mount,V(0,36,-3.95),V(0,36,-5.30),1.72,1.67,graphite);
 sleeve(mount,V(0,36,-5.18),V(0,35.68,-6.36),1.53,1.28,ivory);
 sleeve(mount,V(0,35.76,-6.25),V(0,33.44,-7.07),1.30,.83,ivory);
 sleeve(mount,V(0,33.55,-7.03),V(0,32.91,-7.23),.85,.74,copper);
 sleeve(mount,V(0,33,-7.20),V(0,32.38,-7.32),.72,.55,graphite);
 const plug=V(0,32.38,-7.32);
 const outlet=school?powerCabinet(parent,-11,-28):powerCabinet(parent,-17,-34);
 const guide=school?V(-16.8,3.5,-14):V(0,1.12,-25.2);
 const line=school?[guide,V(-16.8,1.1,-18),V(-13,.75,-23),outlet]:
  [guide,V(-2,.84,-27),V(-8,.83,-28.4),V(outlet.x+1,.89,outlet.z+1.8),outlet];
 const fixed=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(line),32,.43,10,false),jacket);parent.add(fixed);
 const roller=kit();roller.box(guide.x,guide.y-.55,guide.z,2.5,.45,2.25,0x646b67);
 roller.wheel(guide.x,guide.y-.22,guide.z,.49,1.65,0x454a4b);roller.mesh(parent);
 const cable=new T.Mesh(new T.BufferGeometry(),jacket);cable.name='Unit01_Umbilical';parent.add(cable);
 const start=new T.Vector3(),previous=new T.Vector3(Infinity,0,0);
 return active=>{
  cable.visible=active;if(!active)return;
  parent.worldToLocal(mount.localToWorld(start.copy(plug)));
  if(start.distanceToSquared(previous)<.000001)return;
  previous.copy(start);
  const drop=Math.max(1.4,start.y-guide.y);
  const a=start.clone().add(V(0,-Math.min(13,drop*.65),-2.1));
  const b=guide.clone().add(school?V(0,.12,7):V(1.7,-.2,3));
  const path=new T.CubicBezierCurve3(start.clone(),a,b,guide);
  cable.geometry.dispose();cable.geometry=new T.TubeGeometry(path,40,school?.33:.43,10,false);
 };
}
