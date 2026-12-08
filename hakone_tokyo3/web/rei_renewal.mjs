import * as T from 'three';
import {kit} from './city_life.mjs?v=043';

// The old baked excavation left a rectangular opening in the GSI mesh.
// Refill it using the same grid triangles, including the raised residential bench.
function ground(dem,x,z){
  const u=(x-dem.x0)/dem.step,v=(-z-dem.y0)/dem.step;
  const i=Math.floor(u),j=Math.floor(v),s=u-i,t=v-j;
  const [a,b]=dem.values[j].slice(i,i+2),[d,c]=dem.values[j+1].slice(i,i+2);
  return t<=s?a*(1-s)+b*(s-t)+c*t:a*(1-t)+c*s+d*(t-s);
}
function restoreGround(city,scene,dem){
  const obsolete=[];
  city.traverse(o=>{if(o.isMesh&&o.name.startsWith('SM_Works_'))obsolete.push(o);});
  for(const o of obsolete)o.removeFromParent();
  const verts=[],indices=[];
  const west=1219.7,north=-390.3,east=1320.3,south=-347.7;
  for(let j=0;j<=12;j++)for(let i=0;i<=24;i++){
    const x=T.MathUtils.lerp(west,east,i/24),z=T.MathUtils.lerp(north,south,j/12);
    verts.push(x,ground(dem,x,z)-.04,z);
    if(i&&j){const a=j*25+i;indices.push(a-26,a-1,a-25,a-25,a-1,a);}
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setIndex(indices);g.computeVertexNormals();
  const fill=new T.Mesh(g,city.getObjectByName('SM_GSI_Hakone_Terrain').material);
  fill.name='Restored_old_06_excavation';fill.receiveShadow=true;scene.add(fill);
}

export function reiRenewalSite(city,scene,dem){
  restoreGround(city,scene,dem);
  const root=new T.Group();root.name='Area06_demolition_court';
  const cx=1456,cz=-426,base=ground(dem,cx,cz);
  root.position.set(cx,base,cz);scene.add(root);
  const groundY=(x,z)=>ground(dem,cx+x,cz+z)-base;
  const k=kit(),box=k.box,positions=[],colors=[];
  let seed=27443;
  const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  const concrete=0x898982,shadow=0x474944,iron=0x403e38,steel=0x77766f,ochre=0xc79738;
  function face(a,b,c,color){
    const tint=new T.Color(color);positions.push(...a,...b,...c);
    for(let i=0;i<3;i++)colors.push(tint.r,tint.g,tint.b);
  }
  function slab(points,y,h,color){
    const v=points.map(([x,z])=>new T.Vector2(x,z));
    const to=(i,dy)=>[v[i].x,y+dy,v[i].y];
    for(const [a,b,c] of T.ShapeUtils.triangulateShape(v,[])){
      face(to(a,h),to(c,h),to(b,h),color);face(to(a,0),to(b,0),to(c,0),shadow);
    }
    for(let i=0;i<v.length;i++){
      const j=(i+1)%v.length;
      face(to(i,0),to(i,h),to(j,h),color);face(to(i,0),to(j,h),to(j,0),color);
    }
  }
  function beam(a,b,w,h,col){
    const [dx,dy,dz]=b.map((v,i)=>v-a[i]),l=Math.hypot(dx,dz);
    box((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,w,h,Math.hypot(dy,l),col,-Math.atan2(dy,l),Math.atan2(dx,dz));
  }
  // The 01:12 view looks up this road between the ruin and the first occupied slab.
  // Turn through the existing gap behind the front block to the eastern perimeter.
  const lane=new T.CatmullRomCurve3([[1481,-402],[1481.7,-421],[1479.3,-448],[1479.8,-455],
    [1484,-461.5],[1495,-467.5],[1513,-475],[1528,-481],[1540,-485]].map(([x,z])=>new T.Vector3(x-cx,0,z-cz)));
  const count=Math.ceil(lane.getLength()/1.8);
  const roadPoint=(i,offset,raise)=>{
    const t=i/count,p=lane.getPointAt(t),d=lane.getTangentAt(t);
    const x=p.x+d.z*offset,z=p.z-d.x*offset;
    return [x,groundY(x,z)+raise,z];
  };
  for(let i=0;i<count;i++){
    const ribbon=(a,b,y,col)=>{
      const p=roadPoint(i,a,y),q=roadPoint(i,b,y),r=roadPoint(i+1,a,y),s=roadPoint(i+1,b,y);
      face(p,r,q,col);face(q,r,s,col);
    };
    ribbon(-3.25,3.25,.83,0x494b4e);
    if(i>2&&i<count-3){
      ribbon(-4.3,-3.25,.92,0x9e9c92);ribbon(3.25,4.3,.92,0x9e9c92);
      if(i%6<2)ribbon(-.065,.065,.86,0xbbb8aa);
    }
    if(i===4)for(let n=0;n<8;n++)ribbon(-2.7+n*.72,-2.29+n*.72,.88,0xc4c1b6);
  }
  // The crane works from a raised apron directly in front of the broken middle bays.
  // The lighter foreground is a lower spoil court behind a sheet-pile wall.
  const deck=Math.max(...[[-17,-8],[15,-8],[15,6],[-17,6]].map(p=>groundY(...p)))+.6;
  const quarryTop=(x,z)=>groundY(x,z)+.30;
  for(let j=0;j<12;j++)for(let i=0;i<20;i++){
    const x=-18.5+1.9*i,z=-11.5+2.5*j;
    const p=(u,v)=>[u,quarryTop(u,v),v];
    const color=[0xa29c90,0xa5a094,0xaaa498,0x9e9b90,0xa49f94][Math.floor(random()*5)];
    face(p(x,z),p(x,z+2.5),p(x+1.9,z),color);face(p(x+1.9,z),p(x,z+2.5),p(x+1.9,z+2.5),color);
  }
  const terrace=Math.min(deck-1,quarryTop(0,7)-.38);
  slab([[-15,-9],[16,-9],[16,3.8],[9.1,6.7],[1.2,7.5],[-14,7.3]],terrace,deck-terrace,0x686057);
  for(let i=0;i<22;i++)box(-13.65+i*1.16,(deck+terrace)/2,7.34,.15,deck-terrace,.22,iron);
  // Both ends retain rows of dark rooms; the outer skin and centre bays were stripped.
  const floor=3.08,back=-8.1,front=.65;
  for(let f=0;f<=5;f++){
    const y=deck+f*floor,cut=[.1,1,2.7,3.7,3.1,4.1][f];
    slab([[-14,back],[14,back],[14,front],[4.6,front],[4.0,-cut+.15],[2.9,-cut+.64],
      [2.2,-cut-.4],[1.2,-cut+.1],[-.2,-cut-.8],[-1.2,-cut+.25],[-2.1,-cut+.1],
      [-2.9,-cut-.4],[-3.6,-cut+.3],[-4.8,front],[-14,front]],y,.31,concrete);
    if(f===5)continue;
    for(const side of [-1,1]){
      box(side*13.84,y+1.68,-3.67,.43,2.87,8.74,0xa3a197);
      box(side*9.25,y+1.68,-7.9,8.6,2.85,.39,shadow);
      for(const x of [6.65,11.7])box(side*x,y+1.68,-7.65,1.6,1.94,.10,0x343832);
      for(const x of [4.9,9.4,13.62]){
        box(side*x,y+1.67,front-.20,.44,2.87,.54,concrete);
        box(side*x,y+1.67,-4.45,.44,2.85,.48,0x969286);
      }
      box(side*9.4,y+.57,front,8.8,.52,.21,0x83827b);
      if((f+(side+1)/2)%2===0){
        box(side*10.4,y+.91,front-.28,2.1,.41,.28,0x9d9a8f,0,0,.025*side);
        beam([side*4.8,y+.83,front],[side*3.9,y+.41,front+.36],.055,.055,0x70665b);
      }
      if(f<3)box(side*4.6,y+1.72,-5.6,.28,2.8,3.8,concrete);
    }
    for(const x of [-2.25,.65,2.9]){
      if(f>2&&x===.65)continue;
      box(x,y+1.64,back+.25,.34,2.78,.32,0x938e81);
      beam([x,y+.22,-cut],[x+.16,y+.01,-cut+1.4],.046,.046,0x6a564c);
    }
  }
  for(const side of [-1,1]){
    const y=deck+5*floor+.3;
    for(const x of [5.0,9.5,13.7])box(side*x,y+.82,-2.8,.43,1.65,5.9,concrete);
    box(side*9.4,y+1.5,-5.5,9.0,.28,.29,concrete);
    box(side*9.4,y+1.53,-.04,9.0,.3,.28,0xaca89f);
  }
  // A tracked excavator on the surviving deck; its reach and rake are visible in the pan.
  function chassis(x,y,z,length){
    for(const side of [-1,1]){
      box(x+side*1.1,y+.46,z,.61,.86,length,iron);
      for(let n=0;n<6;n++)k.wheel(x+side*1.41,y+.40,z+(n-2.5)*length/6,.23,.085,0x777166);
    }
    box(x,y+.99,z,2.3,.65,length*.85,0x55534b);
  }
  chassis(.5,deck+.1,4.4,4.25);
  box(.5,deck+1.72,4.48,3.25,1.02,3.32,ochre);
  box(-.44,deck+2.74,4.22,1.16,1.22,1.59,0x625f50);
  box(-.44,deck+2.87,5.04,.94,.82,.09,0x70868a);
  box(-.44,deck+3.38,4.22,1.25,.16,1.72,ochre);
  box(1.23,deck+2.37,4.77,1.16,.39,1.77,0xbb8a38);
  const arm=[[1.23,deck+2.42,3.56],[1.48,deck+8.5,2.1],[.12,deck+13.75,-.15],[-2.51,deck+10.7,-2.36]];
  for(let i=1;i<arm.length;i++)beam(arm[i-1],arm[i],.44,i===1?.76:.50,ochre);
  beam([1,deck+3.0,3.62],[.99,deck+8.1,2.35],.18,.18,0xb9b6a9);
  beam([.15,deck+13.08,-.61],[-2.3,deck+10.67,-2.31],.15,.15,steel);
  box(-2.55,deck+10.3,-2.46,.73,.72,.76,iron,-.3);
  // Second low tracked base with a diagonal lattice boom off the left edge.
  const cx2=-15.2,cz2=9.4,cy2=quarryTop(cx2,cz2);
  chassis(cx2,cy2,cz2,3.8);box(cx2,cy2+1.56,cz2,2.61,.87,2.8,0xa78140);
  box(cx2-.52,cy2+2.34,cz2+.3,1.16,.97,1.36,0x6b7372);
  const tail=[cx2+.65,cy2+1.74,cz2-.36],head=[-7.9,deck+10.25,.1];
  function onBoom(t,s){return tail.map((v,i)=>T.MathUtils.lerp(v,head[i],t)+(i===0?s:0));}
  for(const s of [-.32,.32])beam(onBoom(0,s),onBoom(1,s),.12,.12,0xb68b39);
  for(let n=0;n<9;n++)beam(onBoom(n/9,n%2?.32:-.32),onBoom((n+1)/9,n%2?-.32:.32),.07,.07,ochre);
  beam(head,[head[0],deck+2.2,head[2]],.035,.035,iron);
  // Uneven aggregate, broken slabs and short rebar exposed by the demolition.
  for(let i=0;i<180;i++){
    const x=-13+25*random(),z=8.5+7*random(),ground=quarryTop(x,z),radius=.22+random()*.56;
    const mound=1.09*Math.exp(-((x+2)**2/49+(z-11.4)**2/5));
    const apex=[x+radius*.14,ground+mound+radius*.76,z+radius*.08];
    let previous=[x+radius,ground-.06,z];
    for(let n=1;n<=5;n++){
      const a=n*Math.PI*2/5,next=[x+radius*Math.cos(a),ground-.06,z+radius*Math.sin(a)];
      face(previous,apex,next,[0xb7b0a2,0xc2baaa,0xaaa597,0x968f83][Math.floor(random()*4)]);previous=next;
    }
  }
  for(let i=0;i<20;i++){
    const x=-13+23*random(),z=9+5*random();
    box(x,quarryTop(x,z)+.29,z,1+random()*1.7,.19,.55+random()*.6,concrete,random()*.3,random()*2,random()*.17);
  }
  // Keep frontage open on the street side for deliveries.
  for(const side of [-1,1]){
    for(let i=0;i<9;i++){
      const z=-10+i*3.05,x=side*18.5,h=quarryTop(x,z);
      if(side===1&&i>5)continue;
      box(x,h+.75,z,.17,1.54,3.02,0xaaa699);
      box(x+.11,h+.80,z+1.48,.11,1.63,.12,steel);
    }
  }
  for(let i=0;i<10;i++){
    const x=-16.65+i*3.4,z=17.9,h=quarryTop(x,z);
    if(i>=8)continue;
    box(x,h+.6,z,3.35,1.21,.17,0x969387);
  }
  // Narrow planted cutting immediately behind the demolition, visible at 00:52.
  const hummock=(x,z)=>Math.max(0,1-((x+3)/15)**2-((z+14.5)/6.8)**2)**1.24*4.3;
  for(let j=0;j<8;j++)for(let i=0;i<16;i++){
    const x=-19+i*2,z=-22.5+j*2;
    const v=(u,w)=>[u,groundY(u,w)-.26+hummock(u,w),w];
    face(v(x,z),v(x,z+2),v(x+2,z),0x758164);face(v(x+2,z),v(x,z+2),v(x+2,z+2),0x718163);
  }
  for(let i=0;i<20;i++){
    const x=-16+25*random(),z=-17.3+4.7*random(),y=groundY(x,z)+hummock(x,z)-.4,H=3.6+2.8*random();
    box(x,y+H*.25,z,.19,H*.51,.19,0x594d3e);
    for(let tier=0;tier<3;tier++){
      const radius=H*(.235-tier*.047),low=y+H*(.20+tier*.2),top=[x,low+H*.41,z];
      const paint=[0x405941,0x496348,0x53694b][tier];
      for(let j=0;j<7;j++){
        const a=j*Math.PI*2/7,b=(j+1)*Math.PI*2/7;
        face([x+radius*Math.cos(a),low,z+radius*Math.sin(a)],top,[x+radius*Math.cos(b),low,z+radius*Math.sin(b)],paint);
      }
    }
  }
  const buffered=new T.BufferGeometry();
  buffered.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  buffered.setAttribute('color',new T.Float32BufferAttribute(colors,3));buffered.computeVertexNormals();
  const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.98,side:T.DoubleSide});
  const stain=material=>{
    material.onBeforeCompile=s=>{
      s.vertexShader='varying vec3 ruinP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n ruinP=position;');
      s.fragmentShader='varying vec3 ruinP;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
        float p=sin(ruinP.x*9.3+ruinP.z*3.2+sin(ruinP.x*2.7+ruinP.y*.27))
          +.54*sin(ruinP.x*29.5-ruinP.z*8.2+ruinP.y*.32);
        float rain=smoothstep(.48,1.41,p)*smoothstep(.16,.59,fract(ruinP.y/3.08));
        diffuseColor.rgb*=1.-.055*rain-.018*sin(dot(ruinP,vec3(5.3,1.8,3.4)));`);
    };
  };
  stain(mat);
  const stone=new T.Mesh(buffered,mat);stone.castShadow=true;stone.receiveShadow=true;root.add(stone);
  const mechanical=k.mesh(root);mechanical.material.roughness=.93;mechanical.castShadow=true;stain(mechanical.material);
}
