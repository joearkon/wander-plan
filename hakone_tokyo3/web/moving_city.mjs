import * as THREE from 'three';
import {homeLight,roomDensityScale} from './home_lights.mjs?v=027';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
// All districts remain real geometry. A per-vertex district ID translates rigid
// groups in shared material batches, including their shadow/depth passes.
export function batchLiftGeometry(scene,roots,direction=[0,1,0],gates=null){
 const offsets=new Float32Array(roots.length),uniform={value:offsets},batches=new Map();
 roots.forEach((root,index)=>root.traverse(o=>{
  if(!o.isMesh)return;
  const g0=o.geometry.clone().applyMatrix4(o.matrixWorld),g=g0.index?g0.toNonIndexed():g0;
  if(!gates){
   // Slightly darken the ivory deck relative to the tower shells.
   const pos=g.attributes.position,colors=new Uint8Array(pos.count*3).fill(255);
   for(let i=0;i<pos.count;i+=3)
    if(Math.max(pos.getY(i),pos.getY(i+1),pos.getY(i+2))<650.19)
     colors.fill(153,i*3,i*3+9);
   g.setAttribute('color',new THREE.BufferAttribute(colors,3,true));
  }
  if(gates){
   const {side,width,depth,chamfer:c,x,z,ring}=gates[index],w=width/2,d=depth/2;
   const mouth=ring??[[-w+c,-d],[w-c,-d],[w,-d+c],[w,d-c],[w-c,d],[-w+c,d],[-w,d-c],[-w,-d+c]];
   // Only the outward-facing edges can be crossed during horizontal travel.
   // Store each edge separately so interpolation stays exact across a chamfer.
   const edges=mouth.map(([ax,az],i)=>{
    const [bx,bz]=mouth[(i+1)%mouth.length];return {nx:bz-az,nz:ax-bx,ax,az};
   }).filter(e=>e.nx*side>1e-5);
   const rim=new Float32Array(g.attributes.position.count*4).fill(1e5);
   const positions=g.attributes.position,slides=new Float32Array(positions.count*2),plate=new Float32Array(positions.count*2);
   for(let j=0;j<positions.count;j++){
    // Lower only the underside of the top armor; its walking surface stays flush.
    if(positions.getY(j)<gates[index].base-.5)positions.setY(j,gates[index].base-2.42);
    const dx=positions.getX(j)-x,dz=positions.getZ(j)-z;
    const u=dx*direction[0]+dz*direction[2],v=dz*direction[0]-dx*direction[2];
    plate[2*j]=side*u/width*240;plate[2*j+1]=v*.5;
    slides[2*j]=side*(w+1);
    edges.forEach(({nx,nz,ax,az},i)=>{rim[j*4+i]=(nx*(ax-u)+nz*(az-v))/(nx*side);});
   }
   g.setAttribute('gateRim',new THREE.BufferAttribute(rim,4));
   g.setAttribute('plate',new THREE.BufferAttribute(plate,2));
   g.setAttribute('slide',new THREE.BufferAttribute(slides,2));
  }
  g.setAttribute('cityLiftId',new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(index),1));
  if(!batches.has(o.material.uuid))batches.set(o.material.uuid,{material:o.material,geometry:[],objects:[]});
  batches.get(o.material.uuid).geometry.push(g);batches.get(o.material.uuid).objects.push(o);
 }));
 function deform(material){
  material.onBeforeCompile=shader=>{shader.uniforms.cityLiftY=uniform;shader.vertexShader=`${gates?'attribute vec2 slide; attribute vec4 gateRim; varying vec4 rimDistances;':''} attribute float cityLiftId; uniform float cityLiftY[${roots.length}];\n`+shader.vertexShader;shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>\nfloat travel = cityLiftY[int(cityLiftId + 0.5)];\n${gates?'travel *= slide.x; rimDistances = gateRim - abs(travel);':''}\ntransformed += vec3(${direction.map(x=>Number(x).toFixed(8)).join(',')}) * travel;`);
   if(gates)shader.fragmentShader='varying vec4 rimDistances;\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>',
    '#include <clipping_planes_fragment>\n if(any(lessThan(rimDistances,vec4(-.002)))) discard;');
  };
  material.customProgramCacheKey=()=>`wander-city-lift-${roots.length}-${direction.join("_")}`;return material;
 }
 const meshes=[],windowLight={value:0};
 for(const entry of batches.values()){
  const geometry=mergeGeometries(entry.geometry,false);if(!geometry)throw Error('Moving city batch attribute mismatch');
  const mesh=new THREE.Mesh(geometry,deform(entry.material.clone()));mesh.material.vertexColors=!gates;if(gates)mesh.material.color.set('#dedcd0');mesh.name='MovingDistricts_'+entry.material.name;mesh.frustumCulled=false;mesh.castShadow=mesh.receiveShadow=true;
  if(entry.material.name.startsWith('M_Central_Recess'))mesh.material.color.setRGB(.135,.185,.22);
  if(gates){
   const mat=mesh.material,move=mat.onBeforeCompile;
   mat.customProgramCacheKey=()=> 'deck024-'+roots.length+'-'+!!gates;
   mat.onBeforeCompile=s=>{
    move(s);
    s.vertexShader='varying vec3 deck;\n'+s.vertexShader.replace('#include <begin_vertex>',
     '#include <begin_vertex>\n deck=vec3(dot(position.xz,vec2(.85446,-.51952)),dot(position.xz,vec2(.51952,.85446)),position.y);');
    if(gates)s.vertexShader='attribute vec2 plate;\n'+s.vertexShader.replace('deck=vec3(dot(position.xz,vec2(.85446,-.51952)),dot(position.xz,vec2(.51952,.85446)),position.y);','deck=vec3(plate,position.y);');
    s.fragmentShader='varying vec3 deck;\n'+s.fragmentShader.replace('#include <color_fragment>',`
     #include <color_fragment>
     if(deck.z<650.19){
      vec2 size=vec2(12.,18.);
      vec2 p=abs(fract(deck.xy/size+.5)-.5)*size;
      float aa=max(.035,length(fwidth(deck.xy))*.54);
      float seam=1.-smoothstep(.09,.09+aa,min(p.x,p.y));
      float bolt=1.-smoothstep(.15,.15+aa,length(p-vec2(.56)));
      float slot=(1.-smoothstep(.16,.16+aa,abs(p.x-1.1)))*(1.-smoothstep(1.65,1.65+aa,abs(p.y-6.)));
      float fade=min(1.,.29/aa);
      diffuseColor.rgb*=1.-fade*max(.36*seam,max(.58*bolt,.32*slot));
     }`);
   };
  }
  if(entry.material.name.startsWith('M_Lift_Glass')){
   const m=mesh.material,move=m.onBeforeCompile;
   m.roughness=.34; m.color.setRGB(.063,.105,.144);
   m.customProgramCacheKey=()=> 'lift-glass-019-'+roots.length;
   m.onBeforeCompile=s=>{
    move(s);
    s.uniforms.roomDensityScale=roomDensityScale;
    s.uniforms.centralNight=homeLight;
    s.uniforms.windowLight=windowLight;
    // Original coordinates keep occupied rooms fixed to their moving facade.
    s.vertexShader='varying vec3 room; varying vec3 blockPos; varying float sunk;\n'+s.vertexShader.replace('#include <begin_vertex>',
     '#include <begin_vertex>\n sunk=-cityLiftY[int(cityLiftId+.5)]; blockPos=position; room=vec3(dot(position.xz,normal.zx*vec2(1.,-1.)),position.y-650.,dot(position.xz,normal.xz));');
    s.fragmentShader='uniform float windowLight,roomDensityScale,centralNight; varying vec3 room; varying vec3 blockPos; varying float sunk;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',`
     #include <emissivemap_fragment>
     float wall=floor(room.z*.21+.13);
     float sector=floor((room.y+mod(wall,17.))/46.);
     float seed=fract(sin(wall*2.371+sector*5.12)*327.3);
     float suite=fract(sin(floor(room.x/5.8)*5.63+floor(room.y/6.)*2.9+wall)*217.9);
     float mull=1.-smoothstep(.03,.08,abs(fract(room.x/2.6)-.5));
     mull*=1.-smoothstep(.3,1.8,fwidth(room.x));
     float density=(.027+.088*step(.65,seed))*roomDensityScale;
     float night=smoothstep(.30,.65,centralNight);
     float litFloor=step(.54,fract(sin(floor(room.y/6.)*4.73+wall*.28)*317.4));
     density=mix(density,.22+.21*seed+.19*litFloor,night);
     float occupied=step(1.-density,suite);

     vec3 bulb=mix(vec3(1.,.66,.30),vec3(.67,.83,1.),step(.77,fract(wall*.431)));
     diffuseColor.rgb*=mix(.62,1.26,seed)*(1.-.65*mull);
     float startOff=(.07+.25*fract(wall*.183+floor(room.y/6.)*.381))*max(6.,room.y);
     float floorPower=1.-smoothstep(startOff,startOff+max(3.,room.y*.25),sunk);
     totalEmissiveRadiance+=bulb*floorPower*windowLight*(occupied*(.36+.32*suite))*(1.-.9*mull);
    `);
   };
  }
  mesh.customDepthMaterial=deform(new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking}));mesh.customDistanceMaterial=deform(new THREE.MeshDistanceMaterial());scene.add(mesh);meshes.push(mesh);
  entry.objects.forEach(o=>o.parent?.remove(o));entry.geometry.forEach(g=>g.dispose());
 }
 return {offsets,meshes,windowLight};
}
