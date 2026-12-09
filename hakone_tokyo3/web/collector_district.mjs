import * as T from 'three';
import {collectorWorks} from './collector_works.mjs';


// Matched to the dome in front of the array and the skyline in the miniature pan.
export const shoreShift=-420;
export const collectorAnchor={x:-1290+shoreShift,z:1120};
const dry={west:-1649+shoreShift,east:-1049+shoreShift,north:842,south:1322};
const deck=727,earth=deck-.08;

export function collectorGrade(x,z,original){
  // A single coastal plain crosses the original survey tile boundaries. Its
  // shoulder runs into the valley rather than following the square street grid.
  // The vaults, road grid and permanent parcels share the engineered datum.
  // Start the shore transition outside its footprint, including quantization error.
  const clearance=Math.hypot(Math.max(0,-1080-x),Math.max(0,z-840));
  if(clearance<=.35)return original;
  const distance=Math.hypot(Math.max(dry.west-x,0,x-dry.east),Math.max(dry.north-z,0,z-dry.south));
  const blend=1-T.MathUtils.smoothstep(distance,70,650);
  const level=T.MathUtils.lerp(650,earth,T.MathUtils.smoothstep(clearance,.35,365));
  return T.MathUtils.lerp(original,level,blend);

}

function gradeValley(city,dem){
  const offsets=dem.values.map((row,j)=>row.map((y,i)=>collectorGrade(dem.x0+i*dem.step,-dem.y0-j*dem.step,y)-y));
  function triangle(grid,x,z){
    const u=(x-dem.x0)/dem.step,v=(-z-dem.y0)/dem.step,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j;
    const A=grid[j][i],B=grid[j][i+1],C=grid[j+1][i+1],D=grid[j+1][i];
    return b<=a?A*(1-a)+B*(a-b)+C*b:A*(1-b)+C*a+D*(b-a);
  }
  const sample=new T.Vector3(),bounds=new T.Box3();
  const extent=new T.Box3(new T.Vector3(dry.west-710,-Infinity,dry.north-710),new T.Vector3(dry.east+710,Infinity,dry.south+710));
  city.updateMatrixWorld(true);
  city.traverse(o=>{
    if(!o.isMesh||/Lake_Ashi|Lakeside_07_08|Solar(Frame|Mirror)|SM_Collector_(Fixed_Core|Inlet_Lenses|Light_Inlet)/.test(o.name))return;
    const g=o.geometry,p=g.attributes.position;
    if(!g.boundingBox)g.computeBoundingBox();
    if(!extent.intersectsBox(bounds.copy(g.boundingBox).applyMatrix4(o.matrixWorld)))return;
    const terrain=/^SM_(GSI_Hakone_Terrain|Engineered_Ground_With_Actual_Vault_Openings)/.test(o.name);
    const localY=new T.Vector3(0,1,0).transformDirection(o.matrixWorld.clone().invert());
    const indices=g.index;
    // The relocated precinct brings its own buildings and road network.
    // Remove pre-existing context from the occupied land before grading its neighbours.
    if(!terrain&&/^SM_(Context_Centerlines|OSM_|Inferred_Frontage|Frontage_Windows|Suburban_Roofs|Park_Woodland)/.test(o.name)){
      const keep=[],n=indices?.count??p.count;
      for(let j=0;j<n;j+=3){
        const a=indices?indices.getX(j):j,b=indices?indices.getX(j+1):j+1,c=indices?indices.getX(j+2):j+2;
        sample.set((p.getX(a)+p.getX(b)+p.getX(c))/3,(p.getY(a)+p.getY(b)+p.getY(c))/3,
          (p.getZ(a)+p.getZ(b)+p.getZ(c))/3).applyMatrix4(o.matrixWorld);
        const outsideCourts=sample.x<dry.west||sample.x>dry.east||sample.z<dry.north||sample.z>dry.south;
        const inServiceBlocks=sample.x>=-2335&&sample.x<=-1450&&sample.z>=600&&sample.z<=1137;
        const replacedRoad=inServiceBlocks&&/^SM_(Context_Centerlines|OSM_Hakone_Roads)/.test(o.name);
        if(outsideCourts&&!replacedRoad)keep.push(a,b,c);
      }
      if(keep.length!==n)g.setIndex(keep);
    }
    const components=/^SM_(OSM_Context_Footprints|Inferred_Frontage|Frontage_Windows|Suburban_Roofs|Collector_District_Dome)/.test(o.name);
    const road=/^SM_(Context_Centerlines|OSM_Hakone_Roads)/.test(o.name);
    const islands=new Map(),corners=new Map(),owners=new Map();
    if(components){
      const n=g.index?.count??p.count;
      const parent=new Map();
      function head(i){while(parent.get(i)!==i){parent.set(i,parent.get(parent.get(i)));i=parent.get(i)}return i}
      for(let k=0;k<n;k+=3){
        const ids=[0,1,2].map(j=>g.index?g.index.getX(k+j):k+j);
        sample.fromBufferAttribute(p,ids[0]).applyMatrix4(o.matrixWorld);
        if(!extent.containsPoint(sample))continue;
        for(const id of ids){
          sample.fromBufferAttribute(p,id).applyMatrix4(o.matrixWorld);
          const key=Math.round(sample.x*5)+','+Math.round(sample.z*5);
          if(!parent.has(id))parent.set(id,id);
          if(corners.has(key))parent.set(head(id),head(corners.get(key)));else corners.set(key,id);
          parent.set(head(id),head(ids[0]));
        }
      }
      for(const id of parent.keys()){
        const root=head(id);owners.set(id,root);
        if(!islands.has(root))islands.set(root,new T.Box3());
        sample.fromBufferAttribute(p,id).applyMatrix4(o.matrixWorld);islands.get(root).expandByPoint(sample);
      }
      for(const [key,box] of islands){
        box.getCenter(sample);islands.set(key,triangle(offsets,sample.x,sample.z));
      }
    }
    for(let i=0;i<p.count;i++){
      sample.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);
      if(!extent.containsPoint(sample))continue;
      const x=sample.x,z=sample.z;
      let delta=owners.has(i)?islands.get(owners.get(i)):triangle(offsets,x,z);
      if(road)delta+=triangle(dem.values,x,z)-sample.y+(o.name.startsWith('SM_Context_')?.78:.60);
      if(terrain&&o.name.startsWith('SM_Engineered_Ground'))delta=0;
      if(delta)p.setXYZ(i,p.getX(i)+delta*localY.x,p.getY(i)+delta*localY.y,p.getZ(i)+delta*localY.z);
    }
    if(terrain)g.computeVertexNormals();
    p.needsUpdate=true;g.computeBoundingBox();g.computeBoundingSphere();
  });
  dem.values.forEach((row,j)=>row.forEach((y,i)=>{
    const x=dem.x0+i*dem.step,z=-dem.y0-j*dem.step;
    row[i]=collectorGrade(x,z,y);
  }));
}

