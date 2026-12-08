import {kit} from './city_life.mjs?v=043';
import {homeLight} from './home_lights.mjs';
import * as T from 'three';
import {berthLakeCruisers} from './lake_cruisers.mjs';
import {shoreShift} from './collector_district.mjs';

// Model-space extension of the north bay. Its southern end overlaps open
// water inside the surveyed Ashi shore; the north quay meets the 08 pier.
const shoreControls=[
  [-1612,1317],[-1534,1311],[-1471,1317],[-1390,1352],[-1302,1390],[-1220,1468],
  [-1209,1570],[-1242,1684],[-1330,1818],[-1407,1920],[-1463,2075],[-1490,2210],
  [-1556,2370],[-1578,2508],[-1591,2648],[-1642,2773],[-1700,2900],[-1806,3004],
  [-1855,3134],[-1861,3250],[-2000,3312],[-2171,3255],[-2190,3111],[-2181,2972],
  [-2234,2834],[-2243,2710],[-2200,2548],[-2100,2420],[-2045,2250],[-1982,2140],
  [-1948,2020],[-1968,1856],[-1964,1696],[-1904,1570],[-1845,1488],[-1761,1438],[-1679,1356],
];
const shoreCurve=new T.CatmullRomCurve3(shoreControls.map(([x,z])=>new T.Vector3(x+shoreShift*(1-T.MathUtils.smoothstep(z,1500,2700)),0,z)),true);
export const inletOutline=shoreCurve.getSpacedPoints(170).slice(0,-1).map(p=>[p.x,p.z]);
const segments=inletOutline.map(([x,z],i)=>{
  const [a,b]=inletOutline[(i+1)%inletOutline.length],dx=a-x,dz=b-z;
  return {x,z,a,b,dx,dz,sq:dx*dx+dz*dz};
});
const sea=723,step=15;
const patch={west:-2940,east:-960,north:1200,south:3480};
const insidePatch=(x,z)=>x>=patch.west&&x<=patch.east&&z>=patch.north&&z<=patch.south;

function shoreDistance(x,z){
  let inside=false,sq=Infinity;
  for(const s of segments){
    if((s.z>z)!==(s.b>z)&&x<s.x+(z-s.z)*s.dx/s.dz)inside=!inside;
    const t=T.MathUtils.clamp(((x-s.x)*s.dx+(z-s.z)*s.dz)/s.sq,0,1);
    sq=Math.min(sq,(x-s.x-t*s.dx)**2+(z-s.z-t*s.dz)**2);
  }
  return (inside?-1:1)*Math.sqrt(sq);
}

function grade(x,z,y,d){
  if(d>=165)return y;
  // The printed miniature's mouth lies in existing open water. Fade the
  // earthwork out there, so no submerged or exposed sill crosses the junction.
  const mouth=1-T.MathUtils.smoothstep(z,2940,3160);
  const quayRise=T.MathUtils.lerp(4,14,T.MathUtils.smoothstep(z,1370,1720));
  const bank=d<0?sea-Math.min(12,-d*.32):sea+Math.min(quayRise,d*.27);
  let mix=mouth*(1-T.MathUtils.smoothstep(d,48,165));
  mix*=T.MathUtils.smoothstep(z,patch.north,1290);
  return T.MathUtils.lerp(y,bank,mix);
}

function terrainSampler(dem){
  // Match the two planar DEM triangles used by build_tokyo3.py.
  return (x,z)=>{
    const u=(x-dem.x0)/dem.step,v=(-z-dem.y0)/dem.step,i=Math.floor(u),j=Math.floor(v),s=u-i,t=v-j;
    const a=dem.values[j][i],b=dem.values[j][i+1],c=dem.values[j+1][i+1],d=dem.values[j+1][i];
    return t<=s?a*(1-s)+b*(s-t)+c*t:a*(1-t)+c*s+d*(t-s);
  };
}

function cutFaces(mesh,drop){
  const g=mesh.geometry,p=g.attributes.position,index=g.index,kept=[],sample=new T.Vector3();
  const n=index?.count??p.count;
  for(let i=0;i<n;i+=3){
    const a=index?index.getX(i):i,b=index?index.getX(i+1):i+1,c=index?index.getX(i+2):i+2;
    sample.set((p.getX(a)+p.getX(b)+p.getX(c))/3,(p.getY(a)+p.getY(b)+p.getY(c))/3,
      (p.getZ(a)+p.getZ(b)+p.getZ(c))/3).applyMatrix4(mesh.matrixWorld);
    if(!drop(sample.x,sample.z))kept.push(a,b,c);
  }
  if(kept.length<n)g.setIndex(kept);
}

