import * as T from 'three';

// Blender-baked, seamless linear data: dust, vertical runoff, exposed primer.
let mask,ready;
const treated=new WeakSet();
export function weatherPaint(material){
 if(!material?.isMeshStandardMaterial||treated.has(material))return material;
 if(!mask){
  ready=new Promise((resolve,reject)=>{
   mask=new T.TextureLoader().load('/models/facility-wear.png',resolve,undefined,reject);
  });
  mask.wrapS=mask.wrapT=T.RepeatWrapping;mask.anisotropy=4;
 }
 treated.add(material);
 const prior=material.onBeforeCompile,cache=material.customProgramCacheKey();
 material.customProgramCacheKey=()=>cache+'blender-facility-enamel-v2'+Boolean(material.userData.varyFinishByInstance);
 material.metalness=0;
 material.onBeforeCompile=(shader,renderer)=>{
  prior.call(material,shader,renderer);
  shader.uniforms.facilityMask={value:mask};
  const vary='varying vec3 enamelPoint,enamelNormal; varying vec2 wearOffset;\n';
  shader.vertexShader=vary+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   enamelPoint=position;enamelNormal=normal;wearOffset=vec2(0.);
   ${material.userData.varyFinishByInstance?`// These batches have stable slots, including during retraction.
   float slot=float(gl_InstanceID)+1.;
   wearOffset=fract(slot*vec2(.75487767,.56984029));`:''}
   #ifdef USE_INSTANCING
    enamelPoint*=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
   #endif
  `);
  shader.fragmentShader=vary+'uniform sampler2D facilityMask;\n'+shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
   #include <roughnessmap_fragment>
   {
    vec3 p=enamelPoint,n=normalize(enamelNormal);
    float top=clamp(n.y,0.,1.),side=1.-smoothstep(.40,.88,abs(n.y));
    vec2 wall=vec2(abs(n.x)>abs(n.z)?p.z:p.x,p.y);
    vec2 uv=mix(p.xz,wall,side);
    vec3 broad=texture2D(facilityMask,uv/14.+wearOffset).rgb;
    vec3 fine=texture2D(facilityMask,uv/3.1+vec2(.23,.47)+wearOffset.yx*1.73).rgb;
    float foot=(1.-smoothstep(.2,2.8,p.y))*side;
    float drip=side*broad.g*(.36+.64*broad.r);
    float chalk=broad.r*(.18+.15*top);
    float dirt=.44*drip+.28*foot*fine.r+.13*fine.b;
    diffuseColor.rgb*=1.-dirt;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.38,.355,.29),chalk*(.42+.58*fine.r));
    float pit=smoothstep(.68,.96,fine.b)*smoothstep(.55,.9,broad.g);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.128,.078,.049),pit*(.17+.21*foot));
    roughnessFactor=clamp(.54+.14*roughnessFactor+.18*broad.r+.12*drip+.10*fine.b,.52,.97);
   }
  `);
 };
 material.needsUpdate=true;
 return material;
}
export async function weatherEquipment(root,numberInk){
 root.traverse(mesh=>{
  if(mesh.isInstancedMesh&&mesh.material!==numberInk)weatherPaint(mesh.material);
 });
 await ready;
}
