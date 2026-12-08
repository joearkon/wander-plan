import * as T from 'three';
import {kit} from './city_life.mjs?v=043';
import {districtGround} from './commuter_district.mjs';
import {groundAt} from './lift.mjs?v=041';

export function schoolLane(scene,dem){
  const surfaces=[];
  scene.traverse(mesh=>{
    if(mesh.name==='StaticBatch_M_Chalk_Terrain')surfaces.push(mesh.geometry);
  });
  const sample=districtGround(surfaces);
  const ground=(x,z)=>sample(x,z)??groundAt(dem,x,z);
  const ends=[[1283,-716],[1253,-729],[1215,-744],[1204,-756],[1215,-765],[1256,-776],[1282,-787],[1278,-798],[1255,-808],[1210,-821],[1189,-834],[1193,-849],[1181,-863],[1161,-877],[1148,-884],[1148,-900]];
  const line=new T.CatmullRomCurve3(ends.map(([x,z])=>new T.Vector3(x,0,z)));
  const sections=line.getSpacedPoints(Math.ceil(line.getLength()/2)).map((p,i,list)=>{
    const d=list[Math.min(i+1,list.length-1)].clone().sub(list[Math.max(0,i-1)]).normalize();
    return {p,d};
  });
  const pos=[],colors=[];
  function at(p,d,s,h){
    const x=p.x+d.z*s,z=p.z-d.x*s;return [x,ground(x,z)+h,z];
  }
  for(let j=1;j<sections.length;j++){
    const a=sections[j-1],b=sections[j];
    const atJunction=[[1193,-849],[1148,-900]].some(([x,z])=>(b.p.x-x)**2+(b.p.z-z)**2<6.4**2);
    const curb=atJunction?0x565b5c:0xaaa99d;
    for(const [lo,hi,h,col] of [[-3.65,-1.8,.34,0x565b5c],[-1.8,0,.34,0x565b5c],[0,1.8,.34,0x565b5c],[1.8,3.65,.34,0x565b5c],[-5,-3.65,.36,curb],[3.65,5,.36,curb],...(!atJunction&&j%5<3?[[-.08,.08,.40,0xd2c8a5]]:[])]){
      const corners=[at(a.p,a.d,lo,h),at(a.p,a.d,hi,h),at(b.p,b.d,lo,h),at(b.p,b.d,hi,h)];
      const c=new T.Color(col);
      for(const idx of [0,2,1,1,2,3]){pos.push(...corners[idx]);colors.push(c.r,c.g,c.b);}
    }
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3));geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));geometry.computeVertexNormals();
  const road=new T.Mesh(geometry,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.96}));road.name='School approach lanes';road.receiveShadow=true;scene.add(road);
  const k=kit(),plots=[],walls=[0xac9d8b,0xb1aba1,0x9a8478,0xc1b5a4];
  for(let j=7;j<sections.length-7;j+=8)for(const side of [-1,1]){
    const {p,d}=sections[j],axis=new T.Vector3(d.z,0,-d.x),center=p.clone().addScaledVector(axis,side*10),w=6+(j%3),depth=6;
    if(sections.some(({p:q})=>q.distanceTo(center)<8.7)||plots.some(q=>q.distanceTo(center)<10))continue;
    const corners=[];
    for(const u of [-w/2,w/2])for(const v of [-depth/2,depth/2]){
      const c=center.clone().addScaledVector(axis,u).addScaledVector(d,v);corners.push(ground(c.x,c.z));
    }
    const base=Math.max(...corners)+.1,low=Math.min(...corners);if(base-low>4)continue;
    plots.push(center);const yaw=Math.atan2(d.x,d.z),floors=1+(j%3?1:0),H=floors*3;
    function part(u,v,y,width,height,length,color){
      const c=center.clone().addScaledVector(axis,u).addScaledVector(d,v);
      k.box(c.x,y,c.z,width,height,length,color,0,yaw);
    }
    part(0,0,(base+low)/2-.2,w,base-low+.4,depth,0x918e80);
    part(0,0,base+H/2,w,H,depth,walls[plots.length%4]);part(0,0,base+H+.15,w+.5,.38,depth+.55,0x555f64);
    for(let f=0;f<floors;f++)for(const v of [-1.7,0,1.7]){
      part(-side*(w/2+.04),v,base+f*3+1.65,.12,1.25,1.12,0x485960);
    }
    part(0,-depth/2-.03,base+1.5,w*.5,1.2,.14,0x63757b);
    if(j%3===0)part(-side*(w/2+.55),0,base+2.62,1.15,.25,depth*.91,0x984d45);
  }
  if(plots.length)k.mesh(scene).name='Hillside school street houses';
  return {ground,approach:[...sections.map(({p})=>p),...plots]};
}
