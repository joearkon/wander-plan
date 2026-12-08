import * as T from 'three';
export async function landscape(root){
 const loader=new T.TextureLoader();
 const [grain,cover]=await Promise.all(['canopy','cover'].map(n=>loader.loadAsync('/models/'+n+'.png?v=028')));
 grain.wrapS=grain.wrapT=T.RepeatWrapping;grain.anisotropy=4;cover.flipY=false;
 const seen=new Set();
 root.traverse(o=>{
  const m=o.material;
  if(!m||seen.has(m)||!/^M_(Chalk_Terrain|Grove_)/.test(m.name))return;
  seen.add(m);
  const leaves=m.name.includes('Grove');
  m.roughness=1;m.metalness=0;
  m.customProgramCacheKey=()=>m.name+'land-grass-02';
  m.onBeforeCompile=s=>{
   Object.assign(s.uniforms,{grain:{value:grain},cover:{value:cover},species:{value:leaves?parseInt(m.name.slice(8),10):-1}});
   const vary='varying vec3 landP,landN;\n';
   s.vertexShader=vary+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
     landP=(modelMatrix*vec4(position,1.)).xyz;
     landN=mat3(modelMatrix)*normal;`);
   s.fragmentShader=vary+'uniform sampler2D grain,cover;uniform float species;\n'+s.fragmentShader.replace('#include <color_fragment>',`
    vec2 p=landP.xz;
    vec3 biome=texture2D(cover,(p+vec2(8192.,4096.))/16384.).rgb;
    vec3 macro=texture2D(grain,p/5100.).rgb;
    vec2 q=p+vec2(.32,.19)*landP.y;
    vec3 stand=texture2D(grain,q/970.+macro.gg*.038).rgb;
    vec3 crowns=texture2D(grain,q/350.).rgb;
    float tone=smoothstep(.28,.74,.51*macro.g+.32*stand.g+.17*crowns.g);
    vec3 forest=mix(vec3(.009,.031,.039),vec3(.083,.139,.045),tone);
    float detail=crowns.r*.72+texture2D(grain,mat2(.8,.6,-.6,.8)*q/161.).r*.28;
    float slope=1.-abs(normalize(landN).y);
    float rock=max(biome.b,smoothstep(.18,.37,slope+.21*(stand.g-.5)+.11*(detail-.5)));
    float grass=max(biome.g,smoothstep(.61,.78,macro.g*.68+stand.g*.32+.09*smoothstep(1090.,1400.,landP.y))*(1.-biome.r));
    vec3 ground=mix(forest*(.27+1.48*detail),mix(vec3(.041,.113,.032),vec3(.137,.195,.066),stand.g),grass);
    float exposure=texture2D(grain,mat2(.83,.55,-.55,.83)*q/620.+macro.rg*.16).r;
    float stratum=mix(.5,exposure,.63);
    if(landP.x<1002. && landP.x>680. && landP.z< -1270. && landP.z> -1665. && landP.y>889.){
      float moss=texture2D(grain,vec2(landP.x+.32*landP.z,landP.y*.53)/166.).g;
      rock*=mix(.18,.88,smoothstep(.29,.68,moss-.13*smoothstep(960.,987.,landP.y)));
    }
    ground=mix(ground,mix(vec3(.036,.044,.059),vec3(.23,.179,.14),stratum)*(.53+detail),rock);
    // Weathered, vegetated banks around the overlook. Keep a broken rock
    // surface on steep exposures instead of continuous horizontal strata.
    float hillRadius=length((landP.xz-vec2(2250.,350.))*vec2(1.,.78));
    float parkSlope=(1.-smoothstep(475.,535.,hillRadius))*smoothstep(55.,93.,hillRadius);
    float exposed=smoothstep(.27,.72,slope+.19*(stand.g-.5)+.12*(detail-.5));
    ground=mix(ground,mix(mix(forest,vec3(.092,.128,.05),.42),vec3(.17,.15,.105)*(.55+.65*detail),exposed),parkSlope*.88);
    vec3 flecks=texture2D(grain,(p+landP.y*vec2(.54,-.76))/38.).rgb;
    if(species>=0.){
      vec3 w=pow(abs(normalize(landN)),vec3(3.));
      w/=max(.001,w.x+w.y+w.z);
      flecks=w.x*texture2D(grain,landP.zy/32.).rgb+w.y*texture2D(grain,p/32.).rgb+w.z*texture2D(grain,landP.xy/32.).rgb;
      float t=clamp(.33*species+.54*(tone-.19)+.6*(crowns.g-.5),0.,1.);
      ground=mix(vec3(.011,.041,.037),vec3(.116,.165,.044),t);
      ground*=.38+1.24*smoothstep(.22,.77,flecks.r*.67+detail*.33);
    }
    diffuseColor.rgb=ground*(.78+.44*flecks.b)*(.78+.44*stand.r);
   `).replace('#include <fog_fragment>',`
    #ifdef USE_FOG
     float air=1.-exp(-length(landP-cameraPosition)*.00017);
     vec3 haze=fogColor*mix(vec3(.91,.79,.81),vec3(.58,.84,1.09),smoothstep(-.09,.04,fogColor.b-fogColor.r));
     // Morning skylight is bright enough to bleach dark vegetation if the
     // distance haze is composited a second time over ordinary scene fog.
     // Warm sunset light has a strong red channel even while green is dim.
     float daylight=smoothstep(.20,.46,max(fogColor.r,fogColor.g));
     float sceneMist=smoothstep(fogNear,fogFar,vFogDepth);
     float nightMist=air+(1.-air)*sceneMist;
     float dayMist=.09*smoothstep(1500.,10000.,vFogDepth)
                  +.54*smoothstep(fogNear*1.45,fogFar*1.5,vFogDepth);
     vec3 landscapeFog=mix(gl_FragColor.rgb,haze,mix(nightMist,dayMist,daylight));
     // The fixed ground meets separately drawn lift decks and roads.
     // Use their scene fog at night, fading to landscape haze beyond the city.
     float outsideCity=smoothstep(1050.,1450.,max(abs(landP.x),abs(landP.z)));
     vec3 streetFog=mix(gl_FragColor.rgb,fogColor,sceneMist);
     gl_FragColor.rgb=mix(streetFog,landscapeFog,max(daylight,outsideCity));
    #endif
   `);
  };
 });
 if(!seen.size)throw Error('Missing landscape materials');
}
