import * as T from 'three';
const footings=[];

// Seat all four corners of a rotated rectangular footing below the slope.
export function pierFoot(ground,x,z,width,depth,yaw=0){
 const cos=Math.cos(yaw),sin=Math.sin(yaw);
 let base=ground(x,z);
 for(const dx of [-width/2,width/2])for(const dz of [-depth/2,depth/2]){
  base=Math.min(base,ground(x+cos*dx+sin*dz,z-sin*dx+cos*dz));
 }
 footings.push({x,z,width,depth,yaw,base:base-.35});
 return base-.35;
}

// District grading deforms both axes of a pier footprint. Extend its existing
// shaft only when at least one of its final world-space corners is exposed.
export function finishPierFootings(scene,height,transform=p=>p){
 const vertices=[];
 for(const {x,z,width,depth,yaw,base} of footings.splice(0)){
  const cos=Math.cos(yaw),sin=Math.sin(yaw);
  const corners=[[-1,-1],[-1,1],[1,1],[1,-1]].map(([a,b])=>{
   const dx=a*width/2,dz=b*depth/2;
   return transform([x+cos*dx+sin*dz,base,z-sin*dx+cos*dz]);
  });
  const heights=corners.map(([X,,Z])=>height(X,Z));
  if(heights.some(h=>h===undefined)||heights.every((h,i)=>corners[i][1]<=h))continue;
  const bottom=Math.min(...heights,...corners.map(p=>p[1]))-.35;
  const feet=corners.map(([X,,Z])=>[X,bottom,Z]);
  for(let i=0;i<4;i++){
   const j=(i+1)%4;
   vertices.push(...corners[i],...feet[i],...feet[j],...corners[i],...feet[j],...corners[j]);
  }
 }
 if(!vertices.length)return;
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.computeVertexNormals();
 const mesh=new T.Mesh(g,new T.MeshStandardMaterial({color:0x92938a,roughness:.93,side:T.DoubleSide}));
 mesh.name='Rail pier foundations';mesh.receiveShadow=true;scene.add(mesh);
}

