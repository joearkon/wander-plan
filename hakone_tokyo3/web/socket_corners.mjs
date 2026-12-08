import * as T from 'three';
import {cutWells} from './junction_ground.mjs';

// Change only the two vertices of each socket facing the illustrated junction.
export function fitSocketCorners(city,towers){
 const hub=152,radius=51.35,roadHalf=11;
 const frame=new T.Object3D();frame.position.set(-100,650,-80);
 frame.rotation.y=towers[0].angle;frame.updateMatrixWorld();
 const inv=frame.matrixWorld.clone().invert(),v=new T.Vector3();
 const sockets=towers.filter(t=>['E','F','G'].includes(t.label)).map(t=>{
  const center=new T.Vector3(t.x,t.base,-t.y).applyMatrix4(inv);
  const w=t.openingW/2,d=t.openingD/2,c=t.chamfer;
  const ring=[[-w+c,-d],[w-c,-d],[w,-d+c],[w,d-c],[w-c,d],[-w+c,d],[-w,d-c],[-w,-d+c]];
  const sx=Math.sign(hub-center.x),sz=Math.sign(hub-center.z);
  const next=ring.map(([x,z])=>{
   if(Math.sign(x)!==sx||Math.sign(z)!==sz){
    const shiftX=hub-center.x-sx*roadHalf-sx*w,shiftZ=hub-center.z-sz*roadHalf-sz*d;
    return [x+(Math.sign(x)===sx?shiftX:0),z+(Math.sign(z)===sz?shiftZ:0)];
   }
   const side=Math.abs(x)===w;
   return [hub-center.x-sx*(side?roadHalf:radius-roadHalf),hub-center.z-sz*(side?radius-roadHalf:roadHalf)];
  });
  t.socketRing=next;
  return {t,center,ring,next};
 });
 // Barycentric interpolation maps the deck, collar and armor to the same mouth.
 function transform(p,s){
  const x=p.x-s.center.x,z=p.z-s.center.z;
  for(let i=0;i<8;i++){
   const j=(i+1)%8,[ax,az]=s.ring[i],[bx,bz]=s.ring[j],det=ax*bz-az*bx;
   const a=(x*bz-z*bx)/det,b=(ax*z-az*x)/det;
   if(a<-.00001||b<-.00001)continue;
   p.x+=a*(s.next[i][0]-ax)+b*(s.next[j][0]-bx);
   p.z+=a*(s.next[i][1]-az)+b*(s.next[j][1]-bz);return;
  }
 }
 function warp(mesh,pick){
  const g=mesh.geometry,pos=g.attributes.position;
  const m=inv.clone().multiply(mesh.matrixWorld),back=m.clone().invert();
  for(let i=0;i<pos.count;i++){
   v.fromBufferAttribute(pos,i).applyMatrix4(m);
   const s=pick(v,i);if(!s)continue;
   transform(v,s);v.applyMatrix4(back);pos.setXYZ(i,v.x,v.y,v.z);
  }
  pos.needsUpdate=true;g.computeBoundingSphere();g.computeBoundingBox();
 }
 for(const s of sockets){
  const body=city.getObjectByName('SM_Lift_Tower_'+String(s.t.id).padStart(2,'0'));
  warp(body,p=>Math.abs(p.y-.18)<.012||Math.abs(p.y+.85)<.012?s:null);
 }
 for(const {t,next} of sockets)for(const side of [-1,1]){
  const suffix=side<0?'L':'R';
  const leaf=city.getObjectByName('SM_Hatch_'+String(t.id).padStart(2,'0')+'_'+suffix);
  // Tessellate the rounded returns before cutting the ten parallel leaves.
  const contour=[];
  for(let i=0;i<8;i++){
   const a=new T.Vector2(...next[i]),prev=new T.Vector2(...next[(i+7)%8]),end=new T.Vector2(...next[(i+1)%8]);
   const start=prev.sub(a).normalize().multiplyScalar(1.75).add(a);
   end.sub(a).normalize().multiplyScalar(1.75).add(a);
   for(let j=0;j<=4;j++)contour.push(new T.QuadraticBezierCurve(start,a,end).getPoint(j/4).toArray());
  }
  const width=2*Math.max(...contour.map(([x])=>side*x));
  leaf.userData.armorWidth=width;
  const positions=[];
  function clip(poly,limit,sign){
   const out=[];
   for(let i=0;i<poly.length;i++){
    const a=poly[i],b=poly[(i+1)%poly.length],da=(a[0]-limit)*sign,db=(b[0]-limit)*sign;
    if(da>=0)out.push(a);
    if((da>=0)!==(db>=0))out.push([limit,a[1]+(b[1]-a[1])*da/(da-db)]);
   }
   return out;
  }
  for(let k=0;k<10;k++){
   const bounds=[side*(k*width/20+.035),side*((k+1)*width/20-.035)].sort((a,b)=>a-b);
   const poly=clip(clip(contour,bounds[0],1),bounds[1],-1);
   const vertex=(i,y)=>[poly[i][0],y,poly[i][1]],top=-.32,base=-.68;
   for(let i=1;i+1<poly.length;i++){
    positions.push(...vertex(0,top),...vertex(i+1,top),...vertex(i,top),...vertex(0,base),...vertex(i,base),...vertex(i+1,base));
   }
   for(let i=0;i<poly.length;i++){
    const j=(i+1)%poly.length;
    positions.push(...vertex(i,top),...vertex(j,top),...vertex(i,base),...vertex(i,base),...vertex(j,top),...vertex(j,base));
   }
  }
  const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));geometry.computeVertexNormals();leaf.geometry=geometry;
 }
 // Wall and collar primitives from different wells share a mesh. Each face
 // belongs to the well whose original boundary passes closest to its centroid.
 for(const name of ['SM_Real_Open_Vault_Walls','SM_Vault_Concrete_Collars']){
  const mesh=city.getObjectByName(name);
  if(mesh.geometry.index)mesh.geometry=mesh.geometry.toNonIndexed();
  const pos=mesh.geometry.attributes.position,m=inv.clone().multiply(mesh.matrixWorld);
  const owners=new Array(pos.count/3),corners=[new T.Vector3(),new T.Vector3(),new T.Vector3()];
  for(let i=0;i<pos.count;i+=3){
   const p=new T.Vector3();corners.forEach((c,j)=>p.add(c.fromBufferAttribute(pos,i+j).applyMatrix4(m)));p.divideScalar(3);
   if(Math.hypot(p.x-hub,p.z-hub)>360)continue;
   let best=Infinity;
   for(const s of sockets){
    const x=p.x-s.center.x,z=p.z-s.center.z,w=s.t.openingW/2,d=s.t.openingD/2;
    if(Math.abs(x)>w+21||Math.abs(z)>d+21)continue;
    const distance=Math.hypot(x/w,z/d);
    if(distance<best){best=distance;owners[i/3]=s;}
   }
  }
  if(name==='SM_Real_Open_Vault_Walls'){
   // Ground covers the outside of the pocket. Its old horizontal soffit
   // overhangs the resized armor if carried across the enlarged corners.
   const keep=[];
   for(let i=0;i<pos.count;i+=3){
    const lid=owners[i/3]&&[0,1,2].every(j=>Math.abs(v.fromBufferAttribute(pos,i+j).applyMatrix4(m).y+.12)<.025);
    if(!lid)keep.push(i,i+1,i+2);
   }
   mesh.geometry.setIndex(keep);
  }
  warp(mesh,(_,i)=>owners[Math.floor(i/3)]);
 }
 const mouths=sockets.map(({center,next,t})=>({
  x:center.x,z:center.z,bound:Math.max(t.openingW,t.openingD)/2+30,
  planes:next.map(([x,z],i)=>{
   const [u,v]=next[(i+1)%8],a=v-z,b=x-u;
   return [a,b,a*(x+center.x)+b*(z+center.z)];
  })
 }));
 for(const name of ['SM_Engineered_Ground_With_Actual_Vault_Openings','SM_GSI_Hakone_Terrain']){
  cutWells(city.getObjectByName(name),inv,mouths);
 }
}
