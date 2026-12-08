import {miniatureTrees,woodlandForm} from './woodland_forms.mjs';
import {railVerge} from './city_rail.mjs';
import * as T from 'three';

// This small designed park sits on the existing level city bench.
const base = 650, cx = 1044, cz = 58;
const ux = .50, uz = .8660254;
const point = (u,v,y) => [cx + ux*u + uz*v, y, cz + uz*u - ux*v];
const noise = n => {const x=Math.sin(n*71.27)*43758.5453;return x-Math.floor(x);};

// Recover each planted tree's apex from the baked crowns. Weld split normals
// by position so edges on triangle seams do not produce duplicate trees.
function apices(mesh) {
  const g=mesh.geometry,p=g.attributes.position,idx=g.index,points=new Map(),ids=[];
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i),key=x+','+y+','+z;
    if(!points.has(key))points.set(key,{p:new T.Vector3(x,y,z),top:true});
    ids.push(points.get(key));
  }
  for(let i=0;i<(idx?.count??p.count);i+=3){
    const a=ids[idx?idx.getX(i):i],b=ids[idx?idx.getX(i+1):i+1],c=ids[idx?idx.getX(i+2):i+2];
    const h=Math.max(a.p.y,b.p.y,c.p.y);
    for(const v of [a,b,c])if(v.p.y<h)v.top=false;
  }
  return [...points.values()].filter(v=>v.top).map(v=>v.p.applyMatrix4(mesh.matrixWorld));
}

export function neighborhoodPark(city,scene) {
  city.updateMatrixWorld(true);
  const groves=[];city.traverse(o=>{if(o.isMesh&&o.name.startsWith('SM_Fixed_Grove_'))groves.push(o);});
  const batches=new Map();
  const crownBounds=[0,1,2].map(kind=>{
    const geometry=woodlandForm(kind);
    geometry.computeBoundingBox();return geometry.boundingBox;
  });
  for(const grove of groves){
    for(const p of apices(grove)){
      const x=p.x-cx,z=p.z-cz,u=x*ux+z*uz,v=x*uz-z*ux,h=p.y-base;
      if((p.z> -800||p.x< -340||p.x>1044)&&railVerge(p.x,p.z,h*.55))continue;
      if(h<1 || (u/27)**2+(v/13)**2<1.14)continue;
      const seed=p.x*.89+p.z,kind=h<5?1:Math.floor(noise(seed)*3);
      
      const key=[kind,Math.floor(p.x/150),Math.floor(p.z/150)].join(',');
      if(!batches.has(key))batches.set(key,{kind,trees:[]});
      const obj=new T.Object3D();obj.position.set(p.x,base,p.z);obj.rotation.y=noise(seed+3)*6.28;
      const width=h<5?1.6:.68+noise(seed+4)*.28;
      obj.scale.set(h*width,h,h*width);obj.updateMatrix();
      if(p.x> -340&&p.x<1045&&Math.abs(p.z+813)<55){
        const box=crownBounds[kind].clone().applyMatrix4(obj.matrix);
        // Leave air between the passenger glass and the nearest leaf, including
        // when the camera looks diagonally along the train.
        if(box.max.y>665&&box.min.y<674&&box.min.z< -802&&box.max.z> -824){
          obj.position.z+=p.z>=-813?-802-box.min.z:-824-box.max.z;
          obj.updateMatrix();
        }
      }
      batches.get(key).trees.push(obj.matrix);
    }
    grove.removeFromParent();
  }
  for(const {kind,trees} of batches.values()){
    const mesh=miniatureTrees(kind,trees.length);
    trees.forEach((m,i)=>mesh.setMatrixAt(i,m));
    mesh.userData.fixedStreetGrove=true;
    mesh.computeBoundingSphere();mesh.receiveShadow=true;scene.add(mesh);
  }
  function contour(a,ru,rv,y){
    const k=1+.085*Math.sin(3*a+.4)+.055*Math.cos(2*a);
    return point(ru*k*Math.cos(a),rv*k*Math.sin(a),base+y);
  }
  function band(inner,outer,color){
    const positions=[],indices=[];
    for(let i=0;i<=64;i++){
      const a=i*Math.PI/32;positions.push(...contour(a,...inner),...contour(a,...outer));
      if(i){const j=i*2;indices.push(j-2,j,j-1,j,j+1,j-1);}
    }
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setIndex(indices);g.computeVertexNormals();
    const m=new T.MeshStandardMaterial({color,side:T.DoubleSide,roughness:.89});scene.add(new T.Mesh(g,m));return m;
  }
  band([0,0,.32],[15.1,5,.32],0x396f75).roughness=.26;
  band([15.1,5,.32],[17,6,.32],0x658d83);
  band([17,6,.32],[18.5,7.5,.49],0x9c947b);
  band([18.5,7.5,.49],[22,9.4,.36],0x859555);
  band([22,9.4,.36],[24.6,11.4,.34],0xc5b49a);
  function slab(u,v,y,w,h,d,color){
    const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color}));
    mesh.rotation.y=-Math.atan2(uz,ux);mesh.position.set(...point(u,v,base+y));scene.add(mesh);
  }
  slab(-3,-14.6,.33,2.4,.12,8.8,0xc1b298);
  slab(0,8.6,.56,6,.4,3.8,0x89755b);
  for(const u of [-1.65,1.65]){
    slab(u,9.5,1.02,2.4,.18,.55,0x775c41);
    for(const du of [-.8,.8])slab(u+du,9.5,.77,.15,.4,.42,0x484a45);
  }
}


