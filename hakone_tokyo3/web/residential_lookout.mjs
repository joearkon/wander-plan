import * as T from 'three';
import {kit} from './city_life.mjs?v=043';

// Inferred lower lookout in the open shoulder between residential districts.
export function residentialLookout(scene,terrainMaterial,parkSurface){
  const x=1315,z=-69;
  const ground=parkSurface;
  const level=ground(x,z)+2;

  const mesh=(vertices,indices,color)=>{
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    g.setIndex(indices);g.computeVertexNormals();
    const m=new T.Mesh(g,new T.MeshStandardMaterial({color,roughness:.96,side:T.DoubleSide}));
    m.receiveShadow=true;scene.add(m);return m;
  };
  const v=[],idx=[],n=56;
  for(let j=0;j<=8;j++)for(let i=0;i<n;i++){
    const a=i*2*Math.PI/n,f=j/8;
    const r=1+.08*Math.sin(3*a)+.06*Math.sin(5*a+.7);
    const X=x+Math.cos(a)*r*(14+12*f),Z=z+Math.sin(a)*r*(11+9*f);
    const ht=T.MathUtils.lerp(level-.45,ground(X,Z)-1.4,T.MathUtils.smoothstep(f,0,1));
    v.push(X,ht,Z);
    if(j){const A=(j-1)*n+i,B=(j-1)*n+(i+1)%n;idx.push(A,B,A+n,B,B+n,A+n);}
  }
  const cap=v.length/3;v.push(x,level-.45,z);
  for(let i=0;i<n;i++)idx.push(cap,i,(i+1)%n);
  const slope=mesh(v,idx,0x768555);
  if(terrainMaterial){
    slope.material.dispose();slope.material=terrainMaterial.clone();
    slope.material.side=T.DoubleSide;
    slope.material.onBeforeCompile=terrainMaterial.onBeforeCompile;
    slope.material.customProgramCacheKey=terrainMaterial.customProgramCacheKey;
  }
  const k=kit();
  k.box(x,level-.52,z,29,1.2,22,0x8a8376);
  for(let i=-12;i<=12;i+=3){
    k.box(x+i,level+ .72,z-10.6,.11,1.35,.11,0x4e514b);
    k.box(x+i,level+ .72,z+10.6,.11,1.35,.11,0x4e514b);
  }
  for(const s of [-1,1])k.box(x,level+1.38,z+s*10.6,26.5,.13,.16,0x655e51);
  for(let i=-10;i<=10;i+=2)k.box(x-14,level+.72,z+i,.12,1.35,.12,0x4e514b);
  k.box(x-14,level+1.38,z,.16,.14,21.4,0x655e51);
  for(const side of [-1,1]){
    k.box(x-6,level+.54,z+side*6,1.1,.15,3.8,0x805e45);
    for(const q of [-1,1])k.box(x-6,level+.3,z+side*6+q*1.4,.65,.5,.22,0x5d6060);
  }
  k.mesh(scene);
  // Approach from the bend in the residential road, using the gap between lots.
  const path=new T.CatmullRomCurve3([[1374,-81],[1358,-89],[1345,-95],[1325,-101],[1339,-86],[1340,-75],[1329,-69]].map(([a,b])=>new T.Vector3(a,0,b)));
  const verts=[],ix=[];
  for(let i=0;i<=64;i++){
    const t=i/64,p=path.getPointAt(t),d=path.getTangentAt(t);
    for(const s of [-1,1]){
      const X=p.x+s*1.65*d.z,Z=p.z-s*1.65*d.x;
      const a=Math.atan2((Z-z)/28,(X-x)/40),r=1+.08*Math.sin(3*a)+.06*Math.sin(5*a+.7);
      const f=Math.max(0,Math.min(1,(Math.hypot((X-x)/40,(Z-z)/28)/r-.36)/.64));
      const Y=Math.max(ground(X,Z)+.35,T.MathUtils.lerp(level+.09,ground(X,Z)+.35,T.MathUtils.smoothstep(f,0,1)));
      verts.push(X,Y,Z);
    }
    if(i){const j=i*2;ix.push(j-2,j,j-1,j,j+1,j-1);}
  }
  mesh(verts,ix,0xad9d84);
}
