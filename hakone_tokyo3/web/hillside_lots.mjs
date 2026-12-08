import {mountWoodland} from './woodland_forms.mjs';
import {railVerge} from './city_rail.mjs';
import {schoolPoint} from './school_grade.mjs';
import {hillsideCottages} from './hillside_cottages.mjs';
import * as T from 'three';

// The GLB batches wall, roof and glazing by material. Recover complete lots from
// the vertical body faces before grading so those independent batches stay aligned.
const body = /^SM_(02_Inferred_Infill|Estate_Homes_|Inferred_Frontage_Houses|OSM_Context_Footprints)/;
const parts = /^SM_(02_Inferred_Infill|Estate_|Inferred_Frontage_Houses|OSM_Context_Footprints|Frontage_Windows|Suburban_Roofs)/;
const key = (x,z) => Math.floor(x/24)+','+Math.floor(z/24);
function segmentDistance(x,z,a,b){
  const dx=b.x-a.x,dz=b.z-a.z;
  const t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz)));
  return (a.x+t*dx-x)**2+(a.z+t*dz-z)**2;
}
function distance(lot,x,z){
  let inside=false,nearest=Infinity;
  for(const [a,b] of lot.edges){
    if((a.z>z)!==(b.z>z)&&x<(b.x-a.x)*(z-a.z)/(b.z-a.z)+a.x)inside=!inside;
    nearest=Math.min(nearest,segmentDistance(x,z,a,b));
  }
  return inside?0:nearest;
}
export function hillsideLots(city,rise,remove,ground){
  const forest=new Map(),tree=new T.Object3D();
  const cottages=hillsideCottages(city.parent,ground);
  const bins=new Map(),vs=[new T.Vector3(),new T.Vector3(),new T.Vector3()];
  city.traverse(o=>{
    if(!o.isMesh||!body.test(o.name))return;
    const {index,attributes:{position:p}}=o.geometry;
    const nodes=new Map(),edges=new Map();
    function node(v){
      const id=Math.round(v.x*20)+','+Math.round(v.z*20);
      if(!nodes.has(id))nodes.set(id,{id,x:v.x,z:v.z,bottom:v.y,links:new Set()});
      const n=nodes.get(id);n.bottom=Math.min(n.bottom,v.y);return n;
    }
    for(let i=0;i<(index?.count??p.count);i+=3){
      for(let j=0;j<3;j++)vs[j].fromBufferAttribute(p,index?index.getX(i+j):i+j).applyMatrix4(o.matrixWorld);
      const [a,b,c]=vs;
      if(Math.max(a.y,b.y,c.y)-Math.min(a.y,b.y,c.y)<2.6)continue;
      const corners=[...new Set(vs.map(node))];
      if(corners.length!==2)continue;
      const [u,v]=corners,id=[u.id,v.id].sort().join('/');
      edges.set(id,[u,v]);u.links.add(v);v.links.add(u);
    }
    const seen=new Set();
    for(const start of nodes.values()){
      if(seen.has(start)||!start.links.size)continue;
      const corners=[],stack=[start],boundary=new Set();
      while(stack.length){
        const u=stack.pop();if(seen.has(u))continue;
        seen.add(u);corners.push(u);
        for(const v of u.links){boundary.add(edges.get([u.id,v.id].sort().join('/')));if(!seen.has(v))stack.push(v);}
      }
      if(corners.length<3||corners.some(c=>c.links.size!==2))continue;
      const xs=corners.map(c=>c.x),zs=corners.map(c=>c.z);
      const x0=Math.min(...xs),x1=Math.max(...xs),z0=Math.min(...zs),z1=Math.max(...zs);
      const x=(x0+x1)/2,z=(z0+z1)/2,r=Math.hypot(x1-x0,z1-z0)/2;
      const local=x>=650&&x<=1940&&z>=-1700&&z<=465;
      const [rx,,rz]=schoolPoint([x,0,z]);
      const overlapsRail=railVerge(rx,rz,r+1);
      const heights=corners.map(c=>ground(c.x,c.z));
      const slope=Math.hypot(ground(x+6,z)-ground(x-6,z),ground(x,z+6)-ground(x,z-6))/12;
      const steep=slope>.22 && Math.max(...heights)-Math.min(...heights)>2.2;
      if(!local&&!overlapsRail&&!steep)continue;
      const shifts=corners.map(c=>local?rise(c.x,c.z):0);
      const lot={edges:[...boundary],shift:Math.max(...shifts),base:Math.min(...corners.map(c=>c.bottom)),foot:Math.min(...shifts),remove:steep||overlapsRail||(local&&remove(x,z,r))};
      if(steep&&!overlapsRail&&!remove(x,z,r)){
        for(let tx=x0+2;tx<x1;tx+=5.4)for(let tz=z0+2;tz<z1;tz+=5.8){
          const seed=Math.sin(tx*1.3+tz*2.7),px=tx+1.4*seed,pz=tz+1.5*Math.cos(tx+tz);
          if(distance(lot,px,pz)>0)continue;
          const h=6.3+2.1*seed;tree.position.set(px,ground(px,pz),pz);tree.scale.set(h,h,h);tree.rotation.y=seed*6;tree.updateMatrix();
          const kind=Math.floor(Math.abs(seed)*11)%3,key=[Math.floor(px/128),Math.floor(pz/128),kind].join(',');
          if(!forest.has(key))forest.set(key,{kind,park:true,poses:[]});
          forest.get(key).poses.push(tree.matrix.clone());
        }
      }
      const schoolQuarter=x>665&&x<1290&&z> -1680&&z< -790;
      const homeQuarter=x>1040&&x<1930&&z> -355&&z<450;
      if(o.name.startsWith('SM_OSM_Context_Footprints')&&(homeQuarter||schoolQuarter)&&!lot.remove){
        cottages.add(lot,corners,x,z);lot.remove=true;
      }
      for(let i=Math.floor((x0-2.7)/24);i<=Math.floor((x1+2.7)/24);i++)
        for(let j=Math.floor((z0-2.7)/24);j<=Math.floor((z1+2.7)/24);j++){
          const id=i+','+j;if(!bins.has(id))bins.set(id,[]);bins.get(id).push(lot);
        }
    }
  });
  cottages.finish();
  mountWoodland(city.parent,forest);
  return (g,name)=>{
    if(!parts.test(name))return g;
    const p=g.attributes.position,keep=[];
    for(let i=0;i<p.count;i+=3){
      const x=(p.getX(i)+p.getX(i+1)+p.getX(i+2))/3,z=(p.getZ(i)+p.getZ(i+1)+p.getZ(i+2))/3;
      let lot,best=2.65**2;
      {
        for(const candidate of bins.get(key(x,z))??[]){
          const d=distance(candidate,x,z);
          if(d<best){lot=candidate;best=d;if(!d)break;}
        }
      }
      if(lot?.remove)continue;
      keep.push(i,i+1,i+2);
      if(!lot||lot.shift===0)continue;
      for(let j=i;j<i+3;j++){
        const was=p.getY(j)-rise(p.getX(j),p.getZ(j));
        const foundation=name.startsWith('SM_Estate_Walks')&&was<lot.base-.06;
        const bottom=name.startsWith('SM_OSM_Context_Footprints')&&was<lot.base+.08;
        p.setY(j,was+((foundation||bottom)?lot.foot:lot.shift));
      }
    }
    if(keep.length===p.count)return g;
    g.setIndex(keep);const result=g.toNonIndexed();g.dispose();return result;
  };
}
