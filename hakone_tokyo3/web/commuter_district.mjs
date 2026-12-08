import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {pierFoot} from './pier_foot.mjs';
import {railSections,trackOffset,commuterCar} from './monorail.mjs';
import {scenicTurret} from './scenic_turret.mjs';
import {schoolVector} from './school_grade.mjs';
import * as T from 'three';
import {miniatureTrees} from './woodland_forms.mjs';
import {shoppingCrossing,marketLot} from './shopping_crossing.mjs';
import {misatoStreets} from './misato_streets.mjs';
import {kit} from './city_life.mjs?v=043';
import {pedestrians} from './life_people.mjs?v=037';
import {groundAt} from './lift.mjs?v=041';

const V=T.Vector3;
const railway=[[1556,47],[1571,59],[1594,65],[1633,50],[1649,12],[1636,-64],[1610,-160],[1589,-262],[1625,-323],[1631,-406],[1617,-460],[1598,-480],[1578,-482],[1562,-469],[1556,-449],[1556,-424],[1545,-395],[1500,-376],[1410,-378],[1325,-380],[1251,-397],[1212,-445],[1205,-536],[1217,-609],[1254,-652],[1319,-675]];
const avenue=[[1191,-370],[1180,-436],[1179,-521],[1188,-608],[1220,-681],[1255,-727],[1283,-768]];
const schoolRoad=[[1283,-768],[1270,-802],[1235,-830],[1204,-865],[1194,-898],[1227,-921],[1290,-938],[1320,-966],[1300,-996],[1242,-1012],[1188,-1044],[1163,-1085],[1190,-1123],[1235,-1146],[1248,-1174],[1220,-1204],[1161,-1223],[1148,-1237],[1148,-1260]];
const curve2=pts=>new T.CatmullRomCurve3(pts.map(([x,z])=>new V(x,0,z)));
const railPath=curve2(railway),mainPath=curve2(avenue),upperPath=curve2(schoolRoad);
const lotsGrid=new Map();
const stationStreet=curve2([[1540,-397],[1560,-397],[1574,-403],[1578,-417],[1583,-458],[1592,-505],[1585,-557]]);
const shopBlock=curve2([[1578,-417],[1598,-421],[1611,-439],[1614,-467],[1619,-505],[1615,-535],[1603,-550],[1585,-557]]);
const hillStreet=curve2([[1585,-557],[1558,-572],[1540,-608],[1492,-629],[1440,-642],[1373,-661],[1317,-684],[1272,-717],[1255,-727]]);
for(const [c,r] of [[railPath,8],[mainPath,27],[upperPath,20],[stationStreet,22],[hillStreet,20],[shopBlock,18]]){
  for(const p of c.getSpacedPoints(Math.ceil(c.getLength()/4))){
    const key=Math.floor(p.x/50)+','+Math.floor(p.z/50);
    if(!lotsGrid.has(key))lotsGrid.set(key,[]);lotsGrid.get(key).push([p.x,p.z,r]);
  }
}
export function reserved(x,z,extra=0){
  if(marketLot(x,z,extra))return true;
  for(let i=Math.floor((x-40)/50);i<=Math.floor((x+40)/50);i++)for(let j=Math.floor((z-40)/50);j<=Math.floor((z+40)/50);j++){
    if(lotsGrid.get(i+','+j)?.some(([a,b,r])=>(a-x)**2+(b-z)**2<(r+extra)**2))return true;
  }
  return false;
}

// Sample the transformed city terrain and retaining benches in world coordinates.
export function districtGround(meshes,bounds=[925,1740,-1400,150]){
  const bins=new Map(),size=40;
  for(const g of meshes){
    const p=g.attributes.position,ix=g.index;
    for(let i=0;i<(ix?.count??p.count);i+=3){
      const [a,b,c]=[0,1,2].map(j=>new V().fromBufferAttribute(p,ix?ix.getX(i+j):i+j));
      const x0=Math.min(a.x,b.x,c.x),x1=Math.max(a.x,b.x,c.x),z0=Math.min(a.z,b.z,c.z),z1=Math.max(a.z,b.z,c.z);
      if(bounds&&(x1<bounds[0]||x0>bounds[1]||z1<bounds[2]||z0>bounds[3]))continue;
      const det=(b.z-c.z)*(a.x-c.x)+(c.x-b.x)*(a.z-c.z);
      if(Math.abs(det)<.01)continue;
      const tri=[a,b,c,det];
      for(let u=Math.floor(x0/size);u<=Math.floor(x1/size);u++)for(let v=Math.floor(z0/size);v<=Math.floor(z1/size);v++){
        const k=u+','+v;if(!bins.has(k))bins.set(k,[]);bins.get(k).push(tri);
      }
    }
  }
  return (x,z)=>{
    let top;
    for(const [a,b,c,det] of bins.get(Math.floor(x/size)+','+Math.floor(z/size))??[]){
      const u=((b.z-c.z)*(x-c.x)+(c.x-b.x)*(z-c.z))/det,v=((c.z-a.z)*(x-c.x)+(a.x-c.x)*(z-c.z))/det;
      if(u>=-.00001&&v>=-.00001&&u+v<=1.00001)top=Math.max(top??-Infinity,u*a.y+v*b.y+(1-u-v)*c.y);
    }
    return top;
  };
}

