import {schoolPoint} from './school_grade.mjs';
import {marketFrontage} from './school_market.mjs';
import {reserved} from './commuter_district.mjs';
import {homeLight} from './home_lights.mjs';
import * as T from 'three';
import {kit} from './city_life.mjs?v=043';

// An inferred street bench south of the campus. The existing school stays uphill.
const X=1148,Z=-1236,Y=897;
const bed=z=>Y+(Z-z)*.042;
function influence(x,z){
  const margin=Math.max((Math.abs(x-X)-46)/34,(Math.abs(z-(Z-25))-39)/42);
  return 1-T.MathUtils.smoothstep(margin,0,1);
}
export function schoolStreetTerrain(g,name){
  if(!name.startsWith('SM_GSI_Hakone_Terrain'))return;
  const p=g.attributes.position;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),z=p.getZ(i),f=influence(x,z);
    if(f)p.setY(i,T.MathUtils.lerp(p.getY(i),bed(z)-.5,f));
  }
  g.computeVertexNormals();
}
export function schoolStreetTrees(g,name){
  if(!name.startsWith('SM_Park_Woodland_'))return g;
  // Weld face corners of nearby crowns before deciding which whole trees to clear.
  const p=g.attributes.position,parents=new Map(),corners=new Map();
  function head(i){while(parents.get(i)!==i){parents.set(i,parents.get(parents.get(i)));i=parents.get(i);}return i;}
  for(let i=0;i<p.count;i+=3){
    if(p.getX(i)<1030||p.getX(i)>1720||p.getZ(i)<-1400||p.getZ(i)>130)continue;
    parents.set(i,i);
    for(let j=i;j<i+3;j++){
      const key=[p.getX(j),p.getY(j),p.getZ(j)].join(',');
      if(corners.has(key))parents.set(head(i),head(corners.get(key)));
      else corners.set(key,i);
    }
  }
  const clear=new Set();
  for(const i of parents.keys()){
    const z=p.getZ(i),x=p.getX(i);
    const aboveStation=x>1314&&x<1428&&z> -55&&z<22;
    const market=z< -735&&z> -1390&&x<1290&&marketFrontage(x,schoolPoint([x,0,z])[2]);
    if(market || aboveStation || reserved(x,z,2) || z<Z+18 && z>-1353 && Math.abs(x-(X+(z-Z)*.16))<((Z-z)>62?37:42))clear.add(head(i));
  }
  const keep=[];
  for(let i=0;i<p.count;i+=3)if(!parents.has(i)||!clear.has(head(i)))keep.push(i,i+1,i+2);
  g.setIndex(keep);const clipped=g.toNonIndexed();g.dispose();return clipped;
}
export function schoolStreet(scene,shots,normalView){
  const root=new T.Group();root.position.set(X,Y,Z);scene.add(root);
  const k=kit(),b=k.box;
  const asphalt=0x585b58,curb=0x9f9c8d,wood=0x64594a,roof=0x626c66;
  function road(x,z,w,d,c,offset){
    b(x,-z*.042+offset,z,w,.22,d,c,Math.atan(.042));
  }
  road(0,-28,7.4,84,asphalt,.10);
  for(const s of [-1,1])road(s*4.5,-28,1.6,84,curb,.21);
  for(const side of [-1,1]){
    road(side*3.67,-28,.17,84,0xaba695,.25);
    for(let z=-65;z<13;z+=8){
      road(side*3.43,z,.3,.75,0x414846,.19);
      for(let i=-2;i<=2;i++)road(side*3.43,z+i*.13,.26,.044,0x888b80,.206);
    }
  }
  function shop(x,z,w,d,h,paint){
    const y=-z*.042;
    const front=z+d/2,glass=front-.62;
    b(x,y+h/2-1,z-.35,w,h+2,d-.7,paint);
    for(const side of [-1,1]){
      b(x+side*w*.25,y+h+.55,z,w*.54,.24,d+.8,roof,0,0,-side*.24);
      b(x+side*(w/2-.18),y+1.53,front-.32,.36,3.06,.72,paint);
      const pane=x+side*w*.29;
      b(pane,y+1.64,glass,w*.32,1.95,.14,0x435451);
      b(pane,y+1.64,glass+.1,.085,1.95,.09,wood);
      b(pane,y+.65,glass+.13,w*.33,.13,.31,curb);
    }
    b(x,y+1.22,glass,1.42,2.42,.16,wood);
    b(x,y+1.55,glass+.1,1.16,1.37,.08,0x526563);
    b(x+.49,y+1.02,glass+.18,.06,.29,.06,curb);
    b(x,y+.09,front-.14,1.75,.18,1.12,curb);
    for(const side of [-1,1])b(x+side*(w*.49),y+1.6,front+.06,.11,3.2,.12,0x767b70);
    b(x,y+2.88,front-.08,w,.15,1.53,roof);
    b(x,y+3.55,front-.31,w,1.18,.69,paint);
    return y+h;
  }
  const top=shop(-19,-59,10,10,4.75,wood);
  shop(13,-62,17,9,4.3,0xb6aa94);shop(-22,-70,13,9,3.5,0xb2a795);
  const c=document.createElement('canvas');c.width=768;c.height=288;
  const ctx=c.getContext('2d');ctx.fillStyle='#963e3b';ctx.fillRect(0,0,768,288);
  ctx.fillStyle='#f5edcf';ctx.textAlign='center';ctx.font='bold 116px sans-serif';ctx.fillText('コマツ文具',384,146);
  ctx.font='46px sans-serif';ctx.fillText('文房具　・　事務用品',384,233);
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
  const sign=new T.Mesh(new T.PlaneGeometry(6.7,2.25),new T.MeshStandardMaterial({map:tex,roughness:1}));sign.position.set(-18.4,top-.7,-53.85);root.add(sign);
  const poles=[[-5.3,-29],[7,-56],[6,-89]];
  const cable=new T.LineBasicMaterial({color:0x302f30});
  poles.forEach(([x,z],i)=>{
    const y=-z*.042;
    b(x,y+4,z,.24,8,.24,wood);b(x,y+7.1,z,2.1,.14,.14,wood);
    if(!i)return;
    const [px,pz]=poles[i-1];
    for(const dx of [-.8,0,.8]){
      const pts=[];
      for(let j=0;j<=16;j++){const t=j/16,Z=T.MathUtils.lerp(pz,z,t);pts.push(new T.Vector3(T.MathUtils.lerp(px,x,t)+dx,7.25-Z*.042-.58*4*t*(1-t),Z));}
      root.add(new T.Line(new T.BufferGeometry().setFromPoints(pts),cable));
    }
  });
  for(let j=0;j<12;j++)b(0,(-j*-5)*.042+.24,-j*5,.12,.025,1.8,0xc4c1af,Math.atan(.042));
  for(let j=0;j<7;j++)b(-2.7+j*.9,2.92,-63,.42,.025,2.7,0xc9c5b7,Math.atan(.042));
  const campus=new T.Group();scene.add(campus);
  // Same half-turn as the baked classroom wing, before the district is graded.
  campus.rotation.y=Math.PI;campus.position.set(2240,0,-2900);
  const paving=kit(),lamps=kit();
  for(let j=0;j<24;j++)paving.box(1158,900.178,-1361-j*5.7,6.8,.024,.05,0x777872);
  for(const x of [1144,1152]){
    paving.box(x,902.63,-1355,.53,.21,.54,0x666d6b);
    lamps.box(x,902.49,-1355,.45,.15,.47,0xf4ddab);
  }
  paving.mesh(campus);const entrance=lamps.mesh(campus,0,true);
  entrance.onBeforeRender=()=>entrance.material.color.setScalar(.3+1.25*homeLight.value);
  k.mesh(root);
  // Shallow barrel roof spanning the existing gym, beside the classroom wings.
  const verts=[],idx=[];
  for(let i=0;i<=28;i++){
    const u=i/14-1;
    for(const z of [-1530,-1498])verts.push(1032+u*21.5,909.8+5.7*Math.sqrt(Math.max(0,1-u*u)),z);
    if(i){const j=i*2;idx.push(j-2,j-1,j,j-1,j+1,j);}
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setIndex(idx);g.computeVertexNormals();g.rotateY(Math.PI);g.translate(2240,0,-2900);
  scene.add(new T.Mesh(g,new T.MeshStandardMaterial({color:0xd1cec0,side:T.DoubleSide})));
  if(normalView)Object.assign(shots.school,{p:[X, Y+2,Z],t:[1103,904,-1506],mm:64,zh:'03 · 街口望第一中学',en:'03 · School from the street',n:['从坡下文具店一侧看向第一中学。街道位置和高差按参考画面推演。','Inferred street-level view toward the school.']});
}
