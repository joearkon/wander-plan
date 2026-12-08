import * as THREE from 'three';
import {collectorNormal} from './solar_math.mjs';
export function installCollectors(scene,city,meta,renderer,sun,cloudSky){
 const lensMaterial=new THREE.MeshStandardMaterial({color:'#703e56',roughness:.2,emissive:'#ff503d'});
 city.traverse(o=>{if(o.name.startsWith('SM_Collector_Inlet_Lenses'))o.material=lensMaterial;});
 const sites=meta.collectors||[];if(!sites.length)return {update(){},setRays(){},debug:()=>[]};
 // Soft optical bloom at each physical lens, depth-tested against the rotating cheeks.
 const centers=[];
 for(const s of sites)for(const [r,count] of [[0,1],[8,6],[16,12]])for(let j=0;j<count;j++){
  const a=2*Math.PI*j/count;
  centers.push(s.receiver[0]+r*Math.cos(a),s.receiver[1]+9.4*(r/30)**2+.32,s.receiver[2]-r*Math.sin(a));
 }
 const glow=new THREE.Points(new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute(centers,3)),
  new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
   uniforms:{gain:{value:0},heightPx:{value:1}},
   vertexShader:`#include <common>
   #include <logdepthbuf_pars_vertex>
   uniform float heightPx;
   void main(){
    vec4 eye=modelViewMatrix*vec4(position,1.);
    eye.z+=1.5;
    gl_Position=projectionMatrix*eye;
    gl_PointSize=clamp(7.*heightPx*projectionMatrix[1][1]/max(1.,-eye.z),1.,192.);
    #include <logdepthbuf_vertex>
   }`,
   fragmentShader:`#include <logdepthbuf_pars_fragment>
   uniform float gain;
   void main(){
    #include <logdepthbuf_fragment>
    float r=length(gl_PointCoord-.5)*2.;
    gl_FragColor=vec4(vec3(1.,.24,.31)+vec3(.5)*exp(-55.*r*r),gain*exp(-5.*r*r));
   }`
  }));
 scene.add(glow);
 const heads=sites.map(s=>city.getObjectByName(`GR_SolarHead_${String(s.id).padStart(2,'0')}`));
 const frame0=city.getObjectByName('SM_SolarFrame_00'),mirror0=city.getObjectByName('SM_SolarMirror_00');
 if(!frame0||!mirror0||heads.some(h=>!h))throw Error('Incomplete solar collector assembly');
 const localGeometry=o=>{const g=o.geometry.clone();const m=heads[0].matrixWorld.clone().invert().multiply(o.matrixWorld);return g.applyMatrix4(m);};
 const mirrorMaterial=new THREE.MeshStandardMaterial({color:'#e2ebef',metalness:.96,roughness:.105,envMapIntensity:1.28,emissive:'#fff0d5',emissiveIntensity:.8});
 const edge={value:0};
 const sunlightUniform={value:new THREE.Vector3(0,1,0)};
 // Film-style emphasis is restricted to sun-facing reflector surfaces. This is
 // a visual cue, not a photometric caustics simulation.
 mirrorMaterial.onBeforeCompile=shader=>{shader.uniforms.uEdge=edge;
 shader.vertexShader='varying float panelHeight; varying float panelAcross;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\npanelHeight=(position.y+115.)/230.; panelAcross=position.x/8.;');
 shader.fragmentShader='varying float panelHeight; varying float panelAcross; uniform float uEdge;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`float lit=smoothstep(uEdge-.14,uEdge+.13,panelHeight);
 outgoingLight=mix(vec3(.031,.034,.075)+outgoingLight*.035,outgoingLight,lit);
 float cell=abs(fract(panelHeight*18.+.5)-.5);
 outgoingLight*=mix(.78,1.,smoothstep(.003,.009+fwidth(panelHeight)*18.,cell));
 float vertical=abs(fract(panelAcross+.5)-.5);
 outgoingLight*=mix(.80,1.,smoothstep(0.,.014+fwidth(panelAcross),vertical));
 #include <opaque_fragment>`);
 shader.uniforms.uCollectorSun=sunlightUniform;shader.fragmentShader='uniform vec3 uCollectorSun;\n'+shader.fragmentShader;shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance *= max(0.0, dot(inverseTransformDirection(normal, viewMatrix), uCollectorSun));');};
 mirrorMaterial.customProgramCacheKey=()=> 'collector-sun-facing-emphasis-v1';
 const frame=new THREE.InstancedMesh(localGeometry(frame0),frame0.material,sites.length),mirror=new THREE.InstancedMesh(localGeometry(mirror0),mirrorMaterial,sites.length);
 // The top lattice follows the same pivot and scale as its mirror.
 const pos=mirror.geometry.getAttribute('position');
 mirror.geometry.computeBoundingBox();
 const bounds=mirror.geometry.boundingBox, top=[];
 for(let i=0;i<pos.count;i++){
  const v=new THREE.Vector3().fromBufferAttribute(pos,i);
  if(v.y>bounds.max.y-(bounds.max.y-bounds.min.y)*.1)top.push(v);
 }
 const roof=new THREE.Box3().setFromPoints(top),extent=roof.getSize(new THREE.Vector3());
 const axis=extent.x>extent.z?'x':'z';
 const roofEdge=[];
 for(let i=0;i<=10;i++){
  const station=roof.min[axis]+extent[axis]*i/10;
  const near=top.filter(v=>Math.abs(v[axis]-station)<=extent[axis]*.051);
  if(near.length)roofEdge.push(near.reduce((a,b)=>a.y>b.y?a:b).clone());
 }
 const bars=[],up=new THREE.Vector3(0,Math.min(2,extent[axis]*.031),0);
 function bar(a,b){bars.push(a.x,a.y,a.z,b.x,b.y,b.z)}
 for(let i=1;i<roofEdge.length;i++){
  const a=roofEdge[i-1],b=roofEdge[i],c=a.clone().add(up),d=b.clone().add(up);
  bar(a,b);bar(c,d);bar(a,c);bar(i%2?a:c,i%2?d:b);
  if(i===roofEdge.length-1)bar(b,d);
 }
 const lattice=new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute(bars,3));
 const steel=new THREE.LineBasicMaterial({color:0x656a70});
 const trusses=sites.map(()=>{const obj=new THREE.LineSegments(lattice,steel);scene.add(obj);return obj;});
 const ringMaterial=new THREE.MeshStandardMaterial({color:0x667275,roughness:.7,metalness:.42});
 const rim=new THREE.TorusGeometry(27,.24,6,84);rim.rotateX(-Math.PI/2);
 for(const s of sites){const ring=new THREE.Mesh(rim,ringMaterial);ring.position.fromArray(s.receiver);ring.position.y+=7.9;scene.add(ring);}
 frame.material=frame.material.clone();frame.material.color.set('#525b76');
 frame.name='Solar_Articulated_Frames';mirror.name='Solar_Curved_Reflectors';frame.castShadow=true;frame.receiveShadow=true;mirror.castShadow=true;mirror.receiveShadow=false;frame.frustumCulled=mirror.frustumCulled=false;scene.add(frame,mirror);
 heads.forEach(h=>h.parent.remove(h));
 const rays=new THREE.LineSegments(new THREE.BufferGeometry(),new THREE.LineBasicMaterial({color:'#ffd391',transparent:true,opacity:.6,toneMapped:false}));rays.name='Collector_Center_Ray_Guide';rays.visible=false;scene.add(rays);
 const pmrem=new THREE.PMREMGenerator(renderer);let envTarget=null,showRays=false,daylight=true,plans=[],lastEnv=-1e9,first=true;
 const rotations=sites.map(()=>new THREE.Quaternion()),targets=sites.map(()=>new THREE.Quaternion());
 let lightDirection=new THREE.Vector3(0,1,0);
 const cube=new THREE.WebGLCubeRenderTarget(64,{type:THREE.HalfFloatType});
 const probe=new THREE.CubeCamera(.1,100,cube);
 probe.position.fromArray(sites[0].pivot);
 let activeMood='day';
 function environment(){
  cloudSky.captureCollectorSky(probe,activeMood);
  envTarget=pmrem.fromCubemap(cube.texture,envTarget||undefined);
  if(mirrorMaterial.envMap!==envTarget.texture){
   mirrorMaterial.envMap=envTarget.texture;mirrorMaterial.needsUpdate=true;
  }
  lastEnv=performance.now();
 }
 function update(mood,sky,slow=false,seconds=null){
  daylight=!['night','midnight','blue'].includes(mood);const direction=sun.position.clone().sub(sun.target.position).normalize();lightDirection.copy(direction);sunlightUniform.value.copy(direction);mirrorMaterial.emissiveIntensity=daylight?.52:0;edge.value=!daylight?1.2:seconds!=null?1.14-1.32*THREE.MathUtils.smoothstep(seconds,8,21):mood==="dawn"?.37:-.18;
  plans=sites.map((s,i)=>{
   const parked=1.95;
   let yaw=daylight?Math.atan2(direction.x,direction.z):parked;
   if(seconds!=null && seconds<13)
    yaw=THREE.MathUtils.lerp(parked,Math.atan2(direction.x,direction.z),THREE.MathUtils.smoothstep(seconds,6,13));
   targets[i].setFromAxisAngle(new THREE.Vector3(0,1,0),yaw);
   if(first||seconds!=null)rotations[i].copy(targets[i]);
   return {active:daylight,pivot:s.pivot,receiver:s.receiver};
  });
  lensMaterial.emissiveIntensity=!daylight?0:seconds==null?3.4:3.4*THREE.MathUtils.smoothstep(seconds,20,24);
  first=false;rays.visible=showRays&&daylight;if(!slow||performance.now()-lastEnv>1800){activeMood=mood;environment();}
 }
 function tick(dt){
  if(performance.now()-lastEnv>8000)environment();
  glow.material.uniforms.gain.value=lensMaterial.emissiveIntensity*.17;
  glow.material.uniforms.heightPx.value=renderer.domElement.height;
  const dummy=new THREE.Object3D(),points=[];
  sites.forEach((s,i)=>{
   rotations[i].slerp(targets[i],1-Math.exp(-dt*1.5));dummy.scale.set(1,s.scale??1,1);dummy.position.fromArray(s.pivot);dummy.quaternion.copy(rotations[i]);dummy.updateMatrix();trusses[i].position.copy(dummy.position);trusses[i].quaternion.copy(dummy.quaternion);trusses[i].scale.copy(dummy.scale);frame.setMatrixAt(i,dummy.matrix);mirror.setMatrixAt(i,dummy.matrix);
   const n=new THREE.Vector3(0,0,1).applyQuaternion(rotations[i]);
   const center=new THREE.Vector3(...s.pivot).addScaledVector(n,-(s.orbit||0));
   const plan=collectorNormal(center.clone().addScaledVector(lightDirection,1e6).toArray(),center.toArray(),s.receiver);
   if(showRays)points.push(...center.clone().addScaledVector(lightDirection,260).toArray(),...center.toArray(),...center.toArray(),...s.receiver);
   Object.assign(plans[i],plan,{actualNormal:n.toArray(),mirrorCenter:center.toArray(),lensPower:lensMaterial.emissiveIntensity});
  });
  frame.instanceMatrix.needsUpdate=mirror.instanceMatrix.needsUpdate=true;
  if(showRays){const attr=rays.geometry.getAttribute('position');if(attr&&attr.count*3===points.length){attr.array.set(points);attr.needsUpdate=true;}else rays.geometry.setAttribute('position',new THREE.Float32BufferAttribute(points,3));rays.geometry.computeBoundingSphere();}
 }
 return {update,tick,setRays(on){showRays=on;rays.visible=showRays&&daylight;},debug:()=>plans};
}