// Extract the baked slab which supplied the old site's hard rectangular outline.
// Through holes are clipped in the shared terrain below; the remaining GLB
// mesh still supplies the rim, dish, foundations and the square's interior.
function removeSlab(city){
  const o=city.getObjectByName('SM_Lakeside_07_08_2'),g=o.geometry;
  const p=g.attributes.position,indices=g.index,keep=[],w=new T.Vector3();
  const n=indices?.count??p.count;
  for(let i=0;i<n;i+=3){
    const face=[0,1,2].map(k=>indices?indices.getX(i+k):i+k);
    const isSlab=face.every(a=>{
      w.fromBufferAttribute(p,a).applyMatrix4(o.matrixWorld);
      return Math.abs(w.y-deck)<.12&&w.x>=dry.west-.12&&w.x<=dry.east+.12&&w.z>=dry.north-.12&&w.z<=dry.south+.12;
    });
    if(!isSlab)keep.push(...face);
  }
  g.setIndex(keep);
}

function prepareCourts(city,meta){
  const terrain=city.getObjectByName('SM_GSI_Hakone_Terrain').material;
  const previous=terrain.onBeforeCompile,key=terrain.customProgramCacheKey();
  const centers=meta.collectors.map(s=>new T.Vector2(s.receiver[0],s.receiver[2]));
  terrain.customProgramCacheKey=()=>key+'-industrial-precinct-paving';
  terrain.onBeforeCompile=function(shader,renderer){
    previous.call(this,shader,renderer);
    shader.uniforms.collectorCourts={value:centers};
    shader.fragmentShader='uniform vec2 collectorCourts[6];\n'+shader.fragmentShader.replace('#include <alphatest_fragment>',`
      #include <alphatest_fragment>
      vec2 site=landP.xz;
      // The north service blocks meet the coastal collector terrace at its north gate.
      float westEdge=mix(-2335.,-2075.,smoothstep(1145.,1250.,site.y));
      float eastEdge=mix(-1634.,-1450.,smoothstep(620.,710.,site.y));
      float northEdge=610.+max(0.,-2225.-site.x)*.54;
      float southEdge=mix(1140.,1324.,smoothstep(-2140.,-2060.,site.x));
      float boundary=min(min(site.x-westEdge,eastEdge-site.x),min(site.y-northEdge,southEdge-site.y));
      if(boundary>0.){
        vec2 footprint=max(fwidth(site),vec2(.025));
        float stain=texture2D(grain,site/57.).r;
        float grit=texture2D(grain,site/8.5).b;
        vec3 paving=vec3(.31,.32,.30)*(.85+.18*stain+.09*grit);
        float rim=1.-smoothstep(3.,4.,boundary);
        paving=mix(paving,vec3(.20,.22,.21),rim);
        float dash=(1.-smoothstep(.26,.26+max(footprint.x,footprint.y),abs(boundary-4.6)))
                  *step(.4,fract((site.x+site.y)/9.));
        diffuseColor.rgb=mix(paving,vec3(.50,.385,.16),dash*.7);
      }
      if(site.x>${dry.west-11}. && site.x<${dry.east+11}. && site.y>830. && site.y<1330.){
        float nearest=1000.;
        vec2 radial=vec2(1.,0.);
        for(int i=0;i<6;i++){
          vec2 delta=site-collectorCourts[i];
          if(length(delta)<nearest){nearest=length(delta);radial=delta;}
        }
        vec2 sq=abs(site-vec2(${-1504+shoreShift}.,1074.));
        float court=max(sq.x,sq.y);
        if(nearest<30.15 || court<65.1)discard;
        float paved=max(1.-smoothstep(43.,43.6,nearest),1.-smoothstep(69.,69.6,court));
        vec2 noiseUV=site/124.;
        float variation=texture2D(grain,noiseUV).r;
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.255,.265,.248)*(.86+.24*variation),paved);
        float aa=max(.035,fwidth(nearest));
        float angle=atan(radial.y,radial.x+.0001);
        float arc=(1.-smoothstep(.20,.20+aa,abs(nearest-46.5)))
                  *smoothstep(.2,.35,cos(angle*2.-.4));
        float band=(1.-smoothstep(1.,1.+aa,abs(nearest-41.8)))
                   *smoothstep(.75,.83,cos(angle*3.+.6));
        float stripe=smoothstep(.37,.58,fract((radial.x-radial.y)/2.6));
        vec3 paint=vec3(.55,.34,.075)*(.76+.34*variation);
        diffuseColor.rgb=mix(diffuseColor.rgb,paint,arc*.84);
        diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.048,.055,.06),paint,stripe),band*.9);
      }`);
  };
}

