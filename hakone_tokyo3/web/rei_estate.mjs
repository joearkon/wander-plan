import * as T from 'three';
import {kit} from './city_life.mjs?v=043';
import {groundAt} from './lift.mjs?v=041';
import {homeLight} from './home_lights.mjs?v=027';
import {reiRenewalSite} from './rei_renewal.mjs';

// Housing batches share a retaining mesh with the school beyond the estate.
function clearEstateRows(city){
  city.updateMatrixWorld(true);
  const p=new T.Vector3();
  city.traverse(o=>{
    if(!o.isMesh)return;
    const homes=/^SM_(Housing_|Study_(East_Hillside_Residential|District_Retaining_Plinths))/.test(o.name);
    const oldLanes=/^SM_(Estate_(Walks|Rails)|OSM_Hakone_Roads|Context_Centerlines|Road_Markings|Street_Sidewalks)/.test(o.name);
    if(!homes&&!oldLanes)return;
    const geo=o.geometry,attr=geo.attributes.position,index=geo.index,count=index?.count??attr.count;
    const keep=[];
    for(let i=0;i<count;i+=3){
      const a=index?index.getX(i):i;
      p.fromBufferAttribute(attr,a).applyMatrix4(o.matrixWorld);
      // The housing extent includes entrance steps, gallery rails and rooftop tanks.
      if(homes&&p.x>1230&&p.x<1543&&p.z< -390&&p.z> -612)continue;
      if(oldLanes&&p.x>1236&&p.x<1537&&p.z< -397&&p.z> -609)continue;
      keep.push(a,index?index.getX(i+1):i+1,index?index.getX(i+2):i+2);
    }
    if(keep.length!==count){const trimmed=geo.clone();trimmed.setIndex(keep);o.geometry=trimmed;}
  });
}

function roomsAtlas(){
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=256;
  const c=canvas.getContext('2d');
  for(let i=0;i<32;i++){
    const x=(i%8)*64,y=Math.floor(i/8)*64,lit=i<20;
    const gradient=c.createLinearGradient(x,y,x+64,y+60);
    gradient.addColorStop(0,lit?'#907b53':'#495354');
    gradient.addColorStop(.65,lit?['#e8c66d','#eac479','#edce88','#d8b975'][i%4]:'#718083');
    gradient.addColorStop(1,lit?'#b39d63':'#424b4c');
    c.fillStyle=gradient;c.fillRect(x,y,64,64);
    c.fillStyle=lit?'#a39470':'#626b68';c.fillRect(x+4,y+3,5+i%12,53);
    c.fillStyle=lit?'#bda77d':'#545a56';c.fillRect(x+50-i%9,y+2,10+i%9,55);
    if(i===17){
      // A single occupied room in the miniature close-up: blanket, pillow, standing figure.
      c.fillStyle='#806c47';c.fillRect(x+24,y+44,26,6);
      c.fillStyle='#ede4ba';c.fillRect(x+26,y+40,23,5);c.fillStyle='#f7efd6';c.fillRect(x+43,y+38,7,3);
      c.fillStyle='#665e4d';c.fillRect(x+22,y+26,3,16);c.fillRect(x+23,y+23,3,4);
    }else if(i%4===0){c.fillStyle=lit?'#776f54':'#3c4747';c.fillRect(x+25,y+44,16,5);c.fillRect(x+27,y+49,2,6);}
    c.fillStyle='#595b54';c.fillRect(x+31,y,1.7,62);c.fillRect(x,y+60,64,4);
  }
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;return map;
}

