import * as T from 'three';

export const shoreLot=(x,z)=>z>820 && z<4200 && x>-3450 && x<1600;

// Split the original triangulated roof at its ridge. This keeps recesses and
// shared walls on the mapped footprint, including on concave buildings.
export function shoreRoofs(scene,g){
 const pos=g.attributes.position,groups=new Map(),parents=[],faces=[],floorAt=new Map();
 function root(i){while(parents[i]!==i){parents[i]=parents[parents[i]];i=parents[i]}return i}
 const key=p=>p.map(v=>Math.round(v*12)).join(',');
 for(let i=0;i<pos.count;i+=3){
  if(!shoreLot(pos.getX(i),pos.getZ(i)))continue;
  const pts=[0,1,2].map(j=>[pos.getX(i+j),pos.getY(i+j),pos.getZ(i+j)]);
  const [a,b,c]=pts,area=(b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2]);
  if(Math.abs(area)<.05){
   for(const [x,y,z] of pts){const k=Math.round(x*12)+','+Math.round(z*12);floorAt.set(k,Math.min(floorAt.get(k)??Infinity,y))}
  }
  if(area<.05)continue;
  const id=faces.length;parents.push(id);faces.push(pts);
  for(const p of pts){const k=key(p);if(groups.has(k))parents[root(id)]=root(groups.get(k));else groups.set(k,id)}
 }
 const lots=new Map();
 faces.forEach((f,i)=>{const k=root(i);if(!lots.has(k))lots.set(k,[]);lots.get(k).push(f)});
 const xyz=[],colors=[];
 function tri(a,b,c,tint){xyz.push(...a,...b,...c);for(let i=0;i<3;i++)colors.push(tint.r,tint.g,tint.b)}
 for(const fs of lots.values()){
  const edges=new Map();
  for(const f of fs)for(let i=0;i<3;i++){const a=f[i],b=f[(i+1)%3],k=[key(a),key(b)].sort().join('/');if(edges.has(k))edges.delete(k);else edges.set(k,[a,b])}
  if(!edges.size)continue;
  const border=[...edges.values()],length=([a,b])=>Math.hypot(b[0]-a[0],b[2]-a[2]);
  const axis=border.reduce((a,b)=>length(a)>length(b)?a:b),[a,b]=axis,L=length(axis);
  // Use the wall's actual foot elevation for a recessed-looking entry and canopy.
  if(L>4){
   const footing=p=>floorAt.get(Math.round(p[0]*12)+','+Math.round(p[2]*12));
   const ground=Math.max(footing(a)??-Infinity,footing(b)??-Infinity);
   if(Number.isFinite(ground)&&Math.min(a[1],b[1])-ground>2.9){
    const dx=(b[0]-a[0])/L,dz=(b[2]-a[2])/L,span=Math.min(2.1,L*.19);
    const point=(u,v,y)=>[(a[0]+b[0])/2+dx*u-dz*v,ground+y,(a[2]+b[2])/2+dz*u+dx*v];
    function quad(p,q,r,t,color){const col=new T.Color(color);tri(p,q,r,col);tri(p,r,t,col)}
    quad(point(-.67,.09,.08),point(.67,.09,.08),point(.67,.09,2.22),point(-.67,.09,2.22),0x4c4841);
    quad(point(-.49,.105,1.08),point(.49,.105,1.08),point(.49,.105,2.01),point(-.49,.105,2.01),0x667e83);
    quad(point(-span,0,2.68),point(span,0,2.68),point(span,.97,2.51),point(-span,.97,2.51),0x575e5a);
    quad(point(-span,.97,2.51),point(span,.97,2.51),point(span,.97,2.37),point(-span,.97,2.37),0x454a46);
   }
  }
  const coord=p=>((p[0]-a[0])*(a[2]-b[2])+(p[2]-a[2])*(b[0]-a[0]))/L;
  const us=border.flatMap(e=>e.map(coord)),lo=Math.min(...us),hi=Math.max(...us),mid=(lo+hi)/2;
  const seed=Math.abs(Math.round(a[0]*7+a[2]*13));
  const pitch=hi-lo<27&&L<45&&seed%6!==0?Math.min(.43,6/(hi-lo||1)):0;
  const palette=pitch?[0x48525b,0x666862,0x62584e,0x49545d,0x66504a]:[0x817e72,0x737b79,0x858175];
  const tint=new T.Color(palette[seed%palette.length]),end=tint.clone().multiplyScalar(.80);
  const up=p=>[p[0],p[1]+.32+pitch*((hi-lo)/2-Math.abs(coord(p)-mid)),p[2]];
  function divide(poly,sign){
   const out=[];
   for(let i=0;i<poly.length;i++){const p=poly[i],q=poly[(i+1)%poly.length],u=(coord(p)-mid)*sign,v=(coord(q)-mid)*sign;
    if(u>=0)out.push(p);if(u*v<0)out.push(p.map((n,j)=>n+(q[j]-n)*u/(u-v)));
   }return out;
  }
  for(const f of fs)for(const polygon of pitch?[divide(f,1),divide(f,-1)]:[f]){
   const top=polygon.map(up);for(let j=1;j<top.length-1;j++)tri(top[0],top[j],top[j+1],tint);
  }
  for(const [p,q] of border){
   const u=coord(p)-mid,v=coord(q)-mid,chain=[p];
   if(pitch&&u*v<0)chain.push(p.map((n,j)=>n+(q[j]-n)*u/(u-v)));chain.push(q);
   for(let j=1;j<chain.length;j++){const l=chain[j-1],r=chain[j];tri(l,r,up(r),end);tri(l,up(r),up(l),end)}
  }
 }
 if(!xyz.length)return;
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.computeVertexNormals();
 const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.94}));
 mesh.name='Shore_Roofscape';mesh.userData.lots=lots.size;mesh.receiveShadow=true;scene.add(mesh);
}
