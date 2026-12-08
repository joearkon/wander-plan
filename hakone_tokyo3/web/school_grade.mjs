import * as T from 'three';

// Local miniature scale: shorten the approach to the school while keeping the
// campus as a rigid bench. The eased linear ramp is monotone even at its
// narrowest width, so each point in the new terrain has a unique source point.
const dz=340,dy=-116;
const smooth=T.MathUtils.smoothstep;
function ramp(t){
  const e=.065;
  if(t<=0)return 0;if(t>=1)return 1;
  if(t<e)return t*t/(2*e*(1-e));
  if(t>1-e)return 1-(1-t)**2/(2*e*(1-e));
  return (t-e*.5)/(1-e);
}
function outsideCity(x,z){
  return smooth(Math.hypot(Math.max(0,x-1080),Math.max(0,-840-z)),.35,75);
}
function strength(x,z){
  if(x<560||x>1840||z> -670||z< -2550)return 0;
  const side=smooth(x,560,850)*(1-smooth(x,1450,1840));
  const entry=-840+170*smooth(x,1080,1190);
  return outsideCity(x,z)*side*ramp((entry-z)/(1230+entry))*(1-smooth(-z,1670,2550));
}
// Half-turn about the centre of the surveyed school lot, before district grading.
export function campusTurn(x,z){return [2240-x,-2900-z];}
// The original baked civic mesh also contains an independent mountain railway.
export function removeSchoolIncline(g,name){
  if(!name.startsWith('SM_Civic_'))return g;
  const p=g.attributes.position,keep=[];
  for(let i=0;i<p.count;i+=3){
    const x=(p.getX(i)+p.getX(i+1)+p.getX(i+2))/3;
    const z=(p.getZ(i)+p.getZ(i+1)+p.getZ(i+2))/3;
    if(x>=1015&&x<=1029&&z<=-834.5&&z>=-1315.25)continue;
    // Replace baked sleepers, twin rails, deck and overhead wire on the north straight.
    // Original platform furniture and concrete piers remain on either side/below.
    if(x>=-341&&x<=1045){
      const ys=[0,1,2].map(j=>p.getY(i+j)),zs=[0,1,2].map(j=>p.getZ(i+j));
      if(Math.min(...ys)>663.4&&Math.max(...ys)<667.1&&Math.min(...zs)>-815.86&&Math.max(...zs)<-810.14)continue;
      if(Math.min(...ys)>665.1&&Math.max(...ys)<672.2&&Math.min(...zs)>-814&&Math.max(...zs)<-810.1)continue;
    }
    keep.push(i,i+1,i+2);
  }
  if(keep.length===p.count)return g;
  g.setIndex(keep);
  const clipped=g.toNonIndexed();
  g.dispose();return clipped;
}
export function orientCampus(g,name){
  if(!/^SM_(District_|Civic_)/.test(name))return;
  const pos=g.attributes.position,normal=g.attributes.normal;
  for(let i=0;i<pos.count;i+=3){
    const x=(pos.getX(i)+pos.getX(i+1)+pos.getX(i+2))/3;
    const z=(pos.getZ(i)+pos.getZ(i+1)+pos.getZ(i+2))/3;
    if(x<1001||x>1239||z> -1357||z< -1546)continue;
    for(let j=i;j<i+3;j++){
      const [u,v]=campusTurn(pos.getX(j),pos.getZ(j));
      pos.setXYZ(j,u,pos.getY(j),v);
      if(normal)normal.setXYZ(j,-normal.getX(j),normal.getY(j),-normal.getZ(j));
    }
  }
}
let sourceDem;
function vertical(x,z,f){
  let shift=dy*f;
  // The original road descends into a gully, then climbs to the isolated
  // plateau. Grade that saddle as one inhabited foothill above the station.
  if(!sourceDem||z> -636||z< -1230||x<1030||x>1680)return shift;
  const mask=outsideCity(x,z)*smooth(x,1030,1160)*(1-smooth(x,1440,1680))*smooth(-z,636,775)*(1-smooth(-z,1140,1230));
  if(!mask)return shift;
  const {x0,y0,step,values}=sourceDem,u=(x-x0)/step,v=(-z-y0)/step;
  const i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j;
  const A=values[j][i],B=values[j][i+1],C=values[j+1][i+1],D=values[j+1][i];
  const height=b<a?A*(1-a)+B*(a-b)+C*b:A*(1-b)+C*a+D*(b-a);
  const lower=741+.08*(x-1390),level=T.MathUtils.lerp(lower,783,smooth(-z,650,1260));
  // Ease the inhabited saddle down towards the estate. Keep both the
  // level school bench and the lower station approach at their anchors.
  const saddle=smooth(-z,665,830)*(1-smooth(-z,1020,1140));
  return T.MathUtils.lerp(shift,level-12*saddle-height,mask);
}
export function schoolPoint([x,y,z]){
  const f=strength(x,z);return [x,y+vertical(x,z,f),z+dz*f];
}
export function schoolVector(v){
  const f=strength(v.x,v.z);v.y+=vertical(v.x,v.z,f);v.z+=dz*f;return v;
}
function schoolDem(dem){
  const original=sourceDem.values;
  for(let j=0;j<original.length;j++){
    const z=-dem.y0-j*dem.step;if(z< -2550||z> -636)continue;
    for(let i=0;i<original[j].length;i++){
      const x=dem.x0+i*dem.step;
      if(x<560||x>1840)continue;
      let lo=z-dz,hi=z;
      for(let k=0;k<18;k++){
        const m=(lo+hi)/2;
        if(m+dz*strength(x,m)<z)lo=m;else hi=m;
      }
      const source=(hi+lo)/2,u=(-source-dem.y0)/dem.step,index=Math.floor(u);
      dem.values[j][i]=T.MathUtils.lerp(original[index][i],original[index+1][i],u-index)+vertical(x,source,strength(x,source));
    }
  }
}
export function gradeSchoolDistrict(scene,dem,meta,shots){
  sourceDem={...dem,values:dem.values.map(row=>row.slice())};
  scene.updateMatrixWorld(true);
  const box=new T.Box3(),local=new T.Vector3(),world=new T.Vector3(),inverse=new T.Matrix4(),matrix=new T.Matrix4();
  const ward=new T.Box3(new T.Vector3(560,-Infinity,-2550),new T.Vector3(1840,Infinity,-636));
  const core=new T.Box3(new T.Vector3(850,-Infinity,-1670),new T.Vector3(1450,Infinity,-1230));
  const objects=[];
  scene.traverse(o=>{if((o.isMesh||o.isLine)&&!o.isSkinnedMesh&&o.geometry?.attributes.position)objects.push(o);});
  const uses=new Map();
  for(const o of objects)uses.set(o.geometry,(uses.get(o.geometry)??0)+1);
  const shifted=new Set(),gradedInstances=new Set();
  for(const o of objects){
    // Markings attached to animated school doors inherit their parent's move.
    let parent=o.parent;
    while(parent&&!shifted.has(parent))parent=parent.parent;
    if(parent)continue;
    if(o.isInstancedMesh){
      if(gradedInstances.has(o.instanceMatrix)){o.computeBoundingSphere();continue;}
      gradedInstances.add(o.instanceMatrix);
      let changed=false;
      for(let i=0;i<o.count;i++){
        o.getMatrixAt(i,matrix);local.setFromMatrixPosition(matrix);
        world.copy(local).applyMatrix4(o.matrixWorld);const f=strength(world.x,world.z);
        const lift=vertical(world.x,world.z,f);if(!f&&!lift)continue;
        world.y+=lift;world.z+=dz*f;world.applyMatrix4(inverse.copy(o.matrixWorld).invert());
        matrix.setPosition(world);o.setMatrixAt(i,matrix);changed=true;
      }
      if(changed){o.instanceMatrix.needsUpdate=true;o.computeBoundingSphere();}
      continue;
    }
    const g=o.geometry;
    if(!g.boundingBox)g.computeBoundingBox();
    box.copy(g.boundingBox).applyMatrix4(o.matrixWorld);
    if(!ward.intersectsBox(box))continue;
    if(core.containsBox(box)){
      inverse.copy(o.parent.matrixWorld).invert();
      local.set(0,dy,dz).applyMatrix4(inverse).sub(world.set(0,0,0).applyMatrix4(inverse));
      o.position.add(local);shifted.add(o);continue;
    }
    const p=g.attributes.position;
    let attr=null;
    inverse.copy(o.matrixWorld).invert();
    for(let i=0;i<p.count;i++){
      world.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);
      const f=strength(world.x,world.z);const lift=vertical(world.x,world.z,f);if(!f&&!lift)continue;
      if(!attr){if(uses.get(g)>1)o.geometry=g.clone();attr=o.geometry.attributes.position;}
      world.y+=lift;world.z+=dz*f;world.applyMatrix4(inverse);attr.setXYZ(i,world.x,world.y,world.z);
    }
    if(attr){attr.needsUpdate=true;o.geometry.computeBoundingBox();o.geometry.computeBoundingSphere();}
  }
  schoolDem(dem);meta.districts.school=schoolPoint(meta.districts.school);
  for(const site of meta.evaSites)if(site.id==='S'){
    [site.x,site.y,site.z]=schoolPoint([site.x,site.y,site.z]);
  }
  for(const shot of new Set(Object.values(shots))){
    if(shot.p&&shot.t){shot.p=schoolPoint(shot.p);shot.t=schoolPoint(shot.t);}
  }
  scene.updateMatrixWorld(true);
}

