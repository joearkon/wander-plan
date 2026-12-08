import {pierFoot} from './pier_foot.mjs';
import {miniatureTrees} from './woodland_forms.mjs';
import {railSections} from './monorail.mjs';
import {scenicVTOL} from './scenic_vtol.mjs';
import {scenicTurret} from './scenic_turret.mjs';
import {hillsideLots} from './hillside_lots.mjs';
import {misatoStreetLot} from './misato_streets.mjs';
import {misatoHome} from './misato_home.mjs';
import {reserved} from './commuter_district.mjs';
import * as T from 'three';
import {kit} from './city_life.mjs?v=043';
import {groundAt} from './lift.mjs?v=041';

// The miniature fixes the order of the features, not their elevations in metres.
const ease=T.MathUtils.smoothstep;
function profile(x,z){
  if(x<1085||x>1685||z< -380||z>290)return 0;
  return 49*ease(x,1085,1180)*(1-ease(x,1510,1685))*ease(z,-380,-135)*(1-ease(z,165,290));
}
let grid;
function benchRise(x,z){
  if(x<1020||x>1750||z< -450||z>355)return 0;
  const {x0,y0,step}=grid;
  const u=(x-x0)/step,v=(-z-y0)/step,i=Math.floor(u),j=Math.floor(v),s=u-i,t=v-j;
  const X=x0+i*step,Z=-y0-j*step;
  const a=profile(X,Z),b=profile(X+step,Z),c=profile(X+step,Z-step),d=profile(X,Z-step);
  return t<=s?a*(1-s)+b*(s-t)+c*t:a*(1-t)+c*s+d*(t-s);
}
// Keep each road cross-section horizontal as the residential terrace rises.
let approach=[];
function bridgeRise(x,z,localRise){
  if(x<1000||x>1760||z< -460||z>370)return localRise;
  let nearest=11*11,rise=localRise;
  for(const {a,dx,dz,len2,h0,h1} of approach){
    if(Math.abs(x-a[0])>24||Math.abs(z-a[2])>24)continue;
    const u=T.MathUtils.clamp(((x-a[0])*dx+(z-a[2])*dz)/len2,0,1);
    const distance=(x-a[0]-u*dx)**2+(z-a[2]-u*dz)**2;
    if(distance<nearest){nearest=distance;rise=h0+(h1-h0)*u;}
  }
  return rise;
}
export function raiseBenchGeometry(g,name=''){
  const p=g.attributes.position;
  const bridge=name.startsWith('SM_ParkDrive_');
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),z=p.getZ(i),groundRise=benchRise(x,z);
    const h=bridge?bridgeRise(x,z,groundRise):groundRise;
    if(h)p.setY(i,p.getY(i)+h);
  }
}
export function registerBench(dem,meta,shots,gardenView){
  grid=dem;
  dem.values.forEach((row,j)=>row.forEach((y,i)=>row[i]=y+benchRise(dem.x0+i*dem.step,-dem.y0-j*dem.step)));
  const rises=meta.drive.map((p,i)=>{
    const a=meta.drive[Math.max(0,i-1)],b=meta.drive[Math.min(meta.drive.length-1,i+1)];
    const dx=b[0]-a[0],dz=b[2]-a[2],length=Math.hypot(dx,dz);
    return Math.max(...[-5,0,5].map(d=>benchRise(p[0]+d*dz/length,p[2]-d*dx/length)));
  });
  approach=[];
  meta.drive.forEach((p,i)=>{
    if(i&&(rises[i]||rises[i-1])){
      const a=meta.drive[i-1],dx=p[0]-a[0],dz=p[2]-a[2];
      approach.push({a,dx,dz,len2:dx*dx+dz*dz,h0:rises[i-1],h1:rises[i]});
    }
    p[1]+=rises[i];
  });
  meta.districts.misato[1]+=benchRise(meta.districts.misato[0],meta.districts.misato[2]);
  for(const id of ['misato','bridge','uphill'])for(const k of ['p','t']){
    const p=shots[id][k];p[1]+=id==='misato'&&!gardenView?49:benchRise(p[0],p[2]);
  }
}
export function stationLots(city){
  const trimHomes=hillsideLots(city,benchRise,(x,z,r)=>{
    const trackZ=x<1350?-54+(x-1306)*.66:x<1440?-24+(x-1350)*.16:-10+(x-1440)*.39;
    const onTrack=x>=1300&&x<=1560&&Math.abs(z-trackZ)<r+8;
    const inHill=((x-1297)/104)**2+((z+67)/62)**2<1;
    return (x>1188&&x<1242&&z>35&&z<115)||(x>1454&&x<1533&&z> -44&&z< -9)
      ||(x>1580&&x<1650&&z< -182&&z> -272)||(x>1354&&x<1449&&z>0&&z<24)
      ||onTrack||inHill||misatoStreetLot(x,z,r)||reserved(x,z,r);
  },(x,z)=>{
    const u=T.MathUtils.clamp((x-grid.x0)/grid.step,0,grid.values[0].length-1.00001),v=T.MathUtils.clamp((-z-grid.y0)/grid.step,0,grid.values.length-1.00001);
    const i=Math.floor(u),j=Math.floor(v),s=u-i,t=v-j;
    const [a,b]=grid.values[j].slice(i,i+2),[d,c]=grid.values[j+1].slice(i,i+2);
    return t<=s?a*(1-s)+b*(s-t)+c*t:a*(1-t)+c*s+d*(t-s);
  });
  return (g,name)=>{
    // Two old hill-canopy clusters occupied the paved apartment/station
    // forecourt. Remove their full crowns and trunks from the woodland batch.
    if(!name.startsWith('SM_Park_Woodland_'))return trimHomes(g,name);
    const p=g.attributes.position,keep=[];
    for(let i=0;i<p.count;i+=3){
      const x=p.getX(i),z=p.getZ(i);
      if(x>1182&&x<1249&&z> -9&&z<36)continue;
      keep.push(i,i+1,i+2);
    }
    if(keep.length===p.count)return g;
    g.setIndex(keep);const trimmed=g.toNonIndexed();g.dispose();return trimmed;
  };
}
export function residentialStation(scene,dem,meta){
  const h=(x,z)=>groundAt(dem,x,z),k=kit(),b=k.box;
  const plaster=0xb7b3a6,cement=0x898a83,steel=0x555d62,rail=0x848a89;
  // The south-facing rock cut carries the hillside, above the station and street.
  // The front of this ridge is a railway cutting. The grassy shelf behind its
  // headwall continues around the knoll into a rocky saddle at the east end.
  const y=h(1375,-12)+17;
  const faceZ=x=>-35+.07*(x-1350)+1.3*Math.sin(x*.055);
  const crown=(x,z,X,Z,rx,rz)=>Math.max(0,1-((x-X)/rx)**2-((z-Z)/rz)**2)**1.5;
  const crest=(x,z)=>{
    const front=faceZ(x)-z;
    const envelope=ease(x,1177,1240)*(1-ease(x,1422,1462))*ease(z,-168,-118);
    const shelf=envelope*(22+1.5*Math.sin(x*.061))*ease(front,-.5,4.6);
    const shoulder=18*crown(x,z,1309,-88,118,63);
    const summit=26*crown(x,z,1370,-96,75,59);
    const broken=1.2*Math.sin(x*.14+z*.085)+1.4*Math.sin(z*.24-x*.034);
    const natural=Math.max(0,shelf+envelope*(shoulder+summit+broken)*ease(front,7,22));
    // The park's little level terrace beds into the ridge. Shape the parent
    // ground around its perimeter so the lookout skirt never hangs on a cliff.
    const r=Math.hypot((x-1315)/21,(z+69)/16);
    return T.MathUtils.lerp(Math.max(0,h(1315,-69)+35-h(x,z)),natural,ease(r,.82,1.85));
  };
  const pts=[],colors=[],idx=[];
  const color=new T.Color(),stoneColor=new T.Color(0x82745e),loamColor=new T.Color(0xada079),grassColor=new T.Color(0x7b8551);
  for(let j=0;j<=65;j++)for(let i=0;i<=116;i++){
    const x=1174+2.5*i,z=-169+2.5*j,r=crest(x,z),front=faceZ(x)-z;
    pts.push(x,h(x,z)-1+r,z);
    const steep=Math.hypot(crest(x+1,z)-r,crest(x,z+1)-r);
    const patch=.5+.25*Math.sin(x*.111+z*.132)+.25*Math.cos(z*.17-x*.08);
    color.copy(grassColor).lerp(loamColor,.28+.65*patch)
      .lerp(stoneColor,T.MathUtils.clamp((steep-.28)*.9+.24*patch,0,1))
      .multiplyScalar(.92+.09*patch+(front>5&&front<12?.05:0));
    colors.push(color.r,color.g,color.b);
    if(i&&j){const n=j*117+i;idx.push(n-118,n-1,n,n-118,n,n-117);}
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(idx);g.computeVertexNormals();
  const hill=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:1}));hill.name='Misato_RailCut_Ridge';hill.userData.plantSoil=true;hill.receiveShadow=true;scene.add(hill);
  const grove=miniatureTrees(1,1150);
  const ob=new T.Object3D();let n=0;
  const random=(i,j)=>T.MathUtils.euclideanModulo(Math.sin(i*127.1+j*311.7)*43758.5453,1);
  for(let j=0;j<32;j++)for(let i=0;i<65;i++){
    const r=random(i,j),x=1193+i*3.9+r*3.5,z=-148+j*3.4+2.7*random(j,i+9);
    const H0=crest(x,z),front=faceZ(x)-z;
    const density=.55+.28*Math.sin(x*.073+z*.12)+.16*Math.sin(x*.19);
    if(n>=grove.count||H0<9||front<21+3*Math.sin(x*.12)||r>density+.15||((x-1364)/10)**2+((z+98)/9)**2<1||Math.hypot((x-1315)/17,(z+69)/13)<1.1)continue;
    const H=3.8+5.0*random(i+9,j+4);
    ob.position.set(x,h(x,z)+H0-1.1,z);ob.scale.set(H*.93,H,H*.91);ob.rotation.y=r*6;ob.updateMatrix();
    grove.setMatrixAt(n,ob.matrix);n++;
  }
  grove.count=n;scene.add(grove);
  const curve=new T.CatmullRomCurve3([[1306,-54],[1327,-40],[1349,-26],[1366,-18],[1381,-13.4],[1394,-12],[1405,-12],[1422,-12],[1433,-12],[1441,-11.6],[1485,0],[1524,20],[1556,47]].map(([x,z])=>new T.Vector3(x,y,z)));
  for(let i=0;i<68;i++){
    const a=curve.getPointAt(i/68),c=curve.getPointAt((i+1)/68);
    const mid=a.clone().lerp(c,.5),d=c.clone().sub(a),angle=Math.atan2(-d.z,d.x),L=d.length()+.08;
    const side=new T.Vector3(-d.z,0,d.x).normalize();
    for(const [offset,width,height,dy,color] of railSections){
      const p=mid.clone().addScaledVector(side,offset);
      b(p.x,y+dy,p.z,L,height,width,color,0,angle);
    }
    if(i%4===0){
      const H=y-h(mid.x,mid.z);
      if(H>2)b(mid.x,y-1.72,mid.z,1.6,.55,4.6,cement,0,angle);
      if(H>2){const foot=pierFoot(h,mid.x,mid.z,1.25,2.5,angle),head=y-1;
        b(mid.x,(head+foot)/2,mid.z,1.25,head-foot,2.5,cement,0,angle);}
    }
  }
  // A recessed dark portal framed by the pale retaining face.
  let portalAt=0;
  for(let i=0;i<=100;i++){
    const p=curve.getPointAt(i/100);
    if(h(p.x,p.z)+crest(p.x,p.z)>y+6.4)portalAt=i/100;
    else if(portalAt>0)break;
  }
  const mouth=curve.getPointAt(Math.min(1,portalAt+.018)),dir=curve.getTangentAt(portalAt),yaw=-Math.atan2(dir.z,dir.x);
  for(const side of [-1,1])b(mouth.x-side*5.5*Math.sin(yaw),y+3,mouth.z-side*5.5*Math.cos(yaw),4,7.4,1.2,plaster,0,yaw);
  b(mouth.x,y+7,mouth.z,4,1.25,12.2,plaster,0,yaw);
  // Continue the concrete throat along the track until it is under solid hillside.
  const mouthT=Math.min(1,portalAt+.018),length=curve.getLength();
  const sideAxis=new T.Vector3(-dir.z,0,dir.x).normalize();
  // Grade the existing rock mesh itself so its surface, color and texture stay continuous.
  const landMesh=hill.geometry.attributes.position;
  for(let i=0;i<landMesh.count;i++){
    const dx=landMesh.getX(i)-mouth.x,dz=landMesh.getZ(i)-mouth.z;
    const along=dx*dir.x+dz*dir.z,across=Math.abs(dx*sideAxis.x+dz*sideAxis.z);
    const coverWeight=(1-T.MathUtils.smoothstep(across,6.4,14))*
      (1-T.MathUtils.smoothstep(along,-1.9,1.6))*T.MathUtils.smoothstep(along,-28,-17);
    const old=landMesh.getY(i);
    landMesh.setY(i,old+coverWeight*Math.max(0,y+8.45-old));
  }
  landMesh.needsUpdate=true;hill.geometry.computeVertexNormals();hill.geometry.computeBoundingSphere();
  const approach=curve.getSpacedPoints(170).filter(p=>p.x>mouth.x-1);
  for(let i=0;i<landMesh.count;i++){
    const x=landMesh.getX(i),z=landMesh.getZ(i);
    if((x-mouth.x)*dir.x+(z-mouth.z)*dir.z<1.95)continue;
    let nearest=Infinity;
    for(const p of approach)nearest=Math.min(nearest,Math.hypot(p.x-x,p.z-z));
    const old=landMesh.getY(i),cut=1-T.MathUtils.smoothstep(nearest,6.4,11.2);
    landMesh.setY(i,old-cut*Math.max(0,old-(y-1.8)));
  }
  hill.geometry.computeVertexNormals();hill.geometry.computeBoundingSphere();
  let last=mouth.clone();
  for(let depth=1;depth<=Math.ceil(length*mouthT);depth++){
    const t=Math.max(0,mouthT-depth/length),p=curve.getPointAt(t),f=curve.getTangentAt(t);
    const side=new T.Vector3(-f.z,0,f.x).normalize(),delta=p.clone().sub(last),mid=p.clone().lerp(last,.5);
    const angle=-Math.atan2(delta.z,delta.x),span=delta.length()+.018;
    for(const sign of [-1,1]){
      const v=mid.clone().addScaledVector(side,sign*5.50);
      b(v.x,y+2.96,v.z,span,7.05,.67,0x494b49,0,angle);
    }
    b(mid.x,y-1.36,mid.z,span+.06,.4,11.60,0x343938,0,angle);
    for(const sign of [-1,1]){
      const drain=mid.clone().addScaledVector(side,sign*5.0);
      b(drain.x,y-1.08,drain.z,span,.18,.30,0x626965,0,angle);
      if(depth%9===2)b(drain.x,y+3.4,drain.z,.87,.16,.18,0xe4d4ae,0,angle);
    }
    b(mid.x,y+6.73,mid.z,span,.56,11.60,0x4b4d49,0,angle);
    last=p;if(t===0)break;
  }
  const bore=curve.getSpacedPoints(32).map(p=>new T.Vector2(p.x,p.z));
  const lip=new T.Vector2(mouth.x,mouth.z),tangent=new T.Vector2(dir.x,dir.z).normalize();
  hill.material.onBeforeCompile=shader=>{
    shader.uniforms.bore={value:bore};shader.uniforms.lip={value:lip};shader.uniforms.trackDirection={value:tangent};shader.uniforms.trackLevel={value:y};
    shader.vertexShader='varying vec3 rockPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nrockPoint=position;');
    shader.fragmentShader='varying vec3 rockPoint;uniform vec2 lip,trackDirection,bore[33];uniform float trackLevel;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    vec2 delta=rockPoint.xz-lip;float along=dot(delta,trackDirection);
    if(rockPoint.y>trackLevel-1.7 && rockPoint.y<trackLevel+6.57){
      float gap=10000.;
      for(int i=1;i<33;i++){
        vec2 leg=bore[i]-bore[i-1],local=rockPoint.xz-bore[i-1];
        gap=min(gap,length(local-leg*clamp(dot(local,leg)/max(.001,dot(leg,leg)),0.,1.)));
      }
      if(gap<5.55)discard;
    }
    float grain=sin(rockPoint.x*1.8+sin(rockPoint.z*2.2))*cos(rockPoint.z*1.7+rockPoint.y);
    float strata=sin(rockPoint.y*2.5+sin(rockPoint.x*.24)+rockPoint.z*.23);
    diffuseColor.rgb*=.91+.12*grain+.08*strata;
    float coarse=.5+.27*sin(rockPoint.x*.28+sin(rockPoint.z*.29)*2.1)+.23*cos(rockPoint.z*.36-rockPoint.y*.17);
    float fleck=.5+.24*sin(rockPoint.x*4.1+rockPoint.z*.83)*cos(rockPoint.z*3.5)+.22*sin(rockPoint.y*3.1+rockPoint.x*5.);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.115,.156,.067),smoothstep(.35,.82,coarse+.13*fleck)*.52);
    diffuseColor.rgb*=.86+.24*fleck;`);
  };
  // Retaining courses follow the cut, with a full-width recess around the
  // running track. The lower faceted face is visible through the station piers.
  for(let i=0;i<43;i++){
    const x=1268+i*4.05,z=faceZ(x)+.1,G=h(x,z);
    const height=crest(x,z-5)-1.1;
    if(height<1||Math.abs(x-mouth.x)<9.4)continue;
    const top=G+height,batter=.075;
    b(x,G+height/2,z,4.12,height,.92,i%8===3?0x938a7c:0xa49987);
    b(x,top+.01,z-.38,4.25,.33,1.7,0xc4b9a3);
    if(x<1363||x>1428){
      const rows=5;
      for(let row=0;row<rows;row++){
        const rowH=height/rows,Y=G+rowH*(row+.5),Z=z+(height-rowH*(row+.5))*batter;
        b(x,Y,Z,4.08,rowH,1.14,row%3===1?0x928b7c:0x9d9484);
        b(x,Y+rowH*.47,Z+.58,4.1,.23,.42,0xb3ab97);
        b(x-1.96,Y,Z+.58,.24,rowH,.43,0xb6ad9b);
      }
    }
  }
  // Broken stone and scrub in the horizontal strip between the civil wall
  // and the band of conifers. Each rock shares the local terrain elevation.
  const stones=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshStandardMaterial({roughness:1}),720);
  const shrubs=miniatureTrees(1,520);
  let nr=0,ns=0;
  for(let j=0;j<22;j++)for(let i=0;i<69;i++){
    const r=random(i+73,j),x=1221+3.2*i+2*r,z=faceZ(x)-4.9-j*1.65-random(j,14+i);
    const R=crest(x,z),Y=h(x,z)+R-1;
    const along=(x-mouth.x)*dir.x+(z-mouth.z)*dir.z;
    const across=(x-mouth.x)*sideAxis.x+(z-mouth.z)*sideAxis.z;
    if(along> -5 && along<18 && Math.abs(across)<5.8)continue;
    if(R<4||Math.hypot(x-1315,z+69)<22)continue;
    const patch=.5+.27*Math.sin(x*.14+z*.31)+.22*Math.cos(z*.49-x*.083);
    if(r>.77&&nr<stones.count){
      ob.position.set(x,Y-.08,z);ob.scale.set(.42+r*.79,.18+r*.25,.32+r*.6);ob.rotation.set(.15*r,r*5,.19*r);ob.updateMatrix();
      stones.setMatrixAt(nr,ob.matrix);stones.setColorAt(nr++,color.set(r>.77?0x8d826f:0x9f9078));
    }else if(patch>.48&&r<patch*.72&&ns<shrubs.count){
      ob.position.set(x,Y-.07,z);ob.scale.set(1.4+patch,1+r*.8,1.3+patch);ob.rotation.set(0,r*6,0);ob.updateMatrix();
      shrubs.setMatrixAt(ns,ob.matrix);ns++;
    }
  }
  stones.count=nr;shrubs.count=ns;scene.add(stones,shrubs);
  // Deciduous clumps gather at moist cuts and service-gallery mouths. Several
  // offset crowns form each tree, with taller cedars left visible on the ridge.
  const leaf=miniatureTrees(2,216);
  let crowns=0;
  const pockets=[[1378,-63,16,10],[1397,-74,17,12],[1430,-64,13,10],[1338,-80,14,10],
    [1283,-57,16,9],[1262,-56,12,8],[1408,-47,14,5],[1368,-87,13,9]];
  for(const [X,Z,rx,rz] of pockets)for(let i=0;i<27;i++){
    const spin=6.283*random(X,i),rad=Math.sqrt(random(Z,i+2));
    const x=X+rx*rad*Math.cos(spin),z=Z+rz*rad*Math.sin(spin),land=h(x,z)+crest(x,z)-1;
    const H=3+random(i,X+Z)*4;
    ob.position.set(x,land-.12,z);ob.scale.set(H,H,H*.94);ob.rotation.set(0,spin,0);ob.updateMatrix();
    leaf.setMatrixAt(crowns++,ob.matrix);
  }
  leaf.count=crowns;scene.add(leaf);
  ob.rotation.set(0,0,0);
  // A narrow maintenance ledge runs between the upper galleries. Its short
  // concrete viaduct spans the saddle above the passenger station.
  const gallery=x=>faceZ(x)-16.5+2.3*Math.sin((x-1300)*.035);
  const ledgeHeight=x=>y+12.2+.6*Math.sin((x-1320)*.028);
  for(let j=0;j<27;j++){
    const x=1331+j*4,z=gallery(x),Y=ledgeHeight(x);
    const yaw=-Math.atan2(gallery(x+2)-gallery(x-2),4);
    b(x,Y,z,4.14,.48,2.4,0x83806e,0,yaw);
    for(const side of [-1,1])b(x,Y+.27,z+side*.62,4.15,.09,.08,0x67675d,0,yaw);
    if(j%4===0){
      const land=h(x,z)+Math.max(0,crest(x,z)-1);
      if(land+.65<Y)b(x,(Y+land)/2,z,.76,Y-land,1.6,0x8c877a);
    }
  }
  // Small limestone cheek and shadowed service opening above the main portal.
  const gx=1385,gz=gallery(gx)-2,gy=h(gx,gz)+crest(gx,gz)-1;
  b(gx,gy+1.05,gz,4.4,2.3,.4,0x393831);
  b(gx,gy+2.47,gz,5.4,.47,2.3,0x978a74);
  for(const side of [-1,1])b(gx+side*2.34,gy+1.06,gz,.51,2.35,1.9,0x9f947e);
  const beaconX=1364,beaconZ=-98,beaconY=h(beaconX,beaconZ)+crest(beaconX,beaconZ)-.95;
  b(beaconX,beaconY+1.63,beaconZ,.27,3.4,.27,0xa5a297);
  b(beaconX,beaconY+2.64,beaconZ,1.25,.12,.18,0xb6b4a5);
  const sx=1402,sz=-12;
  const practical=kit();
  for(const s of [-1,1]){
    b(sx,y+.45,sz+s*4.5,54,1.15,3.3,plaster);
    for(let j=-3;j<=3;j++)b(sx+j*8,y+3.55,sz+s*5.6,.26,6,.26,steel);
    b(sx,y+1.05,sz+s*3.12,53,.07,.32,0xb9a063);
    for(let j=-2;j<=2;j++){
      b(sx+j*9,y+5.8,sz+s*4.4,3.1,.22,.52,steel);
      practical.box(sx+j*9,y+5.65,sz+s*4.4,2.8,.09,.36,0xede0b8);
      b(sx+j*9,y+1.62,sz+s*4.9,2.4,.24,.73,0x8d7153);
      for(const dx of [-.85,.85])b(sx+j*9+dx,y+1.33,sz+s*4.9,.2,.54,.5,steel);
    }
  }
  for(let j=0;j<12;j++){
    const a=Math.PI*j/12,c=Math.PI*(j+1)/12;
    const dy=4.1*(Math.sin(c)-Math.sin(a)),dz=6.8*(Math.cos(c)-Math.cos(a));
    const z=sz+3.4*(Math.cos(c)+Math.cos(a)),Y=y+6+2.05*(Math.sin(c)+Math.sin(a));
    b(sx,Y,z,55,.16,Math.hypot(dz,dy)+.055,j%3?0x758e9b:0xb7b6ab,-Math.atan2(dy,dz),0);
    for(let i=-3;i<=3;i++)b(sx+i*8,Y+.1,z,.35,.28,Math.hypot(dz,dy)+.1,plaster,-Math.atan2(dy,dz),0);
  }
  b(sx,y-2.85,sz,42,4.6,9.2,0x969995);
  for(const side of [-1,1])for(let j=-3;j<=3;j++){
    b(sx+j*5.7,y-2.24,sz+side*4.64,5.1,1.6,.16,0x5a6870);
    b(sx+j*5.7,y+3.2,sz+side*5.69,5.7,1.25,.1,0x95a5ad);
  }
  b(sx,y+.83,sz+5.8,9.8,1.05,.18,0x599299);
  // Shop plots present their narrow, signed facades to the same sidewalk.
  const shopWidths=[6.6,8.1,6.4,9.3,7.2,5.8,8.6,6.9,7.5,6.5,8,6.2];
  const paints=[0x888582,0xb5ada1,0x767f83,0x977b72,0xb8b1a2];
  let left=1351;
  const streetPoint=x=>8+.085*(x-1350);
  for(const [i,w] of shopWidths.entries()){
    const x=left+w/2,z=streetPoint(x),G=h(x,z),floors=[4,5,4,3,5,3][i%6],H=floors*3.05,D=8+i%3;
    left+=w+.18;
    const tint=paints[i%paints.length],front=z+D/2;
    b(x,G+H/2-1,z,w,H+2,D,tint);
    b(x,G+H+.22,z,w+.24,.42,D+.22,plaster);
    b(x+.9,G+H+1.04,z-1,w*.4,1.35,2.6,cement);
    for(let f=1;f<floors;f++){
      b(x,G+f*3.05+1.45,front+.07,w*.86,1.78,.18,0x485861);
      for(let j=-1;j<=1;j++)b(x+j*w*.23,G+f*3.05+1.45,front+.2,.11,1.78,.11,plaster);
      if(i%3===1)b(x,G+f*3.05+.45,front+.22,w,.29,.46,plaster);
    }
    b(x,G+1.35,front+.06,w*.88,2.4,.18,0x3c4749);
    const door=x-w*.25;
    practical.box(x+w*.16,G+1.45,front+.17,w*.33,1.48,.07,[0xc7ab82,0xa4bcb5,0xc1b59c][i%3]);
    b(door,G+1.23,front+.22,w*.19,2.25,.14,steel);
    b(door,G+1.53,front+.32,w*.14,1.32,.05,0x879797);
    if(i%3===1)b(x-w*.3,G+H+.85,z+2,.35,1.7,.4,steel);
    b(x,G+2.68,front+.63,w*.96,.36,1.5,[0x375d69,0x865447,0x65744f][i%3]);
    b(x+w*.38,G+5.3,front+.65,.75,3.8,1,[0x465c80,0xb0934e,0x884b40][i%3]);
    for(const side of [-1,1])b(x+side*w*.24,G+1.35,front+.21,.11,2.4,.1,plaster);
  }
  for(let i=0;i<41;i+=9){
    const x=1345+i*2.6,z=streetPoint(x)+11.1,G=h(x,z);
    b(x,G+2.5,z-4.3,.13,4.9,.13,steel);b(x,G+5,z-4,.62,.16,.84,plaster);
  }
  for(let k=0;k<19;k++){
    const G=h(1432,-9),rise=y+.98-G;
    b(1430+k*.52,G+(19-k)*rise/38,-8, .56,(19-k)*rise/19,2.8,plaster);
  }
  // The station is the foreground datum. The right shoulder rises across a saddle.
  const shoulder=(x,z)=>{
    const crest=(X,Z,wx,wz,H)=>H*Math.pow(Math.max(0,1-((x-X)/wx)**2-((z-Z)/wz)**2),1.55);
    const natural=crest(1492,-95,82,65,30)+crest(1396,-86,81,44,15);
    const cut=ease(x,1425,1440)*(1-ease(x,1509,1525))*ease(z,-106,-85)*(1-ease(z,-46,-34));
    const stepHeight=Math.max(13,39-(x-1447)*.22);
    return T.MathUtils.lerp(natural,stepHeight,cut);
  };
  const ridgeVerts=[],ridgeColors=[],faces=[];
  for(let j=0;j<=77;j++)for(let i=0;i<=136;i++){
    const x=1330+2*i,z=-168+j*2,height=shoulder(x,z);
    const edge=ease(Math.min(x-1330,1602-x,z+168,-14-z),0,12);
    ridgeVerts.push(x,h(x,z)+height*edge-1.3-2*(1-edge),z);
    color.set(0x697951).lerp(stoneColor,ease(height,10,25)*ease(z,-110,-88))
      .lerp(new T.Color(0x466252),1-ease(height*edge,0,6));
    ridgeColors.push(color.r,color.g,color.b);
    if(i&&j){const n=j*137+i;faces.push(n-138,n-1,n,n-138,n,n-137);}
  }
  const slopeGeo=new T.BufferGeometry();
  slopeGeo.setAttribute('position',new T.Float32BufferAttribute(ridgeVerts,3));
  slopeGeo.setAttribute('color',new T.Float32BufferAttribute(ridgeColors,3));slopeGeo.setIndex(faces);slopeGeo.computeVertexNormals();
  const rock=new T.MeshStandardMaterial({vertexColors:true,roughness:1,side:T.DoubleSide});
  rock.onBeforeCompile=s=>{
    s.vertexShader='varying vec3 ridgeP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nridgeP=position;');
    s.fragmentShader=`varying vec3 ridgeP;
      float soilHash(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
      float soilNoise(vec3 p){
        vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
        return mix(mix(mix(soilHash(i),soilHash(i+vec3(1,0,0)),f.x),mix(soilHash(i+vec3(0,1,0)),soilHash(i+vec3(1,1,0)),f.x),f.y),
                   mix(mix(soilHash(i+vec3(0,0,1)),soilHash(i+vec3(1,0,1)),f.x),mix(soilHash(i+vec3(0,1,1)),soilHash(i+vec3(1)),f.x),f.y),f.z);
      }
      `+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec3 land=ridgeP-vec3(1450.,700.,-60.);
      float mottling=soilNoise(land*.24),grit=soilNoise(land*1.3);
      vec3 face=cross(dFdx(land),dFdy(land));
      float slope=1.-abs(face.y)/max(length(face),.00001);
      float exposed=smoothstep(.09,.53,slope+.42*(mottling-.5));
      float strata=soilNoise(vec3(land.x*.45,land.y*2.+mottling*1.7,land.z*.45));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.27,.225,.165)*(.64+.62*strata),exposed*.85);
      diffuseColor.rgb*=.63+.47*mottling+.31*grit;
      `);
  };
  const slopeMesh=new T.Mesh(slopeGeo,rock);slopeMesh.userData.plantSoil=true;scene.add(slopeMesh);
  const pine=miniatureTrees(2,200);let trees=0;
  const works=[[1447,-59],[1471,-72],[1495,-80]];
  for(let j=0;j<14;j++)for(let i=0;i<24;i++){
    const n=Math.abs(Math.sin(i*51+j*167)*3137)%1,x=1350+i*7+n*4,z=-155+j*6+n*2;
    if(shoulder(x,z)<3||n<.31||works.some(([cx,cz])=>Math.abs(x-cx)<16&&Math.abs(z-cz)<13)||(x>1450&&z> -118&&z< -76)||((Math.abs(x-1470)<13||Math.abs(x-1506)<26)&&z> -46)||trees===200)continue;
    const H=5+n*7;ob.position.set(x,h(x,z)+shoulder(x,z)-1.25,z);ob.scale.set(H*.89,H,H*.95);ob.rotation.y=n*6;ob.updateMatrix();
    pine.setMatrixAt(trees,ob.matrix);trees++;
  }
  pine.count=trees;scene.add(pine);
  const yard=y+9,panel=0xafa898,dark=0x393e40;
  // Stepped pale casemates read against the darker rock above the rail yard.
  const worksCrest=h(1447,-59)+50;
  for(const [i,[x,z]] of works.entries()){
    const top=worksCrest-i*5,embedded=top-h(x,z)+1;
    b(x,top-embedded/2,z,24.5,embedded,18,panel);
    b(x,top+.16,z,24.8,.45,18.4,plaster);
    const skinV=[],skinI=[],skinC=[];
    for(let row=0;row<6;row++)for(let col=0;col<10;col++){
      const f=row/5,u=col/9,X=x+(u-.5)*28,Z=z+8+f*(10+Math.sin(u*4)*1.6);
      const low=h(X,Z)+shoulder(X,Z)-.35;
      color.set(col%4<2?0x978d79:0x8c8973);skinC.push(color.r,color.g,color.b);
      skinV.push(X,T.MathUtils.lerp(top-10+.9*Math.sin(u*5),low,T.MathUtils.smoothstep(f,0,1)),Z);
      if(row&&col){const n=row*10+col;skinI.push(n-11,n-1,n,n-11,n,n-10);}
    }
    const armorSlope=new T.BufferGeometry();armorSlope.setAttribute('position',new T.Float32BufferAttribute(skinV,3));armorSlope.setAttribute('color',new T.Float32BufferAttribute(skinC,3));armorSlope.setIndex(skinI);armorSlope.computeVertexNormals();
    scene.add(new T.Mesh(armorSlope,rock));
    b(x-1,top+1.05,z-.4,10.8,1.8,8.3,cement);
    scenicTurret(scene,new T.Vector3(x-1,top+1.95,z-.4),1.72);
    // Batter and rectangular ribs follow the exposed, stepped concrete face.
    const front=z+9.4;
    for(let row=0;row<6;row++){
      const Y=top-2.2-row*2.65,Z=front+row*.45;
      b(x,Y,Z,24.9,2.7,1,0xa29c91);
      b(x,Y+1.1,Z+.66,25.2,.25,.68,plaster);
      for(let col=0;col<7;col++)b(x-12.1+col*4.03,Y,Z+.58,.31,2.66,.55,plaster);
    }
  }
  // The band-window block and circular apron belong to the near side of the bend.
  const terrace=(x,z,w,d)=>{
    const bottom=Math.min(...[-1,1].flatMap(s=>[-1,1].map(t=>h(x+s*w/2,z+t*d/2))))-1;
    const H=Math.max(.5,yard-bottom);
    b(x,yard-H/2,z,w,H,d,cement);
    b(x,yard+.01,z,w+.3,.14,d+.3,plaster);
  };
  // The office forecourt and the display apron share a planted earth terrace.
  const bankV=[],bankI=[],bankColors=[];
  const trackSamples=curve.getSpacedPoints(120);
  for(let j=0;j<=35;j++)for(let i=0;i<=62;i++){
    const x=1425+i*2,z=-65+j*2,G=h(x,z);
    const f=ease(x,1425,1456)*(1-ease(x,1529,1549))*ease(z,-65,-44)*(1-ease(z,-11,5));
    const distance=Math.sqrt(trackSamples.reduce((best,p)=>Math.min(best,(p.x-x)**2+(p.z-z)**2),Infinity));
    const embankment=T.MathUtils.lerp(G-1.2,yard-.25,f);
    const underDeck=Math.min(embankment,y-3.2);
    const bankHeight=T.MathUtils.lerp(underDeck,embankment,ease(distance,4.8,9));
    bankV.push(x,bankHeight,z);
    const exposed=Math.sin(x*.12+z*.17)*.16+Math.sin(bankHeight*.8+x*.09)*.09;
    color.set(0x76805d).lerp(new T.Color(0xa79a7e),T.MathUtils.clamp(1-f+exposed,0,1))
      .lerp(new T.Color(0x466252),1-ease(f,0,.3));
    bankColors.push(color.r,color.g,color.b);
    if(i&&j){const n=j*63+i;bankI.push(n-64,n-1,n,n-64,n,n-63);}
  }
  const fill=new T.BufferGeometry();fill.setAttribute('position',new T.Float32BufferAttribute(bankV,3));fill.setAttribute('color',new T.Float32BufferAttribute(bankColors,3));fill.setIndex(bankI);fill.computeVertexNormals();
  const terraceFill=new T.Mesh(fill,rock);terraceFill.userData.plantSoil=true;scene.add(terraceFill);
  const officeX=1471,officeZ=-27;
  terrace(officeX+2,officeZ+1,32,24);
  b(officeX,yard+8.8,officeZ,25,18,18,plaster);
  b(officeX,yard+17.95,officeZ,25.5,.55,18.5,cement);
  b(officeX,yard+18.85,officeZ-1,20,1.4,12,0x808f8e);
  for(let i=0;i<5;i++){
    for(const side of [-1,1]){
      b(officeX,yard+2+i*3.25,officeZ+side*9.03,22.5,1.88,.16,0x384349);
      b(officeX+side*12.53,yard+2+i*3.25,officeZ,.16,1.88,15.6,0x384349);
      for(let j=-2;j<=2;j++)b(officeX+side*12.64,yard+2+i*3.25,officeZ+j*2.86,.12,1.9,.18,plaster);
    }
    for(let j=-3;j<=3;j++)b(officeX+j*2.8,yard+2+i*3.25,officeZ+9.16,.25,1.9,.13,panel);
    for(const side of [-1,1])for(let j=-3;j<=3;j++){
      if((i*7+j*3+side+39)%5!==0)continue;
      practical.box(officeX+j*2.8+1.2,yard+2+i*3.25,officeZ+side*9.16,2.05,1.51,.08,0xcbb995);
    }
  }
  practical.mesh(scene,0,true).name='Misato platform, shop and office lighting';
  // Four display circles are visible across the pan, one briefly occluded by the office.
  const parkedPins=[];
  const terraceX=1505,terraceZ=-27;
  terrace(terraceX,terraceZ,48,32);
  for(const [j,[dx,dz]] of [[-13,7],[8,7],[-7,-7],[13,-7]].entries()){
    const root=new T.Group();root.position.set(terraceX+dx,yard+.16,terraceZ+dz);scene.add(root);
    const disk=new T.Mesh(new T.CircleGeometry(6.15,48),new T.MeshStandardMaterial({color:0xdbd5ca}));
    disk.rotation.x=-Math.PI/2;root.add(disk);
    const ring=new T.Mesh(new T.RingGeometry(5.64,5.77,48),new T.MeshStandardMaterial({color:0xbd9875}));
    ring.rotation.x=-Math.PI/2;ring.position.y=.025;root.add(ring);
    parkedPins.push([root.position.x,root.position.z,root.position.y+2]);root.add(scenicVTOL(true,j).body);root.rotation.y=1.15+j*.075;
  }
  const apronTrees=miniatureTrees(0,18);
  for(let i=0;i<18;i++){
    const office=i<7,H=office?4.6+(i%3)*.55:1.3+(i%3)*.26;
    ob.position.set(office?1459+i*3.7:1484+(i-7)*4,yard,office?-16:-11.4);
    ob.scale.set(H*.8,H,H*.8);ob.rotation.y=i*2;ob.updateMatrix();apronTrees.setMatrixAt(i,ob.matrix);
  }
  apronTrees.userData.planterHeight=yard;scene.add(apronTrees);
  for(let i=0;i<20;i++){
    const x=1482+i*2.38;
    b(x,yard+.66,-11.4,.10,1.3,.10,steel);
  }
  b(1504.6,yard+1.24,-11.4,45.3,.08,.08,steel);
  // Stepped residential balconies: dark sliding doors, mullions and planters.
  const [mx,my,mz]=meta.districts.misato;
  // Gray commercial hall across the side street, visible to the left on pullback.
  const hallX=mx-72,hallZ=mz+22,hallY=h(hallX,hallZ);
  b(hallX,hallY+6,hallZ,41,15,24,0x767981);
  b(hallX,hallY+13.7,hallZ,41.6,.55,24.6,plaster);
  for(let i=-4;i<=4;i++)b(hallX+i*4.15,hallY+14.1,hallZ,3.25,.45,18,0x656b78);
  for(const dx of [-10,0,10]){
    b(hallX+dx,hallY+4.6,hallZ+12.1,6.4,5.3,.25,0x4c535b);
    b(hallX+dx,hallY+7.6,hallZ+13.2,7,.36,2.5,steel);
  }
  b(hallX+8,hallY+10.8,hallZ+12.15,7.2,1.35,.18,0x384e88);
  misatoHome(scene,meta.districts.misato);
  k.mesh(scene);
  return {parkedPins,surface:(x,z)=>h(x,z)+crest(x,z),curve,portalView:{p:mouth.clone().addScaledVector(dir,28).addScaledVector(sideAxis,2.4).add(new T.Vector3(0,5,0)).toArray(),t:mouth.clone().add(new T.Vector3(0,2.8,0)).toArray()}};
}
