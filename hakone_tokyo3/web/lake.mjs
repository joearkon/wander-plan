import * as T from 'three';

// Reflect the actual shore through the lake plane. Keep the last projection
// paired with its texture between updates so the reflection stays anchored.
export function lake(mesh,sun,sky,state){
 mesh.updateWorldMatrix(true,false);
 const lakeLevel=new T.Vector3().fromBufferAttribute(mesh.geometry.attributes.position,0).applyMatrix4(mesh.matrixWorld).y;
 const rt=new T.WebGLRenderTarget(640,400),cam=new T.PerspectiveCamera();
 const plane=new T.Plane(),clip=new T.Vector4(),q=new T.Vector4(),up=new T.Vector3(0,1,0);
 const proj=new T.Matrix4(),dir=new T.Vector3(),u={
  shoreMask:{value:mesh.userData.shoreMask},shoreDomain:{value:mesh.userData.shoreDomain},image:{value:rt.texture},mirror:{value:proj},time:{value:0},
  light:{value:new T.Vector3()},tint:{value:sun.color},day:{value:1},mist:{value:1}
 };
 mesh.material=new T.ShaderMaterial({uniforms:u,side:T.DoubleSide,vertexShader:`
 #include <common>
 #include <logdepthbuf_pars_vertex>
 varying vec3 point;
 void main(){
  point=(modelMatrix*vec4(position,1.)).xyz;
  gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
  #include <logdepthbuf_vertex>
 }`,fragmentShader:`
 #include <logdepthbuf_pars_fragment>
 varying vec3 point;
 uniform sampler2D image,shoreMask;
 uniform vec4 shoreDomain;
 uniform mat4 mirror;
 uniform float time,day,mist;
 uniform vec3 light,tint;
 float hash(vec2 p){vec3 v=fract(p.xyx*vec3(.1031,.1030,.0973));v+=dot(v,v.yzx+33.33);return fract((v.x+v.y)*v.z);}
 float noise(vec2 p){
  vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
 }
 void main(){
  #include <logdepthbuf_fragment>
  vec3 eye=normalize(cameraPosition-point);
  vec2 p=point.xz;
  float footprint=max(length(dFdx(p)),length(dFdy(p)));
  vec2 flow=vec2(time*.75,-time*.3);
  vec2 bend=vec2(noise(p*.008+flow*.005),noise(p*.011-flow*.007+25.));
  vec2 wavePoint=p+19.*bend;
  float gust=noise(p*.004+flow*.012);
  // Short, crossing wavelets soften with their projected pixel footprint.
  vec2 k1=vec2(.21,.11),k2=vec2(-.13,.27),k3=vec2(.51,-.39);
  vec2 slope=.037*normalize(k1)*cos(dot(wavePoint,k1)+time*1.12)*exp(-.045*footprint*footprint);
  slope+=.023*normalize(k2)*cos(dot(wavePoint,k2)-time*.86)*exp(-.06*footprint*footprint);
  slope+=.013*normalize(k3)*cos(dot(wavePoint,k3)+time*1.74)*exp(-.22*footprint*footprint);
  slope+=.009*vec2(.72,.69)*sin(dot(p,vec2(.91,.67))+2.7*time+gust*8.)*exp(-1.1*footprint*footprint);
  // Long wind ripples survive the wide, elevated watercity camera.
  slope+=.016*vec2(.81,-.59)*cos(dot(wavePoint,vec2(.079,-.061))+time*.61);
  slope=slope*(.45+.85*gust)+.026*(bend-.5);
  vec3 normal=normalize(vec3(-slope.x,1.,-slope.y));
  vec4 ref=mirror*vec4(point,1.);
  vec2 uv=ref.xy/ref.w*.5+.5;
  // Project the horizontal disturbance into the current camera's screen axes.
  uv+=(mat3(viewMatrix)*vec3(slope.x,0.,slope.y)).xy*.065;
  vec3 reflection=texture2D(image,clamp(uv,.002,.998)).rgb;
  vec2 shoreUV=(p-shoreDomain.xy)/shoreDomain.zw;
  float shoal=texture2D(shoreMask,clamp(shoreUV,0.,1.)).r;
  shoal*=step(0.,min(shoreUV.x,shoreUV.y))*step(max(shoreUV.x,shoreUV.y),1.);
  vec3 deep=mix(vec3(.004,.011,.019),vec3(.019,.077,.088),day);
  vec3 shallow=mix(vec3(.008,.019,.023),vec3(.063,.144,.119),day);
  vec3 body=mix(deep,shallow,shoal*(.88+.12*gust))*(.94+.12*gust);
  float fres=pow(1.-clamp(dot(normal,eye),0.,1.),4.);
  vec3 col=mix(body,reflection*vec3(.84,.95,.99),.22+.65*fres);
  vec3 halfLight=normalize(light+eye);
  float glint=pow(max(dot(normal,halfLight),0.),220.);
  col+=tint*(.025+.68*day)*glint;
  float distanceHaze=smoothstep(700.,4600.,length(cameraPosition-point));
  col=mix(col,mix(vec3(.022,.034,.054),vec3(.19,.25,.28),day),distanceHaze*mist*.48);
  gl_FragColor=vec4(col,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`});
 const fog={day:.24,violetRim:.39,rimDawn:.32,dawn:.36,sunset:.37,blue:.55,night:.38,midnight:.19};
 let last=-Infinity,mode='';
 const lastEye=new T.Vector3(),lastRotation=new T.Quaternion();
 let lastFov=0,lastMix=0;
 mesh.onBeforeRender=(renderer,scene,camera)=>{
  const now=performance.now(),tod=state.tod;
  u.time.value=now*.001;
  u.light.value.subVectors(sun.position,sun.target.position).normalize();
  
  u.day.value=T.MathUtils.smoothstep(sun.intensity,.53,3.2);
  const [a,b,f]=sky.blend||[tod,tod,0];
  u.mist.value=T.MathUtils.lerp(fog[a],fog[b],f);
  const moved=camera.position.distanceToSquared(lastEye)>.25||camera.quaternion.angleTo(lastRotation)>.001||Math.abs(camera.fov-lastFov)>.04;
  const interval=moved||Math.abs(f-lastMix)>.01?125:375;
  if(now-last<interval&&tod===mode)return;
  lastEye.copy(camera.position);lastRotation.copy(camera.quaternion);lastFov=camera.fov;lastMix=f;
  last=now;mode=tod;
  const y=lakeLevel;
  cam.copy(camera,false);cam.position.y=2*y-camera.position.y;
  camera.getWorldDirection(dir).reflect(up);
  cam.up.set(0,1,0).applyQuaternion(camera.quaternion).reflect(up).negate();
  cam.lookAt(dir.add(cam.position));cam.updateMatrixWorld();
  proj.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);
  // Oblique near plane excludes underwater terrain and stored buildings.
  plane.set(up,-y+.15).applyMatrix4(cam.matrixWorldInverse);
  clip.set(...plane.normal.toArray(),plane.constant);
  q.set(Math.sign(clip.x),Math.sign(clip.y),1,1).applyMatrix4(camera.projectionMatrixInverse);
  clip.multiplyScalar(2/clip.dot(q));
  const e=cam.projectionMatrix.elements;e[2]=clip.x;e[6]=clip.y;e[10]=clip.z+1;e[14]=clip.w;
  const prev=renderer.getRenderTarget(),auto=renderer.shadowMap.autoUpdate;
  mesh.visible=false;renderer.shadowMap.autoUpdate=false;
  try{
   renderer.setRenderTarget(rt);
   sky.mirrorSky(cam,tod,()=>renderer.render(scene,cam));
  }finally{
   mesh.visible=true;renderer.setRenderTarget(prev);renderer.shadowMap.autoUpdate=auto;
  }
 };
}