// Short inferred access links between the two surveyed roads crossing the
// precinct boundary and the first parallel street in the miniature.
function joinAccessRoads(city){
  const pos=[];
  for(const [ax,az,bx,bz] of [
    [-1952.8,829.3,-1962.4,856], // OSM way 130430576, north gate
    [-2080,1019.8,-2056,1019.8] // OSM way 130424535, west gate
  ]){
    const dx=bx-ax,dz=bz-az,len=Math.hypot(dx,dz),u=-dz/len*3.1,v=dx/len*3.1;
    const points=[[ax+u,az+v],[bx+u,bz+v],[bx-u,bz-v],[ax-u,az-v]];
    for(const i of [0,1,2,0,2,3])pos.push(points[i][0],deck+.28,points[i][1]);
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3));geometry.computeVertexNormals();
  const links=new T.Mesh(geometry,new T.MeshStandardMaterial({color:0x454a4c,roughness:.98,side:T.DoubleSide}));
  links.name='Collector access streets';links.receiveShadow=true;city.add(links);
}
export function placeCollectorDistrict(city,meta,dem,shots){
  const anchor=meta.districts.newtown;
  const dx=collectorAnchor.x-anchor[0],dz=collectorAnchor.z-anchor[2],dy=deck-anchor[1];
  const move=p=>{p[0]+=dx;p[1]+=dy;p[2]+=dz;};
  gradeValley(city,dem);
  city.traverse(o=>{
    if(/^GR_CollectorAssembly_|^SM_Lakeside_07_08_/.test(o.name)){
      o.position.x+=dx;o.position.y+=dy;o.position.z+=dz;
    }
  });
  for(const s of meta.collectors){move(s.pivot);move(s.receiver);s.base+=dy;}
  move(anchor);move(meta.districts.watercity);
  for(const name of ['newcity','collectors','collector_base','collector_detail','watercity']){
    move(shots[name].p);move(shots[name].t);
  }
  city.updateMatrixWorld(true);removeSlab(city);prepareCourts(city,meta);joinAccessRoads(city);
  collectorWorks(city,meta.collectors,deck);
}
