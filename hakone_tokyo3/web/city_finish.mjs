import * as T from 'three';
// Projection uses undeformed coordinates so that patina and shade move with the lift.
export async function finishCity(scene,lift,gates,sun,cloudSky,individualTower){
 const maps=await Promise.all(['city_fixed','city_lift','patina','stencil','reflect'].map(async n=>{
  const tex=await new T.TextureLoader().loadAsync('/models/'+n+'.png?v='+(n==='stencil'?'hq5':'034'));
  tex.flipY=false;tex.anisotropy=4;
  if(n==='patina')tex.wrapS=tex.wrapT=T.RepeatWrapping;
  if(n==='reflect'){tex.generateMipmaps=false;tex.minFilter=tex.magFilter=T.NearestFilter;tex.anisotropy=1;}
  return {value:tex};
 }));
 const seen=new Set(),sky={value:new T.Color()},power={value:1};
 const raySun={value:new T.Vector3()},tintSun={value:sun.color};
 const cloudTime={value:0},cloudCover={value:2};
 const sunsetRoad={value:0};
 const update=(tod)=>{sunsetRoad.value=tod==='sunset'?1:0;cloudTime.value=cloudSky.time;cloudCover.value=cloudSky.field.value?cloudSky.cover:2;raySun.value.subVectors(sun.position,sun.target.position).normalize();sky.value.copy(scene.fog.color);power.value=sun.intensity;};
 const towerParts=[];
 if(individualTower){
  individualTower.updateWorldMatrix(true,true);
  individualTower.traverse(part=>{if(part.isMesh)towerParts.push(part)});
 }
 for(const o of [...towerParts,...lift.meshes,...gates.meshes,...scene.children.filter(m=>m.name.startsWith('StaticBatch_'))]){
  const m=o.material,key=m.name,gate=gates.meshes.includes(o),individual=towerParts.includes(o),moving=individual||lift.meshes.includes(o);
  if(seen.has(m)||!m.isMeshStandardMaterial)continue;
  seen.add(m);
  const mappedRoad=key==='Hakone mapped road asphalt';
  const kind=individual?(/^Window /.test(key)?1:['Pearl grey ceramic','Pale edge','Recessed seams'].includes(key)?8:0):gate?9:o.userData.glass||/Lift_Glass|Works_5/.test(key)?1:/Chalk/.test(key)?2:mappedRoad||/Asphalt/.test(key)?3:/Grove/.test(key)?4:/Roof/.test(key)?5:/Recessed_Slope/.test(key)?6:/Fixed_Court/.test(key)?7:/Porcelain|Concrete|District|Works|Cedar/.test(key)?8:0;
  if(individual&&kind===0)continue;
  if(individual&&kind===1)m.emissiveIntensity*=.36;
  const court=Boolean(m.userData.courtAtlas);
  const westShell=key.startsWith('West Porcelain ');
  const wallFinish=kind!==1&&(individual&&kind===8||/Porcelain|Concrete|District_(Cream|Clay|Sand)|Civic_0$|Works_0$/.test(key));
  const projected=individual?o.matrixWorld.clone():null;
  const previous=m.onBeforeCompile,cache=m.customProgramCacheKey();
  m.customProgramCacheKey=()=>cache+'finish031'+kind+moving+individual+court+westShell+mappedRoad+wallFinish+(key==='M_Civic_10');
  m.onBeforeCompile=(s,r)=>{
   previous.call(m,s,r);
   Object.assign(s.uniforms,{sunsetRoad,occlusionCity:maps[moving?1:0],heightCity:maps[4],offsetCity:{value:lift.offsets},wearCity:maps[2],stencilCity:maps[3],cloudField:cloudSky.field,cloudTime,cloudCover,raySun,tintSun,skyCity:sky,powerCity:power});
   const vary=(gate?'varying vec2 seamMeters;\n':'')+'varying vec3 restCity,nCity,actualCity; varying vec2 stampCity;\n';
   if(individual)s.uniforms.restTowerMatrix={value:projected};
   s.vertexShader=(court?'attribute vec2 courtAtlasUv;\n':'')+vary+(individual?'uniform mat4 restTowerMatrix;\n':'')+s.vertexShader.replace('#include <project_vertex>',`
     ${individual?'restCity=(restTowerMatrix*vec4(position,1.)).xyz;nCity=mat3(restTowerMatrix)*normal;actualCity=(modelMatrix*vec4(transformed,1.)).xyz;':'restCity=position;nCity=normal;actualCity=transformed;'}
     ${court?'stampCity=courtAtlasUv;':''}
     ${gate?`float cell=floor(cityLiftId*.5);
     // slide.x encodes the signed half width plus one metre; plate.y is half the local depth coordinate.
     float lidWidth=2.*(abs(slide.x)-1.);
     seamMeters=vec2(plate.x*lidWidth/240.,plate.y*2.);
     stampCity=(vec2(mod(cell,3.),floor(cell/3.))+.5+vec2(sign(slide.x)*plate.x/240.,2.*plate.y/lidWidth))/3.;`:''}
     #include <project_vertex>`);
   s.fragmentShader=vary+`#define KIND ${kind}
#define MOVING ${moving?1:0}
uniform sampler2D occlusionCity,wearCity,stencilCity;
uniform vec3 skyCity,raySun,tintSun;
uniform highp sampler3D cloudField;
uniform float cloudTime,cloudCover,sunsetRoad;
float skyCloud(vec3 origin,vec3 ray){
 if(cloudCover>1.||ray.y<.035)return 0.;
 float depth=0.;
 for(int i=0;i<10;i++){
  float h=(float(i)+.5)*.09;
  float t=(3.05+1.75*h-origin.y)/ray.y;
  vec3 p=origin+ray*t-vec3(.042,0.,.019)*cloudTime;
  vec3 q=p*vec3(.078,.092,.078);
  float n=texture(cloudField,q).r+.43*(texture(cloudField,q*2.83+vec3(0.,cloudTime*.00038,0.)).r-.5);
  depth+=max(0.,n-cloudCover-.32*h*h-.19*exp(-h*16.)-.38*smoothstep(.8,1.,h));
 }
 return (1.-exp(-depth*.93/max(.18,ray.y)))*smoothstep(.035,.095,ray.y);
}
uniform float powerCity,offsetCity[9]; uniform sampler2D heightCity;
float jointCity(float p,float w){
 float aa=max(.001,fwidth(p));
 return (1.-smoothstep(w,w+aa,abs(fract(p+.5)-.5)))*(1.-smoothstep(.04,.32,aa));
}
`+s.fragmentShader.replace('#include <roughnessmap_fragment>',`
 #include <roughnessmap_fragment>
 vec3 P=restCity,N=normalize(nCity);
 float up=abs(N.y);
 vec2 grid=mat2(.85446,.51952,-.51952,.85446)*P.xz;
 float u=dot(P.xz,vec2(-N.z,N.x));
 vec2 coord=up>.65?grid:vec2(u,P.y);
 vec3 wear=texture2D(wearCity,coord/27.).rgb;
 float coarse=texture2D(wearCity,coord/153.).r;
 float grit=texture2D(wearCity,coord/5.).b;
 float old=(1.-smoothstep(197.,258.,abs(P.x-1375.)))*(1.-smoothstep(172.,238.,abs(P.z+476.)));
 float city=1.-smoothstep(1050.,1220.,max(abs(P.x),abs(P.z)));
 vec3 atlas=texture2D(occlusionCity,${court?'stampCity':'P.xz/2560.+.5'}).rgb;
 ${court||westShell?'atlas.g=.67;':''}
 float floorShade=mix(atlas.r,1.,smoothstep(650.,659.,P.y));
 float contact=mix(1.,floorShade*mix(.38+.62*atlas.b,1.,smoothstep(678.,870.,P.y)),city);
 // These rebuilt ceramic facades span several cells of the old lift atlas.
 // Keep real directional shadows; use a continuous contact falloff at the base.
 ${westShell?'contact=mix(.84,1.,smoothstep(650.,668.,P.y));':''}
 float panel=max(jointCity(coord.x/5.,.005),jointCity(coord.y/3.5,.008));
 panel*=city*(1.-smoothstep(.15,.55,up));
 vec3 turf=mix(vec3(.021,.060,.038),vec3(.098,.135,.052),coarse)*(.66+.68*wear.r);
 #if KIND == 1
 roughnessFactor=.19+.34*old+.13*wear.g;
 diffuseColor.rgb*=vec3(.34,.47,.62);
 #elif KIND == 2
 float fringe=length(P.xz*vec2(.93,1.05))+145.*(texture2D(wearCity,P.xz/4100.).r-.5);
 float turfBlend=1.-smoothstep(905.,1410.,fringe);
 diffuseColor.rgb=mix(diffuseColor.rgb,turf,turfBlend);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.108,.087,.062)*(.5+coarse),old*.84);
 #elif KIND == 3
 diffuseColor.rgb=mix(vec3(.042,.052,.065),vec3(.067,.064,.061),old)*(.72+.34*wear.r+.22*grit);
 diffuseColor.rgb*=1.-old*.28*step(.62,coarse);
 ${mappedRoad?`// Dust and pale aggregate soften the asphalt against sunlit mountain soil.
 float hillside=smoothstep(850.,1600.,max(abs(P.x),abs(P.z)));
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.27,.205,.165)*(.83+.22*wear.r+.12*grit),sunsetRoad*hillside);
 float yard=1.-smoothstep(.78,1.,length((P.xz-vec2(750.,745.))/vec2(275.,235.)));
 vec2 local=P.xz-vec2(750.,745.);
 vec2 repair=abs(fract((local+vec2(1.8*floor(local.y/17.),0.))/vec2(9.,17.))-.5);
 float repairMask=smoothstep(.26,.31,repair.x)*smoothstep(.11,.16,repair.y);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.134,.138,.14)*(.72+.38*wear.r+.22*grit-.15*repairMask),yard);`:''}
 #elif KIND == 5
 roughnessFactor=.94;
 diffuseColor.rgb*=mix(vec3(.40,.54,.72),vec3(1.43,.88,.64),atlas.g)*(.8+.38*wear.r-.25*panel);
 #elif KIND == 6 || KIND == 7
 diffuseColor.rgb=(KIND==6?vec3(.066,.164,.127):vec3(.028,.113,.154))*(.83+.34*coarse-.19*panel);
 #elif KIND == 9
 contact=1.;
 diffuseColor.rgb*=.79+.16*coarse+.09*wear.r;
 // Paint follows each moving leaf in its original coordinates.
 vec2 seamUV=seamMeters;
 float aaEdge=max(.035,fwidth(seamUV.x));
 float stripe=1.-smoothstep(.38,.38+aaEdge,abs(seamUV.x-1.1));
 float dash=(1.-smoothstep(.14,.14+aaEdge,abs(seamUV.x-2.05)))*step(1.8,mod(seamUV.y,8.));
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.65,.40,.053)*(.78+.24*wear.r),max(stripe,dash)*step(.9,N.y));
 if(abs(N.y)<.3){
  float gasket=1.-smoothstep(.11,.11+max(.015,fwidth(P.y)),abs(P.y-648.85));
  diffuseColor.rgb=mix(vec3(.20,.22,.22)*(.8+.25*wear.r),vec3(.043,.05,.051),gasket);
 }
 vec2 stencil=texture2D(stencilCity,stampCity).rg*step(.9,N.y);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.041,.036),stencil.g*(.47+.15*wear.r));
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.024,.052,.068),stencil.r);
 roughnessFactor=.48;
 #elif KIND == 8
 vec3 palette=mix(vec3(.35,.48,.62),vec3(.90,.82,.68),atlas.g);
 #if MOVING == 1
 palette=mix(vec3(.54,.68,.88),vec3(.92,.94,.91),atlas.g);
 float rain=smoothstep(.49,.78,wear.g)*(.36+.64*coarse);
 palette*=vec3(.78,.82,.86)*(.81+.28*coarse+.09*grit-.21*rain);
 roughnessFactor=.57+.25*wear.r;
 #endif
 diffuseColor.rgb*=mix(vec3(1.),palette,city)*(.96+.08*wear.r-.17*panel);
 #endif
 #if KIND != 2 && KIND != 4 && KIND != 1
 float drip=smoothstep(.52,.78,wear.g)*(1.-up);
 float chipped=smoothstep(.62,.68,.68*wear.r+.32*coarse);
 vec3 aged=mix(vec3(.51,.48,.43),vec3(.32,.171,.077),drip*.82);
 diffuseColor.rgb*=mix(vec3(1.),aged*(.56+.82*coarse+.18*grit-.34*chipped),old);
 #endif
 #if KIND == 8
 if(up>.8 && P.x>1000. && P.x<1245. && P.z< -1350. && P.z> -1550. && abs(P.y-915.81)<.03)
  diffuseColor.rgb*=vec3(.41,.48,.53)*(.78+.27*wear.r+.16*coarse);
 if(P.x>2190. && P.x<2310. && abs(P.z-350.)<39. && P.y<=1116.01 && P.y>1060.)
  diffuseColor.rgb*=vec3(.44,.41,.34)*(.73+.39*wear.r+.15*grit);
 #endif
 #if KIND == 8 && MOVING == 0
 // Fine aggregate and staggered stone joints on the plaza's top surface.
 if(up>.98 && abs(P.y-1116.)<.05 && P.x>2190. && P.x<2310. && abs(P.z-350.)<38.1){
   vec2 slab=P.xz/vec2(2.4,1.2);
   slab.x+=.5*mod(floor(slab.y),2.);
   float joint=max(jointCity(slab.x,.012),jointCity(slab.y,.018));
   diffuseColor.rgb=vec3(.30,.29,.26)*(.96+.07*wear.r+.035*grit-.12*joint);
   roughnessFactor=.95;
 }
 #endif
 #if MOVING == 1 && KIND == 8
 // Only the horizontal top of the moving plinth, in its original pose.
 // The separate shutter and tower skins keep their own finishes.
 if(abs(P.y-650.18)<.055 && up>.97){
   float walk=1.-smoothstep(.72,.80,atlas.r);
   vec3 stone=vec3(.146,.158,.15)*(.82+.25*wear.r+.12*grit);
   diffuseColor.rgb=mix(turf,stone,walk);
   // Parcel A is a single paved service court shared by the seven towers.
   vec2 a=P.xz-vec2(-646.854,252.492);
   vec2 court=vec2(dot(a,vec2(.85446,-.51952)),dot(a,vec2(.51952,.85446)));
   if(abs(court.x)<138. && abs(court.y)<136.){
    float seam=max(jointCity(court.x/6.,.008),jointCity(court.y/4.,.012));
    float lane=1.-smoothstep(3.4,3.8,abs(court.y-67.));
    vec3 paving=mix(vec3(.31,.32,.31),vec3(.20,.22,.22),lane);
    diffuseColor.rgb=paving*(.85+.18*wear.r+.09*coarse-.20*seam);
    contact=mix(.64,1.,atlas.r);
   }
   roughnessFactor=.96;
 }
 #endif
 ${wallFinish?`
 {
 // Long runoff streaks follow gravity on matte masonry. Keep the base hue.
 float wallMask=1.-smoothstep(.22,.70,up);
 vec2 wallUV=vec2(u+.31*dot(P.xz,N.xz),P.y);
 float streak=texture2D(wearCity,wallUV*vec2(.26,.031)).r;
 float deposit=smoothstep(.35,.70,streak)*(.24+.76*coarse);
 float dirt=wallMask*(.052+.25*deposit+.045*(1.-grit));
 // The tea stand sits on the terrace at elevation 1116.
 if(P.x>2237. && P.x<2251. && P.z>319. && P.z<329.){
   dirt+=wallMask*(1.-smoothstep(.08,.85+.34*streak,P.y-1116.))*(.16+.17*grit);
 }
 diffuseColor.rgb*=1.-dirt;
 roughnessFactor=mix(roughnessFactor,max(roughnessFactor,.83+.12*deposit),wallMask);
 }`:''}
 ${key==='M_Civic_10'?`
 if(abs(P.x-2257.)<2. && P.y>1116.5 && P.y<1116.8 && P.z>326. && P.z<384.){
   diffuseColor.rgb=vec3(.083,.060,.039)*(.62+.55*coarse+.33*grit);
   roughnessFactor=.96;
 }`:''}
 diffuseColor.rgb*=contact;
 `).replace('#include <opaque_fragment>',`
 #if KIND == 1
 vec3 V=normalize(actualCity-cameraPosition);
 vec3 R=reflect(V,N);
 vec2 ray=vec2(atan(R.z,R.x)*.95,R.y*1.7);
 float clouds=.72*texture2D(wearCity,ray).r+.28*texture2D(wearCity,ray*2.6).r;
 #if MOVING == 1
 float vapor=skyCloud(actualCity*.001,R);
 #else
 float vapor=smoothstep(.43,.74,clouds);
 #endif
 clouds=.39+vapor*.29;
 float ridge=.033+.046*sin(R.x*19.)+.015*sin(R.z*71.);
 float fade=smoothstep(ridge-.035,ridge+.04,R.y);
 vec3 refl=mix(vec3(.065,.111,.148),mix(vec3(.25,.56,.95),vec3(1.2),smoothstep(.48,.70,clouds)),fade);
 float hero=0.,occluded=0.,cityLights=0.;
 #if MOVING == 1
 vec2 delta=P.xz-vec2(-352.,52.);
 hero=float(abs(dot(delta,vec2(.8545,-.5195)))<31. && abs(dot(delta,vec2(.5195,.8545))-33.4)<1.6);
 refl=mix(refl, mix(vec3(.065,.43,.90),vec3(.94,1.14,1.28),smoothstep(.46,.66,clouds)),hero*.84);
 // Trace the reflected direction through the baked roof field in world space.
 // Each block height is corrected by its live travel offset.
 for(int i=0;i<28;i++){
   float t=9.+float(i)*4.+float(i*i)*.87;
   vec3 hit=actualCity+R*t+N*2.;
   if(hit.y<650.||hit.y>1095.||max(abs(hit.x),abs(hit.z))>1260.)break;
   vec3 heights=texture2D(heightCity,hit.xz/2560.+.5).rgb;
   float roof=max(heights.x*255.,heights.y*510.+offsetCity[int(clamp(floor(heights.z*10.2+.5),0.,8.))]);
   if(hit.y<650.+roof){
     float bands=smoothstep(.21,.44,fract(hit.y/5.6));
     vec3 block=mix(vec3(.29,.43,.56),vec3(.077,.16,.25),bands);
     occluded=.78*exp(-t*.0009);
     cityLights=bands*step(.79,fract(sin(dot(floor(hit/vec3(9.,5.6,9.)),vec3(7.9,4.3,3.7)))*163.3));
     refl=mix(refl,block,occluded);break;
   }
 }
 #endif
 float fres=pow(1.-abs(dot(V,N)),3.);
 float frame=max(jointCity(u/2.6,.012),jointCity(P.y/3.5,.009));
 outgoingLight+=refl*skyCity*(.73+.72*fres+hero*.71)*(1.-smoothstep(.45,.82,up))*(1.-.72*old)*(.86+.21*wear.g)*contact;
 // The signature mirror reflects the sky, not the generic room lights.
 // Fixed ribbons and lift facades share this sky and sunlight response.
 {
   float day=smoothstep(.58,2.55,powerCity);
   float warmth=smoothstep(.29,.59,tintSun.r-tintSun.b)*day;
   float horizon=exp(-2.7*abs(R.y));
   float cloud=smoothstep(.42,.67,clouds);
   float aim=max(0.,dot(R,raySun));
   float halo=pow(aim,8.);
   vec3 warm=mix(vec3(.19,.24,.38),tintSun*(.67+.68*cloud),clamp(.18+.68*horizon+.31*cloud,0.,1.));
   vec3 daylight=mix(refl*skyCity*1.58,warm*(1.-occluded*.68),warmth);
   daylight+=tintSun*(.59*halo+1.4*pow(aim,76.)+5.*pow(aim,1400.))*(1.-occluded)*(1.-.83*vapor);
   vec3 night=vec3(.005,.009,.020)*(.48+.8*horizon+.42*cloud)*(1.-occluded*.54);
   night+=occluded*cityLights*vec3(.074,.043,.014)+tintSun*.13*pow(aim,360.);
   float facing=smoothstep(-.35,.78,dot(N,raySun));
   vec3 mirror=mix(night,daylight,day)*(.89+.24*fres+.07*wear.g);
   if(hero>.5)outgoingLight=mirror;
   else {
     float pane=fract(sin(dot(floor(vec2(u/3.,P.y/5.6)),vec2(5.21,13.17)))*126.43);
     vec3 reflected=mirror*(.27+.49*facing+.15*fres)*(.92+.13*pane);
     outgoingLight=reflected*contact+.075*(outgoingLight-totalEmissiveRadiance)+totalEmissiveRadiance;
   }
 }
 outgoingLight*=1.-.32*frame;
 #endif
 #include <opaque_fragment>`);
  };
  m.needsUpdate=true;
 }
 return update;
}
