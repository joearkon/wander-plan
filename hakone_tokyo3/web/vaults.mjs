import {onJunction} from './junction_islands.mjs';
import * as T from 'three';
import {sealPose} from './lift.mjs?v=041';

// Coordinates are in metres. The two inner closures are clipped at the
// pocket mouth so their hidden portions never extend into adjacent sockets.
// Fixed reliefs occupy the solid triangles outside the chamfered mouths.
function cornerPanels(scene,towers){
 const positions=[],colors=[];
 const corners=[[-1,-1],[1,-1],[-1,1],[1,1]],up=new T.Vector3(0,1,0);
 for(const t of towers){
  const [sx,sz]=corners[t.id%4],r=t.chamfer*.23;
  const origin=new T.Vector3(t.x,t.base,-t.y);
  const grid=origin.clone().sub(new T.Vector3(-100,650,-80)).applyAxisAngle(up,-t.angle);
  if(onJunction(grid.x+sx*(t.openingW/2-2),grid.z+sz*(t.openingD/2-2),2*r))continue;
  function ring(size,height){
   return corners.map(([a,b])=>new T.Vector3(sx*(t.openingW/2-2)+a*size,height,sz*(t.openingD/2-2)+b*size)
     .applyAxisAngle(up,t.angle).add(origin));
  }
  function quad(a,b,c,d,tint){
   const color=new T.Color(tint);
   for(const v of [a,b,c,a,c,d]){positions.push(v.x,v.y,v.z);colors.push(color.r,color.g,color.b);}
  }
  const foot=ring(r,.05),rim=ring(r,.94),lip=ring(r*.77,.94),floor=ring(r*.51,.24);
  const order=[0,1,3,2];
  order.forEach((a,i)=>{
   const b=order[(i+1)%4];
   quad(foot[a],foot[b],rim[b],rim[a],0x84857c);
   quad(rim[a],rim[b],lip[b],lip[a],0xb9b079);
   quad(lip[a],lip[b],floor[b],floor[a],i%2?0xa6a29d:0xbcb6ae);
  });
  quad(floor[0],floor[1],floor[3],floor[2],0x646662);
  // Recessed power contacts sit below the chamfer lip.
  const well=ring(r*.34,.28),contacts=ring(r*.19,.33);
  order.forEach((a,i)=>{const b=order[(i+1)%4];quad(well[a],well[b],contacts[b],contacts[a],0x916c4e);});
  quad(contacts[0],contacts[1],contacts[3],contacts[2],0x333b3e);
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals();
 const m=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.93}));
 m.name='Fixed chamfer corner recesses';scene.add(m);
}
export function vaults(scene,towers){
 cornerPanels(scene,towers);
 const pos=[],uv=[],spec=[],index=[],ribs=[];
 for(const t of towers){
  const w=t.openingW/2,d=t.openingD/2,c=t.chamfer;
  const world=(x,y,z)=>new T.Vector3(x,y,z).applyAxisAngle(new T.Vector3(0,1,0),t.angle).add(new T.Vector3(t.x,t.base,-t.y));
  function quad(points,coords,info){
   const n=pos.length/3;
   points.forEach((p,i)=>{pos.push(...world(...p).toArray());uv.push(...coords[i]);spec.push(...info)});
   index.push(n,n+1,n+2,n,n+2,n+3);
  }
  const ring=t.socketRing??[[-w+c,-d],[w-c,-d],[w,-d+c],[w,d-c],[w-c,d],[-w+c,d],[-w,d-c],[-w,-d+c]];
  ring.forEach(([x,z],i)=>{
   const [a,b]=ring[(i+1)%8],len=Math.hypot(a-x,b-z),dx=(a-x)/len,dz=(b-z)/len;
   const at=(u,v,k=.38)=>[x+dx*u-dz*k,-v,z+dz*u+dx*k];
   const coords=[[0,7.2],[len,7.2],[len,t.travel],[0,t.travel]];
   quad(coords.map(p=>at(...p)),coords,[0,len,i,t.id]);
   const count=Math.round(len/31);
   for(let j=0;j<count;j++){
    const ob=new T.Object3D();
    ob.position.copy(world(...at((j+.04)*len/count,(t.travel+7.3)/2,.73)));
    ob.rotation.y=t.angle-Math.atan2(dz,dx);ob.scale.set(1.45,t.travel-7.3,.86);ob.updateMatrix();ribs.push(ob.matrix);
   }
  });
  for(const k of [1,2])for(let i=0;i<8;i++){
   const a=ring[i],b=ring[(i+1)%8],pts=[[0,0],a,b];
   const start=pos.length/3;
   for(const [x,z] of pts){pos.push(...world(x,k===1?-6.92:-5.76,z).toArray());uv.push(x,z);spec.push(k,w,d,c);}
   index.push(start,start+1,start+2);
  }
 }
 const g=new T.BufferGeometry();
 for(const [name,data,n] of [['position',pos,3],['uv',uv,2],['info',spec,4]])g.setAttribute(name,new T.Float32BufferAttribute(data,n));
 g.setIndex(index);
 const u={seal:{value:new T.Vector2()},spin:{value:0},activeLamp:{value:0},ambient:{value:1}};
 const mesh=new T.Mesh(g,new T.ShaderMaterial({uniforms:u,side:T.DoubleSide,vertexShader:`
 #include <common>
 #include <logdepthbuf_pars_vertex>
 attribute vec4 info;
 varying vec4 cfg;varying vec2 p;
 void main(){cfg=info;p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 #include <logdepthbuf_vertex>
 }`,fragmentShader:`
 #include <logdepthbuf_pars_fragment>
 varying vec4 cfg;varying vec2 p;
 uniform vec2 seal;uniform float spin,activeLamp,ambient;
 float line(float x,float period,float w){
  float a=max(fwidth(x),.01),d=abs(mod(x+.5*period,period)-.5*period);
  return (1.-smoothstep(w-a*.45,w+a*.45,d))*min(1.,2.*w/a);
 }
 void main(){
  #include <logdepthbuf_fragment>
  vec3 col;
  if(cfg.x<.5){
   float pitch=cfg.y/max(1.,floor(cfg.y/31.+.5));
   vec2 v=vec2(mod(p.x,pitch)-pitch*.5,mod(p.y-8.,54.)-19.);
   float edge=pitch*.5-abs(v.x);
   col=vec3(.042,.063,.085)*(.8+.2*step(0.,v.x));
   col*=1.-.55*max(line(p.y,9.,.22),line(p.x,pitch/3.,.21));
   col+=vec3(.044,.051,.062)*(line(edge-3.,pitch,.52)+line(v.y-22.,54.,1.2));
   col*=1.-.43*step(abs(v.x),pitch*.29)*step(abs(v.y-11.),5.)*line(v.y,1.9,.6);
   if(abs(v.y-24.)<1.05&&edge<7.)col=mix(vec3(.015),vec3(.49,.26,.035),step(.5,fract((p.x+p.y)/3.)));
   col*=ambient*(.29+.71*exp(-p.y/94.));
   // One downlight on each long wall. Its reflection stays in the same
   // vertical channel across panel seams; the chamfer faces stay dark.
   if(mod(cfg.z,2.)<.5){
    float offset=mix(.34,.66,mod(cfg.z*.5+cfg.w,2.));
    float dx=abs(p.x-cfg.y*offset),depth=max(0.,p.y-8.);
    float aa=max(fwidth(p.x),.05);
    float core=1.-smoothstep(.45,.95+aa*.45,dx);
    core*=min(1.,1.4/aa);
    float spill=exp(-dx/(1.9+.009*min(depth,160.)));
    float pulse=.24+.76*smoothstep(-.25,.45,cos(spin+cfg.z+cfg.w));
    vec3 tint=mod(cfg.z*.5+cfg.w,4.)<1.?vec3(1.4,.035,.012):vec3(1.,.46,.12);
    col+=activeLamp*pulse*tint*(.65*core*exp(-depth/118.)+.27*spill*exp(-depth/88.));
   }
  }else{

   bool wire=cfg.x<1.5;
   float f=wire?seal.x:seal.y;
   vec2 v=wire?p.yx:p;
   v.x=abs(v.x)-(1.-f)*(wire?cfg.z:cfg.y);
   if(f<=0.||v.x<0.)discard;
   if(wire){
    float beam=max(line(v.x,24.,.95),line(v.y,24.,.84));
    float weave=max(line(v.x+v.y,5.,.34),line(v.x-v.y,5.,.34));
    if(max(beam,weave)<.22)discard;
    col=mix(vec3(.091,.135,.16),vec3(.24,.32,.35),beam);
   }else{
    float row=floor(v.y/32.);
    float x=v.x+mod(row,2.)*18.;
    col=mix(vec3(.108,.153,.192),vec3(.21,.255,.28),fract(x/36.));
    col*=1.-.68*max(line(x,36.,.54),line(v.y,32.,.55));
    col+=vec3(.07)*line(v.y-1.,32.,.36);
    col*=1.-.72*line(x-2.,36.,.53)*line(v.y-2.,32.,.55);
    if(v.x<2.7)col=mix(vec3(.022),vec3(.83,.45,.044),step(.52,fract((v.y+v.x)/6.)));
   }
   col*=ambient;
  }
  gl_FragColor=vec4(col,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`}));
 const rails=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial({color:0x475365}),ribs.length);
 ribs.forEach((m,i)=>rails.setMatrixAt(i,m));scene.add(mesh,rails);
 return (p,dt,power)=>{
  const {wire,alloy}=sealPose(p);
  mesh.visible=rails.visible=p>0&&p<1;
  u.seal.value.set(wire,alloy);u.spin.value=(u.spin.value+dt*2.65)%(2*Math.PI);
  u.activeLamp.value=T.MathUtils.smoothstep(p,.04,.13)*(1-alloy);
  u.ambient.value=.38+.62*T.MathUtils.smoothstep(power,.53,3.2);
 };
}
