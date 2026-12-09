import * as T from 'three';
const vertexShader=`varying vec2 uvSky;
void main(){uvSky=uv;gl_Position=vec4(position.xy,1.,1.);}`;
const fragmentShader=`
precision highp sampler3D;
varying vec2 uvSky;
uniform sampler3D field;
uniform mat4 basis,inv;
uniform vec3 eye,light,horizon,zenith,shade,lit;
uniform float clock,cover,solar,evening;
uniform vec3 settingSun;
float noiseAt(vec3 p){return texture(field,p).r;}
float shape(vec3 p){
 float h=(p.y-3.05)/1.75;
 vec3 q=p*vec3(.078,.092,.078);
 float n=noiseAt(q)+.43*(noiseAt(q*2.83+vec3(0.,clock*.00038,0.))-.5);
 return n-cover-.32*h*h-.19*exp(-h*16.)-.38*smoothstep(.8,1.,h);
}
void main(){
 vec3 rd=normalize(mat3(basis)*(inv*vec4(uvSky*2.-1.,1.,1.)).xyz);
 vec3 discDirection=mix(light,normalize(settingSun-eye),evening);
 float angle=distance(rd,discDirection);
 vec3 sky=mix(horizon,zenith,1.-exp(-max(rd.y,0.)*7.));
 float sunlight=solar*smoothstep(-.005,.01,light.y);
 vec3 halo=mix(vec3(1.,.73,.43),vec3(.94,.94,.86),smoothstep(.04,.43,light.y));
 sky=mix(sky,halo,sunlight*(.19*exp(-angle*7.)+.28*exp(-angle*46.)));
 float aa=clamp(fwidth(angle)*.55,.0003,.002);
 float radius=mix(.00465,.012,evening);
 float disk=1.-smoothstep(radius-aa,radius+aa,angle);
 sky+=evening*(vec3(1.75,.23,.014)*exp(-angle*9.)+vec3(3.2,1.1,.09)*exp(-angle*45.));
 sky=mix(sky,mix(vec3(1.,.99,.91),vec3(7.,4.8,1.8),evening),sunlight*disk);
 float nearT=(3.05-eye.y)/max(.001,rd.y);
 float farT=min(72.,(4.8-eye.y)/max(.001,rd.y));
 vec3 sum=vec3(0.);float trans=1.;
 if(cover<1.5 && rd.y>0. && farT>nearT){
  float stepT=(farT-nearT)/48.;
  float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
  vec3 origin=eye-vec3(.042,0.,.019)*clock;
  for(int i=0;i<48;i++){
   float t=nearT+(float(i)+jitter)*stepT;
   vec3 p=origin+t*rd;
   float den=shape(p);
   if(den<-.13)continue;
   den+=.23*(noiseAt(p*.83+clock*.001)-.5)+.10*(noiseAt(p*2.34)-.5);
   den=max(den,0.)*smoothstep(3.05,3.18,p.y)*(1.-smoothstep(4.65,4.8,p.y));
   if(den<=0.)continue;
   float shadow=max(0.,shape(p+light*.24))*.38+max(0.,shape(p+light*.76))*.82;
   float glow=exp(-shadow*10.);
   float strength=.11+.71*glow+.16*smoothstep(3.1,4.5,p.y);
   vec3 color=mix(shade,lit,strength)+solar*lit*.48*glow*exp(-angle*4.);
   color=mix(sky,color,exp(-t*.011)*(1.-smoothstep(38.,72.,t)));
   float opacity=1.-exp(-den*stepT*17.);
   sum+=trans*opacity*color;
   trans*=1.-opacity;
   if(trans<.012)break;
  }
 }
 gl_FragColor=vec4(sum+trans*sky,1.);
}`;
const palettes={
 day:['a5d6ed','1275bb','7397b3','fffef8',1],
 violetRim:['ad86b6','444a92','695885','c7a5c4',1],
 rimDawn:['efbf95','596287','776e8a','ffdaa1',1],
 dawn:['c0d6e1','366faf','8697af','ffebc9',.85],
 sunset:['912008','641909','52120b','fb6618',1],
 blue:['a097bd','313d88','414878','afacda',0],
 midnight:['172b40','040914','0b1320','344257',0],
 night:['45557f','111936','202847','59658b',0]
};
export function clouds(renderer,scene,camera,sun,settingSun){
 const u={};for(const k of ['field','basis','inv','clock','cover','solar','evening'])u[k]={value:null};
 const names=['horizon','zenith','shade','lit'];
 for(const k of ['eye','light','settingSun',...names])u[k]={value:new T.Vector3()};
 for(const p of Object.values(palettes))for(let i=0;i<4;i++)p[i]=new T.Vector3(...p[i].match(/../g).map(x=>parseInt(x,16)/255));
 u.settingSun.value.fromArray(settingSun).multiplyScalar(.001); // World coordinates in the cloud volume (kilometres).
 const rt=new T.WebGLRenderTarget(1,1,{depthBuffer:false,type:renderer.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType});
 const skyScene=new T.Scene(),geo=new T.PlaneGeometry(2,2);
 function quad(parent,fragmentShader,uniforms){
  const mesh=new T.Mesh(geo,new T.ShaderMaterial({vertexShader,fragmentShader,uniforms,depthWrite:false,depthTest:false}));
  mesh.frustumCulled=false;mesh.renderOrder=-998;parent.add(mesh);return mesh;
 }
 const skyQuad=quad(skyScene,fragmentShader,u);
 const screen=quad(scene,'varying vec2 uvSky;uniform sampler2D imageSky;void main(){gl_FragColor=texture2D(imageSky,uvSky);}',{imageSky:{value:rt.texture}});
 screen.visible=false;
 const mode=document.querySelector('#cloudMode'),speed=document.querySelector('#cloudSpeed');
 fetch('/models/cloud025.bin').then(r=>r.arrayBuffer()).then(buf=>{
  if(buf.byteLength!==64**3)throw Error('Invalid cloud volume');
  const tex=new T.Data3DTexture(new Uint8Array(buf),64,64,64);
  tex.format=T.RedFormat;tex.minFilter=tex.magFilter=T.LinearFilter;
  tex.wrapS=tex.wrapT=tex.wrapR=T.RepeatWrapping;tex.needsUpdate=true;u.field.value=tex;
 }).catch(e=>{mode.value='off';mode.disabled=true;console.warn(e);});
 const last=new T.Matrix4(),dir=new T.Vector3(),size=new T.Vector2();
 let stamp=-Infinity,key='';
 const reflected=quad(scene,fragmentShader.replace('vec4(sum+trans*sky,1.)','vec4(pow(max(sum+trans*sky,vec3(0.)),vec3(2.2)),1.)'),
  {...u,eye:{value:new T.Vector3()},basis:{value:null},inv:{value:null}});
 reflected.visible=false;
 function mirrorSky(cam,tod,draw){
  const visible=screen.visible;
  screen.visible=false;
  reflected.visible=!!u.field.value;
  const v=reflected.material.uniforms;
  v.basis.value=cam.matrixWorld;v.inv.value=camera.projectionMatrixInverse;
  v.eye.value.copy(cam.position).multiplyScalar(.001);
  const [a,b,f]=api.blend||[tod,tod,0];
  names.forEach((n,i)=>u[n].value.lerpVectors(palettes[a][i],palettes[b][i],f));
  u.evening.value=T.MathUtils.lerp(Number(a==='sunset'),Number(b==='sunset'),f);
  u.solar.value=T.MathUtils.lerp(palettes[a][4],palettes[b][4],f);
  u.light.value.subVectors(sun.position,sun.target.position).normalize();
  
  u.clock.value=api.time;u.cover.value=api.cover;
  try{draw()}finally{screen.visible=visible;reflected.visible=false}
 }
 let activeTime='day';
 function cloudThreshold(){
  if(mode.value==='off')return 2;
  const [a,b,f]=api.blend||[activeTime,activeTime,0];
  const clearOffset=t=>t==='dawn'?.11:t==='day'?.07:0;
  return Number(mode.value)+T.MathUtils.lerp(clearOffset(a),clearOffset(b),f);
 }
 // Capture only the atmospheric sky for all six reflectors, using the same
 // cloud volume, wind clock, weather and sun as the camera and lake.
 function captureCollectorSky(probe,tod){
  const basis=u.basis.value,inv=u.inv.value,eye=u.eye.value.clone();
  const before=skyQuad.onBeforeRender;
  try{
   mirrorSky(probe.children[0],tod,()=>{
    u.eye.value.copy(probe.position).multiplyScalar(.001);
    skyQuad.onBeforeRender=(_r,_s,face)=>{
     u.basis.value=face.matrixWorld;u.inv.value=face.projectionMatrixInverse;
     skyQuad.material.uniformsNeedUpdate=true;
    };
    probe.update(renderer,skyScene);
   });
  }finally{
   skyQuad.onBeforeRender=before;u.basis.value=basis;u.inv.value=inv;u.eye.value.copy(eye);
  }
 }
 const api={captureCollectorSky,mirrorSky,field:u.field,get cover(){return cloudThreshold()},time:0,blend:null,update(now,dt,tod){
  activeTime=tod;
  if(mode.value!=='off')api.time+=dt*Number(speed.value);
  camera.getWorldDirection(dir);
  screen.visible=!!u.field.value&&dir.y>-Math.sin(camera.fov*Math.PI/360);
  if(!screen.visible){key='';return false;}
  renderer.getDrawingBufferSize(size);
  const scale=Math.min(.5,800/size.x,500/size.y);
  rt.setSize(Math.ceil(size.x*scale),Math.ceil(size.y*scale));
  const next=[camera.fov,camera.aspect,mode.value,tod,!!api.blend,rt.width,rt.height].join();
  if(key===next&&last.equals(camera.matrixWorld)&&
     (now-stamp<80||(!api.blend&&u.clock.value===api.time&&speed.value==='0')))return true;
  stamp=now;key=next;last.copy(camera.matrixWorld);
  u.basis.value=camera.matrixWorld;u.inv.value=camera.projectionMatrixInverse;
  u.eye.value.copy(camera.position).multiplyScalar(.001);
  u.light.value.subVectors(sun.position,sun.target.position).normalize();
  
  const [a,b,f]=api.blend||[tod,tod,0];
  names.forEach((n,i)=>u[n].value.lerpVectors(palettes[a][i],palettes[b][i],f));
  u.evening.value=T.MathUtils.lerp(Number(a==='sunset'),Number(b==='sunset'),f);
  u.solar.value=T.MathUtils.lerp(palettes[a][4],palettes[b][4],f);
  u.clock.value=api.time;u.cover.value=api.cover;
  const previous=renderer.getRenderTarget(),shadows=renderer.shadowMap.enabled;
  renderer.shadowMap.enabled=false;renderer.setRenderTarget(rt);renderer.render(skyScene,camera);
  renderer.setRenderTarget(previous);renderer.shadowMap.enabled=shadows;
  return true;
 }};
 return api;
}