export function rebuildReiEstate(city,scene,dem,shots,options,meta){
  clearEstateRows(city);
  const plain=kit(),glass=[],uv=[],ids=[],weights=[];
  const ground=(x,z)=>groundAt(dem,x,z);
  // Center, long-axis angle, bay count, stories. Front slab faces the elevated curve.
  const rows=[
    [1510,-456,.37,12,12],[1478,-477,.35,13,12],
    [1452,-507,.32,12,13],[1437,-544,.31,11,12],
    [1402,-453,.34,12,11],[1387,-493,.34,13,12],[1370,-534,.34,12,12],
    [1326,-453,.34,12,10],[1311,-493,.34,13,11],[1294,-534,.34,12,11],
    [1274,-452,.34,10,10]
  ];
  const hero={};
  const alleys=[
    [[1381,-402],[1379,-420],[1364,-453],[1350,-493],[1332,-534],[1322,-555],[1322,-603]],
    [[1431,-402],[1431,-426],[1441,-451],[1429,-493],[1405,-534],[1392,-559],[1392,-603]],
  ];
  function walk(a,b,width){
    const dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);
    const pieces=Math.ceil(length/2.1),yaw=Math.atan2(dx,dz);
    for(let i=0;i<pieces;i++){
      const t=(i+.5)/pieces,x=a[0]+t*dx,z=a[1]+t*dz;
      const stepX=dx/(2*pieces),stepZ=dz/(2*pieces);
      const dy=ground(x+stepX,z+stepZ)-ground(x-stepX,z-stepZ);
      plain.box(x,ground(x,z)+.12,z,width,.28,Math.hypot(length/pieces,dy)+.03,0x928f83,-Math.atan2(dy,length/pieces),yaw);
    }
  }
  function alleyX(line,z){
    const j=line.findIndex(p=>p[1]<=z);
    if(j<1)return line[j<0?line.length-1:0][0];
    const [x0,z0]=line[j-1],[x1,z1]=line[j];
    return x0+(x1-x0)*(z-z0)/(z1-z0);
  }
  for(const line of alleys)for(let i=1;i<line.length;i++)walk(line[i-1],line[i],2.7);
  walk([1322,-563],[1392,-563],2.3);
  for(const [row,params] of rows.entries()){
    const [x,z,yaw,bays,stories]=params,c=Math.cos(yaw),s=Math.sin(yaw);
    const bay=3.55,H=3.02,depth=13.2,w=bay*bays;
    const pos=(u,v)=>[x+c*u+s*v,z-s*u+c*v];
    const grade=(u,v)=>ground(...pos(u,v));
    const lane=row===10?1244:row===0?1540:alleys.map(line=>alleyX(line,z)).sort((a,b)=>Math.abs(a-x)-Math.abs(b-x))[0];
    const entry=pos(Math.sign(lane-x)*w/2,depth/2+2);
    const near=alleys.find(line=>Math.abs(alleyX(line,z)-lane)<.01);
    walk(entry,[near?alleyX(near,entry[1]):lane,entry[1]],1.75);
    const base=Math.max(...[-1,1].flatMap(a=>[-1,1].map(b=>grade(a*w/2,b*depth/2))))+.35;
    const eave=stories*H;
    function box(u,v,y,W,D,height,col){const [X,Z]=pos(u,v);plain.box(X,base+y,Z,W,height,D,col,0,yaw);}
    const concrete=[0xaea89a,0xb4b0a4,0xa6a59d,0xb2aca1][row%4],shadow=0x575856;
    const retaining=base-Math.min(...[-1,1].flatMap(a=>[-1,1].map(b=>grade(a*(w/2+1),b*(depth/2+1)))))+1;
    box(0,0,-retaining/2,w+1.6,depth+1.5,retaining,0x918d80);
    for(const side of [-1,1]){
      const v=side*(depth/2+3.7);
      for(let n=0;n<bays;n++){
        const u=(n-(bays-1)/2)*bay;
        box(u,v,grade(u,v)-base+.2,bay+.02,3.8,.48,0x92918a);
      }
      box(-w*.28,side*(depth/2+2),2.7,4.6,2,.28,0x969387);
    }
    box(0,0,eave/2,w,depth,eave,concrete);
    box(0,0,eave+.15,w+.8,depth+2.7,.55,0xb7b2a4);
    box(0,0,eave+.49,w-.5,depth-.7,.13,0x85847c);
    box(-w*.31,-2,eave+1.45,7,4.3,2.5,concrete);
    box(w*.24,0,eave+1.17,5.6,3.4,1.7,0xaaa797);
    for(let k=0;k<stories;k++){
      const y=k*H;
      for(const side of [-1,1]){
        const front=side*(depth/2+.67),rail=side*(depth/2+1.37);
        box(0,front,y+.1,w+.65,1.55,.22,concrete);
        box(0,rail,y+1.11,w+.2,.07,.075,shadow);
        box(0,rail,y+.36,w+.2,.08,.11,shadow);
        for(let j=0;j<bays;j++){
          const u=(j-(bays-1)/2)*bay;
          box(u-bay*.5,front,y+1.51,.21,1.43,2.88,concrete);
          if(side<0&&j%3===0)box(u+.83,side*(depth/2+.23),y+.46,.59,.42,.69,0x999588);
          for(let n=0;n<4;n+=row<4?1:2)box(u+(n-1.5)*.76,rail,y+.71,.045,.048,.78,shadow);
          const id=(k*71+j*37+row*13+(side+1)*7)%32;
          const lit=Math.abs(Math.sin((k+1)*19.37+j*68.41+row*123.3)*22443)%1*100;
          const sprite=row===0&&side===1&&k===6&&j===6?17:row===0&&side===1&&lit<84?id%20:row>0&&lit<34?id%20:20+id%12;
          const face=side*(depth/2+.025);
          // One pair of recessed glazed doors per bay. All apartments share a single draw.
          const origin=glass.length/3;
          for(const [du,dy,U,V] of [[-1.49,.22,0,0],[1.49,.22,1,0],[1.49,2.72,1,1],[-1.49,2.72,0,1]]){
            const [X,Z]=pos(u+du,face);glass.push(X,base+y+dy,Z);
            uv.push((sprite%8+.012+U*.976)/8,(3-Math.floor(sprite/8)+.012+V*.976)/4);weights.push(sprite<20?1:0);
          }
          ids.push(origin,origin+1,origin+2,origin,origin+2,origin+3);
        }
      }
      for(const end of [-1,1])for(const v of [-3,2.9]){
        box(end*(w/2+.03),v,y+1.66,.12,2.05,1.32,0x647071);
      }
    }
    if(row===5){
      const u=-w/2+bay*.55,v=depth/2+.18,y=3*H;
      box(u,v,y+1.28,1.23,.19,2.48,0x5e615b);
      box(u+.41,v+.13,y+1.13,.09,.08,.15,0xa9a69c);
      const [X,Z]=pos(u,v+.109);
      meta.door=[X,base+y+1.91,Z,yaw];
    }
    if(!row){
      const [X,Z]=pos(1.7,depth/2+24);
      const [A,B]=pos(1.7,depth/2);
      hero.p=[X,base+6*H+3.2,Z];hero.t=[A,base+6*H+1.5,B];
    }
  }
  reiRenewalSite(city,scene,dem);
  // Street-end buildings sit below the entrance court and the elevated bend.
  for(let i=0;i<6;i++){
    const X=1488+i*8.25,Z=-393+(i%2)*.6,Y=ground(X,Z),H=4.1+(i%3)*1.25;
    const width=7+i%2,depth=6.8;
    plain.box(X,Y+H/2-.45,Z,width,H+.9,depth,[0xaaa997,0x93877a,0xaeab9d][i%3]);
    plain.box(X,Y+H+.16,Z,width+.35,.38,depth+.45,0x71726e);
    plain.box(X,Y+1.55,Z+depth/2+.06,width*.7,2.35,.12,0x545955);
    plain.box(X,Y+2.9,Z+depth/2+.64,width*.88,.25,1.29,[0x8d554e,0x697979,0x7e725b][i%3]);
    for(const side of [-1,1]){
      plain.box(X+side*width*.25,Y+H-.88,Z+depth/2+.03,2,.95,.1,0x6c7675);
      plain.box(X+side*width*.24,Y+1.5,Z+depth/2+.15,.13,2.2,.12,0x9d9a8b);
    }
    plain.box(X+width*.33,Y+H-1.1,Z+depth/2+.36,.62,1.7,.55,0xb29f7a);
    plain.box(X,Y+.12,Z+4.5,width+.3,.36,2,0xa7a596);
  }
  const built=plain.mesh(scene);built.name='Area06_gallery_rows_and_renewal';
  built.material.roughness=.91;
  built.material.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 estatePoint;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n estatePoint=position;');
    shader.fragmentShader='varying vec3 estatePoint;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      float u=estatePoint.x*.63+estatePoint.z*.47;
      float drip=pow(max(0.,sin(u*3.4+.28*sin(estatePoint.y*.12+u))),9.);
      float dust=sin(u*.73+cos(estatePoint.y*.23))*.035;
      diffuseColor.rgb*=.96+dust-.13*drip/(1.+fwidth(u)*4.);`);
  };
  const g=new T.BufferGeometry();g.setIndex(ids);g.setAttribute('position',new T.Float32BufferAttribute(glass,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('roomLamp',new T.Float32BufferAttribute(weights,1));g.computeVertexNormals();
  const mat=new T.MeshStandardMaterial({map:roomsAtlas(),side:T.DoubleSide,roughness:.52,metalness:.03});
  mat.onBeforeCompile=shader=>{
    shader.uniforms.reiNight=homeLight;
    shader.vertexShader='attribute float roomLamp; varying float litRoom;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n litRoom=roomLamp;');
    shader.fragmentShader='uniform float reiNight;varying float litRoom;\n'+shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
      if(litRoom>.5){
        vec2 offUV=vec2(vMapUv.x,.125+mod(vMapUv.y,.25)-.125);
        diffuseColor.rgb=mix(texture2D(map,offUV).rgb,diffuseColor.rgb,clamp(reiNight,0.,1.));
      }`).replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance+=diffuseColor.rgb*litRoom*(reiNight*1.4);');
  };
  const windows=new T.Mesh(g,mat);windows.name='Area06_occupied_rooms';scene.add(windows);
  const [frontX,frontZ]=rows[0];
  const estateView={p:[frontX-38,786,frontZ+105],t:[frontX+6,773,frontZ-17],mm:37};
  if(options.has('estatePlan'))Object.assign(shots.residential,{p:[1570,1085,-269],t:[1390,753,-497],mm:36});
  else if(!(options.has('line')||options.has('shops'))){
    Object.assign(shots.residential,options.has('window')?{...hero,mm:50}:estateView);
  }
  return {estateView,windowView:hero};
}