export function commuterDistrict(scene,dem,shots,firstRail,options,surface){
  const ground=(x,z)=>surface(x,z) ?? groundAt(dem,x,z),k=kit(),b=k.box;
  misatoStreets(scene,ground);
  const concrete=0x9b998c,asphalt=0x52585a,iron=0x656968,mark=0xe1dcca;
  function beam(a,c,w,H,color){
    const d=c.clone().sub(a),m=c.clone().add(a).multiplyScalar(.5),L=d.length();
    const yaw=Math.atan2(d.x,d.z),pitch=-Math.atan2(d.y,Math.hypot(d.x,d.z));
    b(m.x,m.y,m.z,w,H,L+.09,color,pitch,yaw);

  }
  function section(c,t,side=0){
    const p=c.getPointAt(t),d=c.getTangentAt(t);
    p.x+=d.z*side;p.z-=d.x*side;
    return [p,d];
  }
  const railNodes=railPath.getSpacedPoints(230);
  const grades=railNodes.map(p=>ground(p.x,p.z)+12);
  grades[0]=firstRail.getPointAt(1).y;
  for(let i=1;i<grades.length;i++)grades[i]=Math.max(grades[i],grades[i-1]-.074*railNodes[i].distanceTo(railNodes[i-1]));
  for(let i=grades.length-2;i>=0;i--)grades[i]=Math.max(grades[i],grades[i+1]-.074*railNodes[i].distanceTo(railNodes[i+1]));
  const offset=firstRail.getPointAt(1).y-grades[0];
  railNodes.forEach((p,i)=>p.y=grades[i]+offset*Math.max(0,1-i/24));
  const rail=new T.CatmullRomCurve3(railNodes);
  // Center the platform on the eastern return bend alongside the estate.
  let stationT=0,bestDistance=Infinity;
  for(let j=0;j<=1000;j++){
    const p=rail.getPointAt(j/1000),d=Math.hypot(p.x-1556,p.z+443);
    if(d<bestDistance){bestDistance=d;stationT=j/1000;}
  }
  const halfStation=22/rail.getLength(),stations=[stationT-halfStation,stationT+halfStation];
  // The miniature stops showing the line north of the estate. Carry the return
  // through the rising ground, joining the original tunnel inside the wooded hill.
  const north=rail.getPointAt(1),south=firstRail.getPointAt(0);
  const northHeading=rail.getTangentAt(1),southHeading=firstRail.getTangentAt(0);
  const backPlan=curve2([[north.x,north.z],[north.x+15*northHeading.x,north.z+15*northHeading.z],
    [1370,-679],[1423,-661],[1481,-636],[1500,-580],[1470,-460],
    [1410,-350],[1352,-251],[1302,-180],[1276,-133],[1269,-105],[1275,-80],
    [south.x-15*southHeading.x,south.z-15*southHeading.z],[south.x,south.z]]);
  const returnNodes=backPlan.getSpacedPoints(180),backLength=backPlan.getLength();
  returnNodes.forEach((p,i)=>{
    const u=i/(returnNodes.length-1);
    const grade=T.MathUtils.lerp(north.y,south.y,T.MathUtils.smoothstep(u,0,1));
    p.y=grade+northHeading.y*backLength*u*(1-T.MathUtils.smoothstep(u,0,.10))
      -12*T.MathUtils.smoothstep(u,0,.52)*(1-T.MathUtils.smoothstep(u,.56,1));
  });
  const returnRail=new T.CatmullRomCurve3(returnNodes);
  const covered=p=>ground(p.x,p.z)>p.y+5.5;
  for(let i=0;i<returnNodes.length-1;i++){
    const a=returnNodes[i],c=returnNodes[i+1],d=c.clone().sub(a).normalize();
    const side=new V(-d.z,0,d.x).normalize();
    for(const [lateral,width,height,dy,color] of railSections){
      const from=a.clone().addScaledVector(side,lateral),to=c.clone().addScaledVector(side,lateral);
      from.y+=dy;to.y+=dy;beam(from,to,width,height,color);
    }
    if(!covered(a)){
      if(i%4===0&&a.y-ground(a.x,a.z)>2){
        b(a.x,a.y-1.65,a.z,5.65,.55,2.7,concrete,0,Math.atan2(d.x,d.z));
        const base=pierFoot(ground,a.x,a.z,2.1,2.6);b(a.x,(a.y+base)/2-.7,a.z,2.1,a.y-base,2.6,concrete);
      }
    }
    if(i>=returnNodes.length-9 || ground(a.x,a.z)>a.y-2 && (!covered(a)||covered(a)!==covered(c))){
      const span=a.distanceTo(c),center=a.clone().lerp(c,.5),heading=Math.atan2(d.x,d.z);
      b(center.x,center.y-1.39,center.z,11.7,.38,span+.12,0x3b4241,0,heading);
      for(const s of [-1,1]){
        const wall=center.clone().addScaledVector(side,s*5.5);wall.y+=2.8;
        b(wall.x,wall.y,wall.z,.85,6.8,span+.12,concrete,0,heading);
      }
      b(center.x,center.y+6.2,center.z,11.7,.85,span+.12,concrete,0,heading);
    }
  }
  // A short cut-and-cover section crosses the saddle behind Misato's hill.
  // Grade the soil back into the natural slope over the shallowest part of the tunnel.
  const earth=[],earthFaces=[];
  for(const p of returnNodes.filter(p=>p.z>-196&&p.z< -101)){
    const centerGround=ground(p.x,p.z);
    const fill=Math.max(0,p.y+7-centerGround);
    for(const offset of [-16,-8,0,8,16]){
      const x=p.x+offset,base=ground(x,p.z);
      earth.push(x,base-.15+fill*(1-T.MathUtils.smoothstep(Math.abs(offset),3,16)),p.z);
    }
    const n=earth.length/3-5;
    if(n)for(let j=0;j<4;j++)earthFaces.push(n-5+j,n+j,n+j+1,n-5+j,n+j+1,n-4+j);
  }
  const berm=new T.BufferGeometry();berm.setAttribute('position',new T.Float32BufferAttribute(earth,3));berm.setIndex(earthFaces);berm.computeVertexNormals();
  const bermMesh=new T.Mesh(berm,new T.MeshStandardMaterial({color:0x6a7952,roughness:1,side:T.DoubleSide}));bermMesh.userData.plantSoil=true;scene.add(bermMesh);
  for(let i=0;i<230;i++){
    const t=i/230,u=(i+1)/230;
    for(const [s,w,H,dh,col] of railSections){
      const [a]=section(rail,t,s),[c]=section(rail,u,s);a.y+=dh;c.y+=dh;beam(a,c,w,H,col);
    }
    if(i%5===0){
      const [p]=section(rail,t);const H=p.y-ground(p.x,p.z);
      if(p.x>1175&&p.x<1242&&Math.abs(p.z+511)<8){
        // A portal frame leaves the side street clear below the elevated line.
        for(const z of [-521,-501]){
          const foot=pierFoot(ground,p.x,z,2,1.55),column=p.y-2.2-foot;
          b(p.x,foot+column/2,z,2,column,1.55,concrete);
        }
        b(p.x,p.y-2.05,-511,2.8,1.4,22.5,concrete);
      }else if(H>2){
        const [,tangent]=section(rail,t),rotation=Math.atan2(tangent.x,tangent.z);
        const foot=pierFoot(ground,p.x,p.z,3.6,4,rotation),head=p.y-.9;
        b(p.x,(head+foot)/2,p.z,2.2,head-foot,2.8,concrete,0,rotation);
        b(p.x,p.y-2.15,p.z,5.95,1.65,2.9,0x91928a,0,rotation);
        b(p.x,p.y-1.58,p.z,6.2,.35,3.1,0xb3b2a9,0,rotation);
        b(p.x,foot+.70,p.z,3.6,1.4,4,0x888981,0,rotation);
      }
    }
  }
  // The recording reaches this depot after the open viaduct and skyline.
  // Keep the through track at the left edge and fan the depot tracks off it.
  const depotIndex=railNodes.reduce((best,p,i)=>Math.abs(p.z+224)<Math.abs(railNodes[best].z+224)?i:best,0);
  const mouth=railNodes[depotIndex],dir=railNodes[depotIndex+1].clone().sub(mouth);dir.y=0;dir.normalize();
  const right=new V(-dir.z,0,dir.x),depotYaw=Math.atan2(dir.x,dir.z);
  const at=(s,l,y)=>mouth.clone().addScaledVector(dir,l).addScaledVector(right,s).add(new V(0,y,0));
  function shed(s,l,y,w,H,D,col){
    const p=at(s,l,y);b(p.x,p.y,p.z,w,H,D,col,0,depotYaw);
  }
  const pale=0xb3b2a9,shadow=0x3d4446,base=-8.7;
  const fittings=kit();
  function lamp(s,l,y,w,h,d,col){
    const p=at(s,l,y);fittings.box(p.x,p.y,p.z,w,h,d,col,0,depotYaw);
  }
  shed(13,-6,base,23,.6,44,0x80837c);
  shed(13,2,-.66,23,1.25,36,pale);
  shed(13,-27,base,23,.65,20,pale);
  for(const side of [2.5,13,23.5])for(const l of [-36,-18,1,17]){
    const xy=at(side,l,base),foot=ground(xy.x,xy.z)-.45;
    if(xy.y>foot)b(xy.x,(xy.y+foot)/2,xy.z,1.25,xy.y-foot,1.3,concrete,0,depotYaw);
  }
  shed(2,-27,base+1.45,.65,3,20,pale);
  // Leave a vehicle entrance between the access street and the loading court.
  for(const [l,d] of [[-33,8],[-19,4]])shed(24,l,base+1.45,.65,3,d,pale);
  for(let i=0;i<8;i++)shed(2.5+i*2.9,-36,base+1.6,2.75,3.2,.55,pale);
  for(const side of [2,24]){
    for(const l of [-14,0,17])shed(side,l,-4.6,1.05,7.1,1.5,pale);
    shed(side,2,-1.7,1.05,1.1,36,pale);
    shed(side,12,2.65,.85,5.5,16,pale);
  }
  for(const side of [2.74,23.23]){
    shed(side,0,.16,.82,.22,31,0x939a92);
    for(let l=-14;l<=14;l+=2)shed(side,l,.29,.62,.055,.38,0xc5ad66);
  }
  shed(13,20,-1.15,23,14,1.1,shadow);
  shed(13,1,-1.38,21.1,.13,33,0x565852);
  shed(3.2,1,base+3.1,.22,6.1,31,0x51514f);
  shed(13,14,base+3.05,20.5,6.1,.32,0x474a48);
  shed(13,12,5.65,24,1.1,17,pale);
  shed(13,4,6.9,24,2.2,1.4,pale);
  for(let i=0;i<16;i++)shed(2.3+i*1.4,3.24,6.98,1.16,.88,.12,0x4d5c61);
  for(const i of [1,2,5,8,9,13])lamp(2.3+i*1.4,3.16,6.98,.96,.61,.06,0xf1d098);
  for(const l of [-29,-21,-13,-5,3]){
    if(l===-21)continue;
    shed(24.2,l,base+2.5,.16,5,.16,iron);
    shed(23.8,l,base+5.05,1.05,.19,.55,shadow);
    lamp(23.6,l,base+4.93,.6,.1,.38,0xffddab);
  }
  for(const l of [-11,-3,5,12]){
    shed(13,l,-1.88,20,.7,.36,0x666d70);
    lamp(13,l,-2.27,4.2,.14,.26,0xe3e9d8);
  }
  // The lower workshop reads from across the valley through its tall open bays.
  for(const l of [-12,-4,4,12]){
    shed(23.82,l,-3.2,.26,2.4,5.8,0x434e51);
    lamp(24,l,-3.2,.09,1.66,5.3,0xab9c79);
    for(const shift of [-1.8,0,1.8])shed(24.09,l+shift,-3.2,.12,2.05,.15,iron);
    shed(24.12,l,-3.17,.14,.13,5.7,iron);
  }
  for(const s of [4.6,8.95,13.3,17.65,22]){
    for(let l=-14;l<19;l+=1.65)shed(s,l,.015,2.18,.1,.32,0x77746c);
  }
  for(let i=0;i<12;i++){
    if(i>=4&&i<=8)continue;
    shed(24,-35+i*1.6,base+3.45,.14,.94,.14,iron);
  }
  for(const [l,d] of [[-32.7,5.1],[-18.6,4.6]])shed(24,l,base+3.9,.12,.14,d,iron);

  // Three static scenic mounts share the depot's roof and step up the hillside.
  // Local coordinates keep the platform, roof edge and tiers in one assembly.
  const emplacements=new T.Group();emplacements.name='Depot stepped roof emplacements';
  scene.add(emplacements);
  for(const [i,l] of [13,25,37].entries()){
    const s=18+i*1.9,top=8+i*3.1,w=12-i*.8;
    shed(s,l,(top+4.9)/2,w,top-4.9,11.8,0x9e9e90);
    shed(s,l,top+.18,w+.5,.42,12.2,0xc1c1ac);
    shed(s,l,top+.51,w-1,.27,10.3,0x879070);
    scenicTurret(emplacements,at(s,l,top+.645),1.72);
    for(let j=0;j<3;j++)shed(s+w*.5+.04,l-3.6+j*2.9,top-1.25,.09,.72,1.7,0x75786d);
    for(const edge of [-1,1]){
      for(let m=-2;m<=2;m++)shed(s+edge*(w*.5-.28),l+m*2.6,top+.95,.12,1.3,.12,iron);
      shed(s+edge*(w*.5-.28),l,top+1.56,.14,.14,10.7,iron);
      shed(s+edge*(w*.5+.08),l,top-2.1,.19,.18,11.7,0x7b8077);
    }
  }
  const pines=miniatureTrees(2,36);
  const treePose=new T.Object3D();
  for(let i=0;i<36;i++){
    const row=Math.floor(i/12),col=i%12,s=10.4-row*1.65,l=21+col*1.5+.55*Math.sin(i*17);
    const floor=at(s,l,0),rise=T.MathUtils.smoothstep(l,18,24)*(1-T.MathUtils.smoothstep(l,32,47));
    const soil=ground(floor.x,floor.z)-.5,H=3.1+(i*11%7)*.32;
    treePose.position.copy(floor);treePose.position.y=soil+rise*Math.max(0,mouth.y+10-soil-.5)-.08;
    treePose.scale.set(H*.88,H,H*.94);treePose.rotation.y=i;treePose.updateMatrix();
    pines.setMatrixAt(i,treePose.matrix);
  }
  scene.add(pines);
  const split=Math.max(0,depotIndex-13)/(railNodes.length-1),tangent=rail.getTangent(split);
  const start=rail.getPoint(split).addScaledVector(new V(-tangent.z,0,tangent.x),trackOffset),entry=at(4.6,-15,0);
  const approach=new T.CubicBezierCurve3(start,start.clone().addScaledVector(tangent,18),entry.clone().addScaledVector(dir,-14),entry);
  for(let j=0;j<22;j++){
    const a=approach.getPoint(j/22),z=approach.getPoint((j+1)/22);
    const aa=a.clone(),zz=z.clone();aa.y+=T.MathUtils.lerp(.02,.265,j/22)-.625;zz.y+=T.MathUtils.lerp(.02,.265,(j+1)/22)-.625;beam(aa,zz,1.12,1.25,concrete);
    for(const side of [-.55,.55])beam(a.clone().addScaledVector(right,side),z.clone().addScaledVector(right,side),.12,.18,iron);
  }
  // A narrow service gangway runs beside the outer guideway.
  shed(23.8,-6,.44,1.28,.20,22.5,0x919693);
  for(let j=0;j<10;j++)shed(24.36,-16.8+j*2.4,1.05,.09,1.18,.09,0xc69a48);
  for(const y of [.99,1.63])shed(24.36,-6,y,.08,.08,22.3,0xb99956);
  for(const l of [6,11,16]){
    shed(13,l,4.94,21.1,.27,.23,0x667278);
    for(const s of [5,13,21])lamp(s,l,4.76,2.7,.10,.23,0xffe9c3);
    shed(23.22,l,2.1,.35,1.42,.85,0x728482);
  }
  // Service cabinets beside the switches, with recessed doors and cable trunking.
  for(let j=0;j<4;j++){
    const l=-9.5+j*2.1;
    shed(23.84,l,1.34,.82,1.86,1.42,0x9ca7a8);
    shed(23.40,l,1.34,.065,1.64,1.25,0x637479);
    shed(23.35,l,1.37,.06,1.52,1.16,0xbfc4bf);
    shed(23.29,l-.38,1.35,.07,.25,.06,shadow);
    for(let n=0;n<3;n++)shed(23.30,l,1.78+n*.08,.05,.035,.61,iron);
  }
  const numbering=document.createElement('canvas');numbering.width=512;numbering.height=48;
  const nc=numbering.getContext('2d');nc.fillStyle='#babbb2';nc.fillRect(0,0,512,48);
  nc.fillStyle='#585953';nc.textAlign='center';nc.font='32px sans-serif';
  for(let j=0;j<8;j++){nc.fillStyle='#848b87';nc.fillRect(j*64,0,1,48);nc.fillStyle='#3e494b';nc.fillText(String(8-j),(j+.5)*64,36);}
  const numberTex=new T.CanvasTexture(numbering);numberTex.colorSpace=T.SRGBColorSpace;
  const lintel=new T.Mesh(new T.PlaneGeometry(21.9,.96),new T.MeshStandardMaterial({map:numberTex}));
  lintel.position.copy(at(13,3.15,5.9));lintel.rotation.y=depotYaw+Math.PI;scene.add(lintel);
  const nameboard=document.createElement('canvas');nameboard.width=768;nameboard.height=144;
  const pen=nameboard.getContext('2d');pen.fillStyle='#d2d5ce';pen.fillRect(0,0,768,144);
  pen.fillStyle='#3f5961';pen.fillRect(0,0,16,144);pen.fillRect(18,126,750,5);
  pen.font='bold 51px sans-serif';pen.fillText('第３新東京市モノレール',35,63);
  pen.font='32px sans-serif';pen.fillText('美里地区　車両基地   /   MISATO DEPOT',36,107);
  const depotMap=new T.CanvasTexture(nameboard);depotMap.colorSpace=T.SRGBColorSpace;depotMap.anisotropy=8;
  const plaque=new T.Mesh(new T.PlaneGeometry(6.4,1.19),new T.MeshStandardMaterial({map:depotMap}));
  plaque.position.copy(at(9.1,3.11,6.91));plaque.rotation.y=depotYaw+Math.PI;scene.add(plaque);
  for(let i=0;i<5;i++){
    const end=4.6+i*4.35;
    if(i<4){
      const side=0;
      const turnout=new T.CubicBezierCurve3(at(end+side,-13,-.36),at(end+side,-6,-.36),at(end+4.35+side,-5,-.36),at(end+4.35+side,3,-.36));
      for(let j=0;j<16;j++){
        const a=turnout.getPoint(j/16),b=turnout.getPoint((j+1)/16);
        beam(a,b,1.12,1.25,concrete);
        const lift=new V(0,.64,0);
        beam(a.clone().add(lift),b.clone().add(lift),1.17,.065,0xb9bab5);
        for(const dx of [-.54,.54]){
          const offset=right.clone().multiplyScalar(dx);offset.y=.30;
          beam(a.clone().add(offset),b.clone().add(offset),.085,.12,iron);
        }
        if(j%2===0){const plate=a.clone().lerp(b,.07);plate.y+=.685;
          fittings.box(plate.x,plate.y,plate.z,1.08,.024,.055,0x716e62,0,depotYaw);}
      }
    }
    shed(end,2,-.52,1.42,1.57,34,0x92948d);
    for(const side of [-.73,.73])shed(end+side,2,-.19,.09,.15,34,iron);
    if(i<2){
      for(const [j,l] of [-4,6.88].entries()){
        const vehicle=commuterCar(scene,10.4,i===1,j===0);
        vehicle.position.copy(at(end,l+(i?0:2.8),.27));
        vehicle.rotation.y=depotYaw+Math.PI;
      }
    }
  }
  fittings.mesh(scene,0,true).name='Misato depot practical lights';
  // Recessed maintenance bay and access road underneath the train deck.
  new GLTFLoader().load('/models/misato-depot.glb',({scene:model})=>{
    model.name='Misato maintenance depot fittings';
    model.position.copy(mouth);
    model.rotation.y=depotYaw;
    model.traverse(part=>{if(part.isMesh){part.castShadow=true;part.receiveShadow=true;}});
    scene.add(model);
  });
  // Soft contact and tire grime stay on the apron as daylight moves.
  const patina=document.createElement('canvas');patina.width=128;patina.height=128;
  const pc=patina.getContext('2d'),fade=pc.createRadialGradient(64,64,3,64,64,63);
  fade.addColorStop(0,'rgba(41,38,32,.53)');fade.addColorStop(.48,'rgba(48,44,39,.34)');fade.addColorStop(1,'rgba(52,48,41,0)');
  pc.fillStyle=fade;pc.fillRect(0,0,128,128);
  const contactMap=new T.CanvasTexture(patina);contactMap.colorSpace=T.SRGBColorSpace;
  const contact=new T.MeshBasicMaterial({map:contactMap,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
  for(const [s,l,w,d] of [[16.9,-18,4.4,9.4],[6.4,-27.15,3.4,6.4],[11,-21,3.6,5.5],[6,-5,5,5],[13,6,16,9]]){
    const patch=new T.Mesh(new T.PlaneGeometry(w,d),contact);
    patch.rotation.order='YXZ';patch.rotation.set(-Math.PI/2,depotYaw,0,'YXZ');
    patch.position.copy(at(s,l,l< -17?-8.361:-8.385));scene.add(patch);
  }
  const roadLevel=l=>{
    const p=at(29,l,0),floor=ground(p.x,p.z)+.32;
    return T.MathUtils.lerp(floor,mouth.y+base+.08,T.MathUtils.smoothstep(l,-69,-40));
  };
  for(let j=-35;j<11;j++){
    const p=at(29,j*2,0),q=at(29,(j+1)*2,0);
    p.y=roadLevel(j*2);q.y=roadLevel((j+1)*2);beam(p,q,8,.48,asphalt);
  }
  // Regrade the service court and road together, down to the surrounding slope.
  const fill=[],indices=[],soilColors=[];
  for(let j=0;j<=24;j++)for(let i=0;i<=15;i++){
    const s=-9+i*3.45,l=-73+j*4.05,p=at(s,l,0),G=ground(p.x,p.z);
    const f=T.MathUtils.smoothstep(s,-9,1)*(1-T.MathUtils.smoothstep(s,33,42))*T.MathUtils.smoothstep(l,-73,-38);
    const Y=T.MathUtils.lerp(G-.48,roadLevel(l)-.33,f);
    fill.push(p.x,Y,p.z);
    const cut=T.MathUtils.smoothstep(Math.abs(Y-G),1,9)*(1-T.MathUtils.smoothstep(s,24,27));
    const tone=new T.Color(0x78835f).lerp(new T.Color(0x948570),cut*.85);
    tone.multiplyScalar(.9+.12*Math.sin(s*.45+l*.14)*Math.cos(l*.37));
    soilColors.push(tone.r,tone.g,tone.b);
    if(i&&j){const n=j*16+i;indices.push(n-17,n-1,n,n-17,n,n-16);}
  }
  const grading=new T.BufferGeometry();grading.setAttribute('position',new T.Float32BufferAttribute(fill,3));grading.setIndex(indices);grading.computeVertexNormals();
  grading.setAttribute('color',new T.Float32BufferAttribute(soilColors,3));
  scene.add(new T.Mesh(grading,new T.MeshStandardMaterial({vertexColors:true,roughness:1,side:T.DoubleSide})));
  // Cast panels follow the outside edge of the road down to the natural slope.
  for(let l=-65;l<20;l+=3){
    const p=at(33.3,l,0),top=roadLevel(l)-mouth.y,bottom=ground(p.x,p.z)-mouth.y-.55;
    if(top-bottom<.6)continue;
    shed(33.3,l,(top+bottom)/2,.6,top-bottom,3.02,Math.round(l)%2?0x948f81:0x9c978a);
    shed(33.3,l,top+.15,.83,.3,3.05,pale);
    for(let level=top-1;level>bottom;level-=2.2)shed(33.65,l,level,.18,.13,2.94,0x77796f);
  }
  for(const s of [24.8,33.2])shed(s,15,base+2.7,.82,5.5,11,concrete);
  shed(29,15,base+5.65,9.2,.9,11,pale);shed(29,20.3,base+2.6,7.6,5.1,.55,0x303433);
  for(let r=0;r<4;r++)for(let c=0;c<5;c++)shed(23.6+c*2.55,10.2,base+6.6+r*1.57,2.49,1.51,.63,concrete);
  // An earth-covered cutting wraps around the back wall and the upper right jamb.
  const bank=[],tri=[],dirt=[],bushes=[];
  for(let j=0;j<=18;j++)for(let i=0;i<=22;i++){
    const l=8+j*2.2,s=-1+i*1.8,p=at(s,l,0),G=ground(p.x,p.z);
    const rise=T.MathUtils.smoothstep(l,18,24)*T.MathUtils.smoothstep(s,-1,4)*(1-T.MathUtils.smoothstep(s,26,38))*(1-T.MathUtils.smoothstep(l,32,47));
    const ht=Math.max(G-.5,G-.5+rise*Math.max(0,mouth.y+10-G));
    if(j>7&&j<17&&i>3&&i<20&&(i+j*3)%4===0)bushes.push([p.x,ht,p.z,1+((i*3+j)%5)*.3]);
    bank.push(p.x,ht,p.z);const tint=new T.Color(l<23?0x8b8979:0x69835a);tint.multiplyScalar(.94+.06*Math.sin(i+j*2));dirt.push(tint.r,tint.g,tint.b);
    if(i&&j){const n=j*23+i;tri.push(n-24,n-1,n,n-24,n,n-23);}
  }
  const embankment=new T.BufferGeometry();embankment.setAttribute('position',new T.Float32BufferAttribute(bank,3));embankment.setAttribute('color',new T.Float32BufferAttribute(dirt,3));embankment.setIndex(tri);embankment.computeVertexNormals();const cutting=new T.Mesh(embankment,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide}));cutting.userData.plantSoil=true;scene.add(cutting);
  const brush=miniatureTrees(1,bushes.length);
  const poseBrush=new T.Object3D();
  bushes.forEach(([x,y,z,r],i)=>{poseBrush.position.set(x,y,z);poseBrush.scale.set(r*2.7,r*1.5,r*2.8);poseBrush.rotation.y=i;poseBrush.updateMatrix();brush.setMatrixAt(i,poseBrush.matrix);});scene.add(brush);
  const canopy=[],roofTris=[];
  for(let i=0;i<12;i++){
    const t=T.MathUtils.lerp(...stations,i/12),u=T.MathUtils.lerp(...stations,(i+1)/12);
    const [a]=section(rail,t,6.15),[c]=section(rail,u,6.15);
    a.y+=.64;c.y+=.64;beam(a,c,3.5,.65,concrete);
    if(i%2===0)b(a.x,a.y+2.1,a.z,.23,4.3,.23,iron);
    for(const [side,w,col] of [[4.57,.33,0xd6bb65],[7.69,.12,0x48575a]]){
      const [a]=section(rail,t,side),[c]=section(rail,u,side);
      a.y+=1;c.y+=1;beam(a,c,w,.08,col);
    }
    for(let rib=0;rib<8;rib++){
      const n=canopy.length/3;
      for(const [f,j] of [[t,rib],[u,rib],[u,rib+1],[t,rib+1]]){
        const phi=j*Math.PI/8,[p]=section(rail,f,3.75+5.6*Math.cos(phi));
        canopy.push(p.x,p.y+4.7+2.5*Math.sin(phi),p.z);
      }
      roofTris.push(n,n+1,n+2,n,n+2,n+3);
      if(i%3===0){
        const a=new V().fromArray(canopy,n*3),c=new V().fromArray(canopy,(n+3)*3);a.y+=.08;c.y+=.08;
        beam(a,c,.18,.14,0x5b8889);
      }
    }
    if(i%3===0){
      const [q,d]=section(rail,t,7.70),yaw=Math.atan2(d.x,d.z);
      b(q.x,q.y+2.95,q.z,.18,4.2,.19,iron,0,yaw);
      b(q.x,q.y+3.85,q.z,.22,.75,2.9,0x395c68,0,yaw);
    }
  }
  const canopyGeo=new T.BufferGeometry();canopyGeo.setAttribute('position',new T.Float32BufferAttribute(canopy,3));canopyGeo.setIndex(roofTris);canopyGeo.computeVertexNormals();
  const canopyMesh=new T.Mesh(canopyGeo,new T.MeshStandardMaterial({color:0x8abcb7,metalness:.12,roughness:.61,side:T.DoubleSide}));canopyMesh.name='Area06_eastern_station_canopy';scene.add(canopyMesh);
  // South entrance. Each flight runs alongside the platform, then folds back
  // at a shared landing, leaving the shop roofs and bridge approach clear.
  const stairEnds=[stations[0],stations[0]-.012];
  const [foot]=section(rail,stairEnds[0],8.10),[head]=section(rail,stairEnds[0],6.10);
  const topY=head.y+.96,footY=ground(foot.x,foot.z)+.43,midY=(topY+footY)*.5;
  function flight(from,to,offset,y0,y1){
    const steps=Math.max(2,Math.ceil(Math.abs(y0-y1)/.19));
    for(let j=0;j<steps;j++){
      const [a]=section(rail,T.MathUtils.lerp(from,to,j/steps),offset);
      const [z]=section(rail,T.MathUtils.lerp(from,to,(j+1)/steps),offset);
      a.y=z.y=T.MathUtils.lerp(y0,y1,(j+.5)/steps)-.1;
      beam(a,z,1.75,.2,concrete);
    }
    for(const side of [-.83,.83]){
      const [a]=section(rail,from,offset+side),[z]=section(rail,to,offset+side);
      a.y=y0+1;z.y=y1+1;beam(a,z,.07,.075,iron);
      for(let j=0;j<=5;j++){
        const f=j/5,[q]=section(rail,T.MathUtils.lerp(from,to,f),offset+side);
        b(q.x,T.MathUtils.lerp(y0,y1,f)+.5,q.z,.065,1,.065,iron);
      }
    }
  }
  flight(stairEnds[0],stairEnds[1],6.10,topY,midY);
  flight(stairEnds[1],stairEnds[0],8.10,midY,footY);
  const [mid]=section(rail,stairEnds[1],7.10),yawStair=Math.atan2(rail.getTangentAt(stairEnds[1]).x,rail.getTangentAt(stairEnds[1]).z);
  b(mid.x,midY-.12,mid.z,3.95,.24,2.15,concrete,0,yawStair);
  b(foot.x,footY-.12,foot.z,2.1,.24,2.5,concrete,0,yawStair);
  const midBase=ground(mid.x,mid.z);
  b(mid.x,(midBase+midY)/2,mid.z,1,midY-midBase,1.6,concrete,0,yawStair);
  // A street-level wicket, its lit glazing, and the awning over the entrance stair.
  const [lobby,lobbyDir]=section(rail,stations[0]+.002,11.65);
  const lobbyY=ground(lobby.x,lobby.z),lobbyYaw=Math.atan2(lobbyDir.x,lobbyDir.z);
  function lobbyPart(side,forward,height,w,h,D,col){
    b(lobby.x+lobbyDir.z*side+lobbyDir.x*forward,lobbyY+height,
      lobby.z-lobbyDir.x*side+lobbyDir.z*forward,w,h,D,col,0,lobbyYaw);
  }
  lobbyPart(0,0,1.53,4.2,3.25,8.1,0xb2ad9c);
  lobbyPart(0,0,3.37,5.3,.38,8.8,0x507d7e);
  for(const f of [-2.65,-1.1,1.1,2.65])lobbyPart(2.12,f,1.65,.09,1.65,1.32,0x54727a);
  lobbyPart(2.16,0,1.25,.1,2.55,.9,0x39494c);
  lobbyPart(2.63,0,2.8,1.1,.18,6.6,0xe1d6bc);
  const stationWalk=curve2([[foot.x,foot.z],[foot.x+2.7,foot.z-1],[1574,-461],[1577,-463]]);
  const lane=stationWalk.getSpacedPoints(32);
  for(let i=1;i<lane.length;i++){
    const a=lane[i-1].clone(),z=lane[i].clone();
    a.y=ground(a.x,a.z)+.35;z.y=ground(z.x,z.z)+.35;
    if(i===1)a.y=footY-.06;

    beam(a,z,2.15,.24,concrete);
  }
  const people=[],signs=[];
  const names=['青葉書店','山の薬局','喫茶みどり','駅前食堂','八百清','箱根文具','写真の森','パン工房'];
  function shopSigns(){
    const canvas=document.createElement('canvas');canvas.width=512;canvas.height=64*names.length;
    const ctx=canvas.getContext('2d');
    names.forEach((name,i)=>{
      ctx.fillStyle=['#465c66','#566343','#925b46','#505a68'][i%4];ctx.fillRect(0,64*i,512,64);
      ctx.fillStyle='#fff2d0';ctx.font='bold 47px sans-serif';ctx.textAlign='center';ctx.fillText(name,256,64*i+50);
    });
    const vertices=[],uv=[];
    for(const {p,d,w,D,G,s,j,dy=3.35,depthOffset=.72,scale=1} of signs){
      const normal=new V(-s*d.z,0,s*d.x),right=new V(normal.z,0,-normal.x);
      const center=p.clone().addScaledVector(normal,D/2+depthOffset);center.y=G+dy;
      for(const [x,y] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
        const pos=center.clone().addScaledVector(right,(x-.5)*w*.86);vertices.push(pos.x,pos.y+(y-.5)*1.05*scale,pos.z);
        uv.push(x,1-(j%names.length+1-y)/names.length);
      }
    }
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.computeVertexNormals();
    const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;
    scene.add(new T.Mesh(geo,new T.MeshStandardMaterial({map:texture,roughness:.9})));
  }
  function street(c,width,school,neighborhood=false){
    const N=Math.ceil(c.getLength()/2.5);
    const deck=t=>Math.max(...[-width-2,0,width+2].map(s=>{
      const [p]=section(c,t,s);return ground(p.x,p.z);
    }));
    const levels=Array.from({length:N+1},(_,i)=>deck(i/N));
    const grade=t=>levels[Math.round(t*N)];
    for(const side of [-1,1]){
      for(let i=0;i<N;i++){
        const [a]=section(c,i/N,side*(width+2)),[z]=section(c,(i+1)/N,side*(width+2));
        if(!school && Math.abs((a.z+z.z)/2+511)<5.3)continue;
        const base=Math.min(ground(a.x,a.z),ground(z.x,z.z))-.45;
        const top=Math.max(levels[i],levels[i+1])+.76;
        a.y=z.y=(base+top)/2;beam(a,z,.35,top-base,concrete);
      }
    }
    // Joined strips follow the sampled surface on both sides of each bend.
    function strip(left,right,height,col){
      const v=[],ix=[];
      for(let j=0;j<=N;j++){
        for(const s of [left,right]){
          const [p]=section(c,j/N,s);v.push(p.x,levels[j]+height,p.z);
        }
        if(j){
          const n=j*2,midZ=(v[(n-2)*3+2]+v[n*3+2])/2;
          if(!school && left*right>0 && Math.abs(midZ+511)<5.3)continue;
          ix.push(n-2,n-1,n,n-1,n+1,n);
        }
      }
      const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(ix);g.computeVertexNormals();
      scene.add(new T.Mesh(g,new T.MeshStandardMaterial({color:col,roughness:1,side:T.DoubleSide})));
    }
    strip(-width,width,.65,asphalt);strip(width,width+2,.82,concrete);strip(-width-2,-width,.82,concrete);
    for(let i=0;i<N;i+=3){
      const [p,d]=section(c,i/N);
      b(p.x,levels[i]+.72,p.z,.16,.04,2.6,mark,0,Math.atan2(d.x,d.z));
    }
    const count=Math.floor(c.getLength()/(school?19:14));
    const paints=[0xb4a897,0x967d70,0xabaeaa,0x888e92,0xc3b6a2];
    for(let j=1;j<count;j++)for(const s of [-1,1]){
      if(school&&(j%5===0||j%7===1)||!school&&(j%11===0||j%13===0))continue;
      const t=j/count,w=(school?7:9)+(j*7+s+3)%5,D=school?7.8:9.2;
      const [p,d]=section(c,t,s*(width+2.8+D/2)),yaw=Math.atan2(d.x,d.z);
      if(!school && marketLot(p.x,p.z,5))continue;
      if(neighborhood && (j<2 || j>count-2))continue;
      if(neighborhood && (railNodes.some(v=>Math.hypot(v.x-p.x,v.z-p.z)<10.5) ||
         (p.x<1577 && p.z>-477 && p.z< -419) || (p.x>1572 && Math.abs(p.z+557)<11) ||
         Math.hypot(p.x-1540,p.z+608)<14 || (c===hillStreet && p.z< -700)))continue;
      const floors=school?1+(j+s+2)%3:3+(j*7+s+2)%5,H=3.1*floors;
      const G=Math.max(grade(t),ground(p.x,p.z)),tint=paints[(j*5+j+s+2)%5];
      function part(across,along,y,W,height,depth,col){b(p.x+d.z*across+d.x*along,y,p.z-d.x*across+d.z*along,W,height,depth,col,0,yaw);}
      const foundation=Math.max(1,G-ground(p.x,p.z)+2);
      part(0,0,G-foundation/2,D,foundation,w,0x908a78);
      part(0,0,G+H/2,D,H,w,tint);
      for(const end of [-1,1])for(let f=0;f<floors;f++){
        part(0,end*(w/2+.04),G+1.8+f*3.1,D*.56,1.22,.11,0x55666a);
      }
      part(0,0,G+H+.22,D+.45,.48,w+.45,school?0x566261:0x8b8981);
      if(school && j%3){
        for(const wing of [-1,1])b(p.x+d.z*wing*D*.24,G+H+.65,p.z-d.x*wing*D*.24,D*.55,.32,w+.55,0x5d6561,0,yaw,0);
      }else part(0,w*.23,G+H+.9,2.6,1.1,2.3,iron);
      for(let f=0;f<floors;f++)for(const q of [-1,0,1])part(-s*(D/2+.06),q*w*.28,G+1.85+f*3.1,.16,1.45,w*.20,0x4d6066);
      if(neighborhood){
        // Streets can be seen from both the train and the upper hillside.
        for(let f=0;f<floors;f++)for(const q of [-1,0,1]){
          part(s*(D/2+.06),q*w*.28,G+1.85+f*3.1,.16,1.38,w*.19,0x68797b);
        }
        if(!school){
          part(0,0,G+H+.47,D-.7,.19,w-.7,0x676665);
          for(const q of [-1,1])part(q*(D/2-.16),0,G+H+.57,.25,.65,w,0xa6a498);
          part(D*.24,-w*.24,G+H+.86,1.4,.75,1.5,0xa3a098);
          if(j%4===2){
            part(0,-w*.21,G+H+2.2,.27,3.3,w*.67,0x9b4d44);
            const board=p.clone().addScaledVector(d,-w*.21);
            for(const face of [-1,1])signs.push({p:board,d,w:w*.76,D:.27,G,s:face,j:j+1,dy:H+2.2,depthOffset:.02,scale:2.35});
          }
          for(const q of [-1,0,1])part(-s*(D/2+.15),q*w*.25,G+1.21,.16,2.15,w*.20,0x56696b);
        }
      }
      if(!school||j%4===0){
        signs.push({p,d,w,D,G,s,j:j+(s+1)*2});
        const col=[0x795149,0x58736c,0x7c704e,0x4e637e][j%4];
        part(-s*(D/2+.59),0,G+2.75,1.3,.43,w*.95,col);
        part(-s*(D/2+.2),w*.38,G+4.8,.43,2.8,.78,col);
      }
      if(j%3===0){
        const [q]=section(c,t,s*(width+1.15));q.y=grade(t)+.9;
        people.push(time=>[q.clone().addScaledVector(d,Math.sin(time*.25+j)*1.8),yaw,'Walk']);
      }
    }
    return grade;
  }
  const marketGrade=street(mainPath,7,false);
  street(stationStreet,5.4,false,true);street(shopBlock,4.4,false,true);street(hillStreet,4.5,true,true);
  for(const [c,t,width] of [[stationStreet,.27,5.4],[shopBlock,.08,4.4],[hillStreet,.04,4.5]]){
    for(let i=-3;i<=3;i++){
      const [p,d]=section(c,t,i*.99);p.y=Math.max(...[-width-2,0,width+2].map(s=>{const [q]=section(c,t,s);return ground(q.x,q.z);}))+.71;
      b(p.x,p.y,p.z,.54,.065,2.4,mark,0,Math.atan2(d.x,d.z));
    }
  }
  const crossing=shoppingCrossing(scene,k,ground,people,z=>{
    // Match the artery surface at the junction even where the natural hillside falls away.
    let lo=0,hi=.65;
    for(let i=0;i<14;i++){const m=(lo+hi)/2;if(mainPath.getPointAt(m).z>z)lo=m;else hi=m;}
    return marketGrade((lo+hi)/2)+.65;
  });
  shopSigns();k.mesh(scene);
  const actors=new T.Group();scene.add(actors);
  const walk=pedestrians(actors,kit,people),train=new T.Group();actors.add(train);
  actors.add(crossing.bus);
  const cars=[],inbound=[];
  for(let i=0;i<2;i++){
    const mesh=commuterCar(train,12.3,false,i===0);cars.push(mesh);
    inbound.push(commuterCar(train,12.3,true,i===0));
  }
  const initial=firstRail.getLength(),frontLength=initial+rail.getLength(),length=frontLength+returnRail.getLength();
  const pose=distance=>{
    const l=T.MathUtils.euclideanModulo(distance,length);
    if(l<initial)return [firstRail,l/initial];
    if(l<frontLength)return [rail,(l-initial)/(frontLength-initial)];
    return [returnRail,(l-frontLength)/(length-frontLength)];
  };
  function carPose(distance,direction){
    function bogie(offset){
      const [curve,t]=pose(distance+direction*offset);
      const [p]=section(curve,t,direction*trackOffset);
      return schoolVector(p);
    }
    const rear=bogie(-4.15),front=bogie(4.15);
    return [rear.clone().lerp(front,.5),front.sub(rear).normalize()];
  }
  const firstStop=initial*.42,secondStop=initial+rail.getLength()*stationT;
  const cruise=10,wait=5;
  const tripA=(secondStop-firstStop)/cruise,tripB=(length-secondStop+firstStop)/cruise;
  // A short acceleration/deceleration ramp leaves most of each leg at cruise.
  function travel(t,duration){
    const ramp=Math.min(2.5,duration/3);
    if(t<ramp)return t*t/(2*ramp*(duration-ramp));
    if(t>duration-ramp)return 1-(duration-t)**2/(2*ramp*(duration-ramp));
    return (t-ramp/2)/(duration-ramp);
  }
  let time=0;
  if(options.has('line'))Object.assign(shots.residential,{p:[1675,1030,-134],t:[1350,732,-365],mm:28});
  shots.morningCrossing={...crossing.shot};shots.shopWalk=crossing.streetView;
  if(options.has('shops'))Object.assign(shots.residential,crossing.shot);
  if(options.has('campus'))Object.assign(shots.school,{p:[1510,1160,-735],t:[1190,825,-1100],mm:31});
  shots.stationSwitch={p:at(17.5,-23,3.25).toArray(),t:at(15.2,-5,.78).toArray()};
  shots.stationTrains={p:at(10.7,-22,3.3).toArray(),t:at(7.5,-4,2.15).toArray()};
  Object.assign(shots.depotCourt,{p:at(32,-38,-.6).toArray(),t:at(13,-13,-5.15).toArray(),mm:34});
  Object.assign(shots.misatoDepot,{p:at(25,-33,6.3).toArray(),t:at(11,2,2.85).toArray(),mm:41});
  if(options.has('rear')||options.has('sweep')){
    const pos=at(62,-57,19),target=at(2,1,1);
    Object.assign(shots.misato,{p:pos.toArray(),t:target.toArray(),mm:34,
      tiers:{p:at(76,-6,21).toArray(),t:at(13,17,11).toArray(),mm:32},
      trainClose:{p:at(15,-31,5.4).toArray(),t:at(7,-4,1.8).toArray(),mm:90}});
  }
  return (dt,progress,camera)=>{
    actors.visible=progress<.068;if(!actors.visible)return;
    time+=dt;walk(time,dt,camera);
    function moveConsist(consist,clock,direction){
    let phase=clock%(tripA+tripB+2*wait),along=firstStop;
    if(phase>wait){
      phase-=wait;
      along=phase<tripA?T.MathUtils.lerp(firstStop,secondStop,travel(phase,tripA)):secondStop;
      if(phase>tripA+wait)along=T.MathUtils.lerp(secondStop,length+firstStop,travel(phase-tripA-wait,tripB));
    }
    if(direction<0)along=firstStop+secondStop-along;
    consist.forEach((car,i)=>{const [p,d]=carPose(along-direction*i*12.9,direction);car.position.copy(p);car.rotation.set(-Math.asin(d.y),Math.atan2(d.x,d.z),0,'YXZ');});
    }
    moveConsist(cars,time,1);moveConsist(inbound,time+2,-1);
  };
}