function joinLakeSurface(lake){
  // Same draw and reflection camera as the original lake. Both surfaces use
  // world-space ripples, including through the overlap inside the old shore.
  const g=lake.geometry,p=g.attributes.position,coordinates=Array.from(p.array);
  const index=g.index?Array.from(g.index.array):Array.from({length:p.count},(_,i)=>i);
  const inverse=lake.matrixWorld.clone().invert(),v=new T.Vector3();
  for(const [x,z] of inletOutline){
    v.set(x,sea,z).applyMatrix4(inverse);coordinates.push(v.x,v.y,v.z);
  }
  const contour=inletOutline.map(([x,z])=>new T.Vector2(x,z));
  for(const [a,b,c] of T.ShapeUtils.triangulateShape(contour,[]))index.push(p.count+c,p.count+b,p.count+a);
  const merged=new T.BufferGeometry();
  merged.setAttribute('position',new T.Float32BufferAttribute(coordinates,3));
  merged.setIndex(index);merged.computeVertexNormals();merged.computeBoundingSphere();
  lake.geometry=merged;g.dispose();
}

export function extendLakeInlet(city,scene,dem,meta,shots){
  city.updateMatrixWorld(true);
  const terrain=city.getObjectByName('SM_GSI_Hakone_Terrain');
  const lake=city.getObjectByName('SM_OSM_Lake_Ashi');
  const original=terrainSampler(dem);
  cutFaces(terrain,insidePatch);
  const pos=[],index=[],nx=Math.round((patch.east-patch.west)/step)+1,nz=Math.round((patch.south-patch.north)/step)+1;
  const shoals=new Uint8Array(nx*nz);
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
    const x=patch.west+i*step,z=patch.north+j*step,d=shoreDistance(x,z);
    shoals[j*nx+i]=Math.round(255*(1-T.MathUtils.smoothstep(-d,0,54))*(1-T.MathUtils.smoothstep(z,2940,3160)));
    pos.push(x,grade(x,z,original(x,z),d),z);
    if(i&&j){const a=j*nx+i;index.push(a-nx-1,a-1,a-nx,a-nx,a-1,a);}
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setIndex(index);geo.computeVertexNormals();
  const banks=new T.Mesh(geo,terrain.material);banks.name='Ashi_Inlet_Bed_and_Banks';banks.userData.plantSoil=true;banks.receiveShadow=true;scene.add(banks);
  const bounds=new T.Box3();const extent=new T.Box3(new T.Vector3(patch.west,-Infinity,patch.north),new T.Vector3(patch.east,Infinity,patch.south));
  const bins=new Map();
  function slopes(x,z){
    if(!insidePatch(x,z))return false;
    const ix=Math.round(x/8),iz=Math.round(z/8),key=ix*10000+iz;
    if(!bins.has(key)){
      const X=ix*8,Z=iz*8,d=shoreDistance(X,Z),y=original(X,Z);
      bins.set(key,d<15||Math.abs(grade(X,Z,y,d)-y)>2);
    }
    return bins.get(key);
  }
  city.traverse(o=>{
    if(!o.isMesh||!/^SM_(OSM_(Hakone_Roads|Context_Footprints)|Fixed_Grove|Park_Woodland|Inferred_Frontage|Frontage_Windows|Suburban_Roofs|Estate_|Context_Centerlines)/.test(o.name))return;
    if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();
    bounds.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld);
    if(extent.intersectsBox(bounds))cutFaces(o,slopes);
  });
  for(let z=patch.north;z<=patch.south;z+=dem.step)for(let x=patch.west;x<=patch.east;x+=dem.step){
    const i=Math.round((x-dem.x0)/dem.step),j=Math.round((-z-dem.y0)/dem.step);
    dem.values[j][i]=grade(x,z,dem.values[j][i],shoreDistance(x,z));
  }
  const mask=new T.DataTexture(shoals,nx,nz,T.RedFormat);
  mask.magFilter=mask.minFilter=T.LinearFilter;mask.needsUpdate=true;
  lake.userData.shoreMask=mask;
  lake.userData.shoreDomain=new T.Vector4(patch.west-step/2,patch.north-step/2,nx*step,nz*step);
  joinLakeSurface(lake);
  const [dockX,dockY,dockZ]=meta.districts.watercity;
  const pier=kit(),lanterns=kit();
  for(let j=0;j<14;j++){
    const z=dockZ-138+j*4.8;
    pier.box(dockX,dockY-.47,z,18.8,.075,.064,0x848b87);
    for(const sign of [-1,1]){
      const x=dockX+sign*9.35;
      if(j%3===0){
        pier.box(x,dockY+.48,z,.31,1.95,.31,0x616b6b);
        lanterns.box(x,dockY+1.49,z,.38,.17,.38,0xffe6c2);
      }
    }
  }
  pier.mesh(scene);const dockLights=lanterns.mesh(scene,0,true);
  dockLights.onBeforeRender=()=>dockLights.material.color.setScalar(.3+1.4*homeLight.value);
  berthLakeCruisers(scene,sea);
  meta.inletOutline=inletOutline;
  Object.assign(shots.watercity,{p:[-1910+shoreShift,985,1950],t:[-1480+shoreShift,751,1410],mm:35,
    n:['站前栈桥从集光街区南端伸进北湾，沿水面可通往芦之湖。北湾岸线按微缩模型与街区关系推演。',
      'The terminal pier connects the collector district to the north bay. The inferred inlet opens into Lake Ashi.']});
}