// Roof and wall triangles of the residential strip seen from the north viaduct.
// Test the planted crown after terrain seating, using the final building geometry.
export function northStreetPlanting(){
  const area=new T.Box3(new T.Vector3(-200,640,-824),new T.Vector3(195,760,-648));
  const bins=new Map(),cell=24;
  function cells(box,visit){
    for(let x=Math.floor(box.min.x/cell);x<=Math.floor(box.max.x/cell);x++)
      for(let z=Math.floor(box.min.z/cell);z<=Math.floor(box.max.z/cell);z++)visit(x+','+z);
  }
  function capture(g,name){
    if(!/^SM_(Study_NonRetractable|Study_Roof_Planes|OSM_Context_Footprints|Estate_Homes|Inferred_Frontage|Housing_Roofs|Suburban_Roofs)/.test(name))return;
    const p=g.attributes.position,tri=new T.Triangle(),box=new T.Box3();
    for(let i=0;i<p.count;i+=3){
      tri.a.fromBufferAttribute(p,i);tri.b.fromBufferAttribute(p,i+1);tri.c.fromBufferAttribute(p,i+2);
      box.setFromPoints([tri.a,tri.b,tri.c]);
      if(!area.intersectsBox(box)||box.max.y<base+1)continue;
      const stored=tri.clone();
      cells(box,key=>{if(!bins.has(key))bins.set(key,[]);bins.get(key).push(stored);});
    }
  }
  function finish(scene){
    const matrix=new T.Matrix4(),box=new T.Box3();
    scene.traverse(mesh=>{
      if(!mesh.userData.fixedStreetGrove)return;
      let kept=0,trimmed=0;
      for(let i=0;i<mesh.count;i++){
        mesh.getMatrixAt(i,matrix);
        box.copy(mesh.geometry.boundingBox).applyMatrix4(matrix);
        if(area.intersectsBox(box)){
          // Extend to roof height to catch crowns planted entirely inside a building.
          const envelope=box.clone().expandByScalar(.35);envelope.max.y=area.max.y;
          let blocked=false;
          cells(envelope,key=>{if(!blocked)blocked=bins.get(key)?.some(t=>envelope.intersectsTriangle(t))??false;});
          if(blocked)continue;
          const e=matrix.elements;
          if(e[14]>-813 && e[14]<-765 && box.max.y>665.8 && box.min.y<665){
            const scale=(665.8-box.min.y)/(box.max.y-box.min.y);
            matrix.scale(new T.Vector3(scale,scale,scale));trimmed++;
          }
        }
        mesh.setMatrixAt(kept++,matrix);
      }
      mesh.userData.windowClearance={removed:mesh.count-kept,trimmed};
      mesh.count=kept;mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();
    });
  }
  return {capture,finish};
}
