import * as T from 'three';
import {kit} from './city_life.mjs?v=043';
import {constructionGantry} from './perimeter.mjs?v=044';

const angle=31.3*Math.PI/180, c=Math.cos(angle), s=Math.sin(angle);
const plots=[[655,695,14,8],[743,642,20,15],[805,742,17,10],[704,784,11,4],[810,595,9,2],[590,745,15,7],[880,780,7,1]];
export function inWorksLot(x,z,margin){
 return plots.some(([px,pz])=>Math.abs((x-px)*c-(z-pz)*s)<39+margin&&Math.abs((x-px)*s+(z-pz)*c)<34+margin);
}
function markTower(root,serial,y){
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=160;
 const ctx=canvas.getContext('2d');ctx.fillStyle='#404b50';
 ctx.font='bold 31px Bahnschrift, sans-serif';ctx.fillText('TOKYO-III',20,42);
 ctx.font='bold 82px Bahnschrift, sans-serif';ctx.fillText(serial,15,131);
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
 const mat=new T.MeshStandardMaterial({map,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});
 for(const side of [-1,1]){
  const sign=new T.Mesh(new T.PlaneGeometry(25,8),mat);
  sign.position.set(0,y,side*17.08);sign.rotation.y=side<0?Math.PI:0;root.add(sign);
 }
}
// Project shutter-board joints in metres, with the same texture scale on
// the slab fascia and the core. Filter the fine grain out in overview shots.
function castConcrete(mesh){
 const mat=mesh.material;
 mat.roughness=.92;
 mat.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 formPos,formNormal;\n'+shader.vertexShader.replace('#include <begin_vertex>',
   '#include <begin_vertex>\n formPos=position;formNormal=normal;');
  // City-scale shadow texels cover much of a floor. Average neighboring
  // samples on poured concrete so diagonal slab shadows read as penumbrae.
  const lit=T.ShaderChunk.lights_fragment_begin.replace(/getShadow\( directionalShadowMap\[ i \][^;]+?vDirectionalShadowCoord\[ i \] \)/g,call=>{
   const samples=['vec2(-1.,-.6)','vec2(.6,-1.)','vec2(1.,.6)','vec2(-.6,1.)'].map(offset=>
    call.replace('directionalLightShadow.shadowIntensity','(.48*directionalLightShadow.shadowIntensity)')
        .replace('vDirectionalShadowCoord[ i ]',`(vDirectionalShadowCoord[i]+vec4(${offset}*1.6/directionalLightShadow.shadowMapSize,0.,0.)*vDirectionalShadowCoord[i].w)`));
   return '(.25*('+samples.join('+')+'))';
  });
  shader.fragmentShader=shader.fragmentShader.replace('#include <lights_fragment_begin>',lit);
  shader.fragmentShader=`varying vec3 formPos,formNormal;
   float castNoise(vec2 p){
    vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(fract(sin(dot(i,vec2(12.7,37.1)))*4321.),fract(sin(dot(i+vec2(1,0),vec2(12.7,37.1)))*4321.),f.x),
               mix(fract(sin(dot(i+vec2(0,1),vec2(12.7,37.1)))*4321.),fract(sin(dot(i+1.,vec2(12.7,37.1)))*4321.),f.x),f.y);
   }
  `+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec2 uv=abs(formNormal.y)>.6?formPos.xz:vec2(abs(formNormal.x)>.6?formPos.z:formPos.x,formPos.y);
   vec2 board=uv/vec2(2.4,1.2);
   vec2 pixel=max(fwidth(board),vec2(.001));
   vec2 joint=1.-smoothstep(vec2(.003),vec2(.003)+pixel,abs(fract(board+.5)-.5));
   float seam=max(joint.x*(1.-smoothstep(.04,.3,pixel.x)),joint.y*(1.-smoothstep(.04,.3,pixel.y)));
   float grain=(castNoise(uv*9.)-.5)*(1.-smoothstep(.04,.2,max(fwidth(uv.x),fwidth(uv.y))));
   diffuseColor.rgb*=.90+.12*castNoise(uv*.53)+.08*grain-.15*seam;
  `);
 };
 mesh.castShadow=true;
}
function openFloor(b,xBeam,y){
 for(const x of [-20,0,20]){
  xBeam(x,y+4.37,0,.7,.7,32,0xada99e);
  for(const z of [-15,0,15]){
   b(x,y+2.5,z,.24,5,.69,0x535a58);
   for(const dx of [-.29,.29])b(x+dx,y+2.5,z,.14,5,.88,0x777d78);
  }
 }
 for(const z of [-15,0,15])xBeam(0,y+4.37,z,41,.7,.8,0xb9b4a7);
 for(const side of [-1,1]){
  for(const h of [.98,1.53]){
   b(0,y+h,side*16.4,42,.095,.095,0xc29a58);
   b(side*21,y+h,0,.095,.095,32.8,0xc29a58);
  }
  for(const x of [-21,-14,-7,0,7,14,21])b(x,y+.97,side*16.4,.13,1.18,.13,0x957d58);
  for(const z of [-8,0,8])b(side*21,y+.97,z,.13,1.18,.13,0x957d58);
 }
}
// Follow the outside edges of the existing surveyed road triangles.
function verge(scene){
 const roads=scene.getObjectByName('StaticBatch_Hakone mapped road asphalt');
 if(!roads)return;
 const pos=roads.geometry.attributes.position,idx=roads.geometry.index;
 const count=idx?idx.count:pos.count,edges=new Map(),surface=[];
 for(let i=0;i<count;i+=3){
  const ids=[0,1,2].map(k=>idx?idx.getX(i+k):i+k);
  if(!ids.every(k=>pos.getX(k)>490&&pos.getX(k)<1010&&pos.getZ(k)>490&&pos.getZ(k)<1000))continue;
  const pts=ids.map(k=>new T.Vector3().fromBufferAttribute(pos,k));
  surface.push(pts);
  for(let j=0;j<3;j++){
   const a=pts[j],b=pts[(j+1)%3],inner=pts[(j+2)%3];
   const key=[a,b].map(p=>p.toArray().map(v=>v.toFixed(2)).join(',')).sort().join('/');
   if(edges.has(key)){edges.set(key,null);continue;}
   edges.set(key,{a,b,inner});
  }
 }
 const k=kit();let runs=0;
 for(const edge of edges.values()){
  if(!edge)continue;
  const {a,b,inner}=edge,d=b.clone().sub(a),len=Math.hypot(d.x,d.z);
  // The road is assembled from independent strips of four surveyed widths.
  // Their transverse ends must remain open, including at the junctions.
  if(len<2||[5,8,10,13].some(width=>Math.abs(width-len)<.025))continue;
  const mid=a.clone().lerp(b,.5),n=new T.Vector3(-d.z/len,0,d.x/len);
  if(n.dot(inner.clone().sub(mid))>0)n.negate();
  const yaw=Math.atan2(-d.z,d.x),segments=Math.ceil(len/3);
  for(let j=0;j<segments;j++){
   const p=a.clone().lerp(b,(j+.5)/segments).addScaledVector(n,.26);
   const outside=p.clone().addScaledVector(n,.12);
   if(surface.some(tri=>{
    const side=tri.map((a,i)=>{const b=tri[(i+1)%3];return (b.x-a.x)*(outside.z-a.z)-(b.z-a.z)*(outside.x-a.x);});
    return side.every(s=>s>=0)||side.every(s=>s<=0);
   }))continue;
   k.box(p.x,p.y-.06,p.z,len/segments-.045,.26,.52,0x827e72,0,yaw);
  }
  runs++;
 }
 if(runs)k.mesh(scene).name='Construction district road shoulders';
}
export function constructionYard(scene,ground){
 verge(scene);
 const group=new T.Group();group.name='Tokyo-III construction yard';scene.add(group);
 const ironwork=constructionGantry().clone(),paint=ironwork.attributes.color;
 for(let i=0;i<paint.count;i++){
  const r=paint.getX(i),g=paint.getY(i),b=paint.getZ(i);
  if(r>g*3&&r>b*3)paint.setXYZ(i,r*.62,g*.91+.012,b*.90+.009);
 }
 const cranes=new T.InstancedMesh(ironwork,new T.MeshStandardMaterial({vertexColors:true,roughness:.68}),plots.length*3);
 const pose=new T.Object3D();
 plots.forEach(([px,pz,floors,clad],id)=>{
  const root=new T.Group();root.position.set(px,ground(px,pz),pz);root.rotation.y=angle;group.add(root);
  const concrete=kit(),pour=concrete.box,k=kit(),b=k.box,storey=5,height=floors*storey,white=0xd0cec0,steel=0x505b60;
  pour(0,.6,0,78,1.6,68,0xa4a195);
  // Separate the pedestrian apron from the loading lane at the street entrance.
  pour(0,1.49,21,46,.18,8,0xbcbab0);
  b(-9,3.3,17.07,4.3,3.5,.28,steel);
  for(const dx of [-1,1])b(-9+dx,3.4,17.24,1.84,2.8,.12,0x718187);
  b(-9,5.35,18.5,7,.32,3.7,0x86928e);
  for(const x of [-12,-6])b(x,3.37,19.8,.13,3.6,.13,steel);
  for(const x of [-17,-15,-3,-1])b(x,2.06,24.6,.24,1.15,.24,0xb49a57);
  for(let j=0;j<4;j++)b(6+j*2.65,1.412,27,1.2,.02,3.8,0xc2ba9e);
  for(const x of [-16,15])b(x,1.59,23,.46,.035,3,0x535958);
  // Frontage faces the sunrise camera. Leave a full delivery gate between
  // the two runs of temporary hoarding and carry its apron to the lot edge.
  const gate=5+(id%3)*3;
  for(let x=-36;x<=36;x+=3){
   if(Math.abs(x-gate)<6)continue;
   b(x,2.67,32,2.94,2.52,.19,0xc5ccc7);
   b(x,1.93,32.12,2.94,.48,.07,0x507773);
   b(x-1.47,2.7,32,.12,2.68,.31,0x747e7b);
  }
  pour(gate,1.44,29.3,11,.075,9.2,0xb7b4a9);
  for(const dx of [-5.4,5.4]){
   b(gate+dx,3.1,31.6,.27,3.4,.27,steel);
   for(const dz of [0,2,4]){
    b(gate+dx,1.85,28.8+dz,.5,.92,.5,0xca7043);
    b(gate+dx,1.96,28.8+dz,.51,.15,.51,0xe8dcc4);
   }
  }
  // One run of green safety mesh across the active working floor.
  const workLevel=1.6+clad*storey;
  for(let bay=0;bay<3;bay++){
   const x=-17.5+bay*7;
   b(x,workLevel+1.55,16.5,6.85,2.65,.09,0x638a81);
   b(x,workLevel+2.91,16.54,7,.11,.15,steel);
   b(x-3.44,workLevel+1.55,16.58,.12,2.95,.14,steel);
   b(x,workLevel+1.55,16.58,7.12,.085,.1,steel,0,0,.34);
  }
  pour(-3,height*.5+4,1,14,height+6,11,0xa7a699);
  for(let floor=0;floor<=floors;floor++){
   const y=1.6+floor*storey;
   pour(0,y,0,44,.8,34,floor>=clad?0xc7c2b4:white);
   if(floor<clad){
    b(0,y+2.4,0,43,4.2,33,0x526677);
    for(const x of [-20,0,20])b(x,y+2.4,0,1.5,4.4,33.7,white);
    for(const side of [-1,1]){
     for(const x of [-15,-10,-5,5,10,15])b(x,y+2.65,side*16.55,.19,3.35,.20,0x899693);
     for(const z of [-10,-5,0,5,10])b(side*21.53,y+2.65,z,.18,3.35,.20,0x899693);
    }
    b(0,y+.9,0,43.8,1.2,33.76,white);
   }else if(floor<floors){
    openFloor(b,pour,y);
   }
  }
  // Starter bars rise only above the active pour. A formwork stack and
  // shutter boards give the roof a readable silhouette against the rising sun.
  const deck=2+height;
  for(const x of [-20,0,20])for(const z of [-15,0,15]){
   for(const dx of [-.34,.34])for(const dz of [-.32,.32])
    b(x+dx,deck+.95,z+dz,.085,1.9,.085,0x735748);
   for(const dy of [.5,1.05])b(x,deck+dy,z,.82,.085,.72,0x655347);
  }
  for(let n=0;n<5;n++)b(8,deck+.11+n*.24,5,6,.18,2.5,0xa68962);
  for(const x of [-14,-8,-2,4])b(x,deck+.47,-16.9,5.94,.94,.14,0x977b58);
  castConcrete(concrete.mesh(root));
  b(0,clad*storey-3,0,27,8.4,34.08,white);
  markTower(root,'CW-'+String(id+1).padStart(2,'0'),clad*storey-3);
  for(let j=0;j<3;j++){
   const x=[-28,28,-12][j],z=[-7,5,23][j],mast=height*(.96+.14*j);
   pose.position.set(x,1.4,z);pose.rotation.y=[.85,2.84,-1.72][j]+id*.11;
   pose.scale.set(.86,mast/43,.86);pose.updateMatrix();root.updateMatrix();
   cranes.setMatrixAt(id*3+j,new T.Matrix4().multiplyMatrices(root.matrix,pose.matrix));
   if(j<2)for(let y=13;y<clad*storey;y+=17)b((x+Math.sign(x)*21)/2,y,z,7,1.25,1.8,steel);
  }
  k.mesh(root).castShadow=true;
 });
 cranes.castShadow=true;cranes.receiveShadow=true;group.add(cranes);
}

