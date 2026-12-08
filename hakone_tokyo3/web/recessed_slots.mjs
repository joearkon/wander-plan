import * as T from 'three';

const ease=T.MathUtils.smootherstep;
export const openSlot=f=>ease(f,.14,.32);
export const liftThroughSlot=f=>ease(f,.52,1);

// Both pairs slide into pockets inside the footprint. Clip the part of each
// moving leaf that has already passed behind its jamb.
export function recessedSlots(parent,sites,closedSurface=false){
 const geometry=new T.BoxGeometry(1,1,1),count=sites.length*5;
 const carriage=new T.InstancedBufferAttribute(new Float32Array(count),1);
 geometry.setAttribute('carriageRise',carriage);
 // Ground-backed openings expose the original scene surface outside the moving seam.
 const aperture=new T.InstancedBufferAttribute(new Float32Array(count*4),4);
 geometry.setAttribute('surfaceWindow',aperture);
 const material=new T.MeshStandardMaterial({roughness:.88,metalness:.18});
 const batch=new T.InstancedMesh(geometry,material,count);
 batch.name='Recessed lift openings';batch.frustumCulled=false;batch.receiveShadow=true;
 const pose=new T.Object3D(),hidden=new T.Matrix4().makeScale(0,0,0);
 const previous=new Float64Array(sites.length).fill(-1);
 const palette=[0x10161a,0x616a69,0x616a69,0x666358,0x666358].map(c=>new T.Color(c));
 material.onBeforeCompile=shader=>{
  const shaftVary='varying vec3 surfaceCut; varying vec3 shaftRay; varying vec2 shaftSize; varying float shaftRise;\n';
  shader.vertexShader=shaftVary+'attribute vec4 surfaceWindow; attribute float carriageRise; varying vec3 leafPos; varying float leafLayer;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   surfaceCut=vec3(position.z*surfaceWindow.y+surfaceWindow.z,surfaceWindow.x,surfaceWindow.w);leafPos=position;leafLayer=mod(float(gl_InstanceID),5.);
   if(leafLayer<.5){
    mat4 m=modelMatrix*instanceMatrix;
    vec3 delta=(m*vec4(position,1.)).xyz-cameraPosition;
    shaftRay=vec3(dot(delta,normalize(m[0].xyz)),dot(delta,normalize(m[1].xyz)),dot(delta,normalize(m[2].xyz)));
    shaftSize=vec2(length(m[0].xyz),length(m[2].xyz));shaftRise=carriageRise;
   }`);
  shader.fragmentShader=shaftVary+'varying vec3 leafPos; varying float leafLayer;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   if(abs(surfaceCut.x)>surfaceCut.y){
    if(leafLayer>.5)discard;
    // Only the newly exposed vertical lip occludes the original terrain during the drop.
    vec2 bounds=shaftSize*.5,entry=leafPos.xz*shaftSize;
    vec2 edge=mix(-bounds,bounds,step(vec2(0.),shaftRay.xz));
    vec2 hit=abs(edge-entry)*max(.001,-shaftRay.y)/max(abs(shaftRay.xz),vec2(.0001));
    if(min(hit.x,hit.y)>surfaceCut.z)discard;
   }
   if(leafLayer>.5 && leafLayer<2.5){
    vec2 uv=leafPos.xz+.5;
    float rim=smoothstep(.018,.035,min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y)));
    float ribs=smoothstep(.39,.48,abs(fract(uv.x*4.)-.5));
    diffuseColor.rgb*=mix(.45,1.,rim)*(1.-.23*ribs);
   }`);
  // Trace each view ray into the shaft so the existing terrain beneath the opening
  // cannot fill the well. All distances are in the local frame of this particular pit.
  shader.fragmentShader=shader.fragmentShader.replace('#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>
   if(leafLayer<.5){
    vec2 halfSize=shaftSize*.5,entry=leafPos.xz*shaftSize;
    vec3 ray=normalize(shaftRay);float down=max(.001,-ray.y);
    vec2 edge=mix(-halfSize,halfSize,step(vec2(0.),ray.xz));
    vec2 sideDist=abs(edge-entry)/max(abs(ray.xz),vec2(.0001));
    float wall=min(sideDist.x,sideDist.y);
    float depth=min(shaftSize.x,shaftSize.y)*.68;
    float platenDepth=mix(depth*.85,.025,shaftRise);
    vec2 deck=entry+ray.xz*(platenDepth/down);
    vec2 clearance=halfSize-abs(deck);
    bool platform=min(clearance.x,clearance.y)>.24 && platenDepth/down<wall;
    if(platform){
     float edgeDist=min(clearance.x,clearance.y)-.24;
     float joint=min(abs(abs(deck.x)-halfSize.x*.47),abs(deck.y));
     float groove=smoothstep(.025,.055+fwidth(joint),joint);
     vec2 bolt=mod(deck+.7,1.4)-.7;
     vec3 steel=mix(vec3(.055,.075,.086),vec3(.24,.29,.30),groove);
     steel*=mix(.56,1.,smoothstep(.035,.08,length(bolt)));
     if(edgeDist<.17)steel=mix(vec3(.10,.092,.061),vec3(.45,.30,.09),step(.5,fract((deck.x+deck.y)*1.1)));
     diffuseColor.rgb=steel*(.62+.38*shaftRise);
    }else if(wall<depth/down){
     vec2 hit=entry+ray.xz*wall;float below=down*wall;
     float along=sideDist.x<sideDist.y?hit.y:hit.x;
     float rail=abs(mod(along+1.6,3.2)-1.6);
     vec3 lining=mix(vec3(.074,.094,.11),vec3(.25,.30,.31),1.-smoothstep(.07,.16,rail));
     lining*=mix(.55,1.,smoothstep(.018,.07,abs(mod(below+.61,1.22)-.61)));
     diffuseColor.rgb=lining*mix(.98,.43,below/depth);
     float lamp=(1.-smoothstep(.055,.13,abs(below-depth*.30)))
                *(1.-smoothstep(.38,.53,abs(mod(along+1.6,3.2)-1.6)));
     totalEmissiveRadiance+=vec3(1.5,.68,.18)*lamp;
    }else diffuseColor.rgb=vec3(.025,.033,.039);
    roughnessFactor=.73;metalnessFactor=.22;
   }`);
 };
 for(let k=0;k<count;k++)batch.setColorAt(k,palette[k%5]);
 parent.add(batch);
 function set(i,f){
  if(previous[i]===f)return;
  previous[i]=f;
  carriage.setX(i*5,liftThroughSlot(f));carriage.needsUpdate=true;
  const [x,y,z,yaw,w,d]=sites[i],drop=ease(f,0,.14),surface=openSlot(f),armor=ease(f,.32,.52);
  for(let k=0;k<5;k++){
   const idx=i*5+k,outer=k>=3,opening=outer?surface:armor;
   if((!closedSurface&&(outer||f<=0||(k>0&&surface<=0)))||(k>0&&opening>=1)){batch.setMatrixAt(idx,hidden);continue;}
   const side=k%2?-1:1;
   const span=k===0?d:d*.5*(1-opening);
   const offset=k===0?0:side*(d-span)*.5;
   aperture.setXYZW(idx,closedSurface?1:surface*.5,span/d,offset/d,drop*Math.min(w,d)*.09);
   const top=k===0?-.055:outer?.18-.13*drop:-.015;
   const thickness=k===0?.03:outer?.09:.65;
   pose.position.set(x+Math.sin(yaw)*offset,y+top-thickness/2,z+Math.cos(yaw)*offset);
   pose.rotation.y=yaw;pose.scale.set(w,thickness,span);pose.updateMatrix();batch.setMatrixAt(idx,pose.matrix);
  }
  aperture.needsUpdate=true;batch.instanceMatrix.needsUpdate=true;
 }
 function all(f){for(let i=0;i<sites.length;i++)set(i,f);}
 all(0);
 return {set,all};
}
