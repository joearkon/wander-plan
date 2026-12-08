import * as T from 'three';
import {kit} from './city_life.mjs?v=043';
import {mountWoodland} from './woodland_forms.mjs';
import {parkRailExhibit} from './park_rail_exhibit.mjs';

export function parkApproach(scene,points,ground,cutShoulder){
 const group=new T.Group();group.name='04 · Park hillside approach';scene.add(group);
 const k=kit(),vertices=[],colors=[];
 function triangle(a,b,c,tint){
  if((b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2])<0)[b,c]=[c,b];
  vertices.push(...a,...b,...c);
  const color=new T.Color(tint);
  for(let i=0;i<3;i++)colors.push(color.r,color.g,color.b);
 }
 function quad(a,b,c,d,tint){triangle(a,b,c,tint);triangle(a,c,d,tint);}
 function roadside(i,side,offset){
  const p=points[i],dir=points[i+1].clone().sub(points[i-1]);dir.y=0;dir.normalize();
  return [p.x+dir.z*side*offset,p.z-dir.x*side*offset,Math.atan2(dir.x,dir.z)];
 }
 // Build the road shoulders down to the hillside, leaving the tunnel portals clear.
 const covered=[[217,245],[300,321],[696,728],[765,785],[1072,1094]];
 for(const side of [-1,1]){
  let previous;
  for(let i=150;i<=1428;i++){
   if(covered.some(([a,b])=>i>=a-1&&i<=b+1)){previous=null;continue;}
   const p=points[i],row=[];
   for(const d of (cutShoulder(i)?[4.72,5.1,5.7,6.4]:[4.72,6.4,13,20])){
    const [x,z]=roadside(i,side,d),natural=ground(x,z);
    const top=p.y-.14,weight=cutShoulder(i)?T.MathUtils.smoothstep(d,4.72,6.4):T.MathUtils.smoothstep(d,6.4,20);
    row.push([x,T.MathUtils.lerp(top,natural-.4,weight),z]);
   }
   if(previous)for(let j=0;j<3;j++)
    quad(previous[j],row[j],row[j+1],previous[j+1],j===0?0x8c8770:j===1?0x776f53:0x5a6548);
   previous=row;
  }
 }
 // A low street follows the outside of the first wooded bend.
 for(let i=152;i<210;i+=3){
  const [x,z,yaw]=roadside(i,1,13),y=points[i].y-.35;
  const width=6.2+i%3,depth=6+i%4,h=4.6+i%4;
  const base=Math.min(y-2,ground(x,z)-2);
  k.box(x,(base+y)/2,z,width+.5,y-base,depth+.5,0x716e61,0,yaw);
  k.box(x,y+h/2,z,width,h,depth,[0xd0c4a6,0xb1b5ad,0xb09c87][Math.floor(i/3)%3],0,yaw);
  for(const side of [-1,1]){
   const offset=side*width*.25;
   k.box(x+Math.cos(yaw)*offset,y+h+.45,z-Math.sin(yaw)*offset,width*.57,.33,depth+.7,
    [0x565e65,0x635a52,0x895f51][Math.floor(i/3)%3],0,yaw);
  }
  const dx=-Math.cos(yaw)*(width/2+.06),dz=Math.sin(yaw)*(width/2+.06);
  for(const t of [-1.6,1.6])k.box(x+dx+Math.sin(yaw)*t,y+h*.55,z+dz+Math.cos(yaw)*t,.16,1.6,1.85,0x405355,0,yaw);
 }
 // A wooded spur screens the arrival court on the last traverse.
 const X=2241,Z=407,rx=48,rz=15;
 function crest(x,z){
  const r=Math.hypot((x-X)/rx,(z-Z)/rz);
  return ground(x,z)-.45+Math.max(0,1-r*r)*(25+2*Math.sin(x*.16));
 }
 const rows=[];
 for(let j=0;j<=9;j++){
  const row=[];
  for(let i=0;i<48;i++){
   const a=2*Math.PI*i/48,r=j/9,x=X+rx*r*Math.cos(a),z=Z+rz*r*Math.sin(a);
   row.push([x,crest(x,z),z]);
  }
  if(j)for(let i=0;i<48;i++){
   const n=(i+1)%48;
   if(j===1)triangle(rows[0][0],row[i],row[n],0x586142);
   else quad(rows[j-1][i],row[i],row[n],rows[j-1][n],j<7?0x596244:0x776c53);
  }
  rows.push(row);
 }
 const x=2221,z=408,level=crest(x,z)+.25;
 const bins=new Map(),pose=new T.Object3D();
 let seed=4041;
 function random(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;}
 function plant(tx,y,tz,h){
  const species=random(),kind=species<.09?0:species<.81?1:2;
  pose.position.set(tx,y-.045*h,tz);pose.rotation.y=random()*Math.PI*2;
  const width=h*(.89+.27*random());pose.scale.set(width,h,width*(.85+.25*random()));pose.updateMatrix();
  const key=[Math.floor(tx/128),Math.floor(tz/128),kind].join(',');
  if(!bins.has(key))bins.set(key,{kind,park:true,poses:[]});
  bins.get(key).poses.push(pose.matrix.clone());
 }
 for(let i=0;i<155;i++){
  const a=i*2.39996,r=Math.sqrt((i+.5)/155)*.97;
  const tx=X+rx*r*Math.cos(a),tz=Z+rz*r*Math.sin(a);
  if(Math.abs(tx-x)<9&&Math.abs(tz-z)<12)continue;
  plant(tx,crest(tx,tz),tz,2.1+random()*3);
 }
 // Follow the existing road cuts, leaving the platform, street and sightline open.
 const roads=new Map(),cell=48;
 points.forEach((p,i)=>{
  if(i%2)return;
  const key=Math.floor(p.x/cell)+','+Math.floor(p.z/cell);
  if(!roads.has(key))roads.set(key,[]);
  roads.get(key).push([p,i]);
 });
 function roadMargin(x,z){
  let gap=Infinity;
  for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++){
   const key=(Math.floor(x/cell)+dx)+','+(Math.floor(z/cell)+dz);
   for(const [p,i] of roads.get(key)??[]){
    const setback=i>=150&&i<=210?30:covered.some(([a,b])=>i>=a&&i<=b)?29:12;
    gap=Math.min(gap,Math.hypot(x-p.x,z-p.z)-setback);
   }
  }
  return gap;
 }
 for(let u=1760;u<2740;u+=6.4)for(let v=-250;v<960;v+=6.4){
  const tx=u+(random()-.5)*6.3,tz=v+(random()-.5)*6.3;
  const radius=Math.hypot(tx-2250,(tz-350)*.78);
  const patch=Math.sin(tx/47+tz/65)+.74*Math.cos(tz/39-tx/60)+.44*Math.sin(tx/22-tz/33);
  if(radius>453+patch*17||radius<75||tx>2085&&tx<2325&&tz>283&&tz<430)continue;
  if(patch<-.98||random()>(.9+.13*patch)*T.MathUtils.smoothstep(479-radius,0,51))continue;
  const gap=roadMargin(tx,tz);
  if(gap<2)continue;
  const y=ground(tx,tz),slope=Math.hypot(ground(tx+2,tz)-ground(tx-2,tz),ground(tx,tz+2)-ground(tx,tz-2))/4;
  if(!Number.isFinite(y)||slope>1.12)continue;
  // Keep scale trees short along the road cuts and the edges of meadow patches.
  const height=(6.4+1.4*patch+4.6*random())*(1-.45*T.MathUtils.smoothstep(slope,.65,1.12));
  plant(tx,y,tz,Math.min(height,4+gap*1.05));
 }
 mountWoodland(group,bins);
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
 geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));geometry.computeVertexNormals();
 const terrain=scene.getObjectByName('StaticBatch_M_Chalk_Terrain')?.material;
 const slopes=new T.Mesh(geometry,terrain??new T.MeshStandardMaterial({vertexColors:true,roughness:1}));slopes.userData.plantSoil=true;group.add(slopes);
 // Set the display into the spur, with its downhill face carried by a ribbed wall.
 const foot=Math.min(level-3,ground(x,z)-2);
 k.box(x,(level+foot)/2,z,11,level-foot,13,0x898a7b);
 k.box(x,level+.22,z,11.8,.44,13.8,0xaba99a);
 for(let i=-5;i<=5;i+=2)k.box(x+i,(level+foot)/2,z+6.55,.24,level-foot,.28,0xb3aea0);
 for(let y=level-1;y>foot;y-=2)k.box(x,y,z+6.56,11,.2,.29,0xa4a194);
 parkRailExhibit(group,x,level+.45,z);
 k.mesh(group);
 return mountainRoadLights(group,points,covered);
}

function mountainRoadLights(group,points,tunnels){
 const fixtures=kit(),heads=kit(),vertices=[],uv=[],indices=[],positions=[];
 const distance=[0];
 for(let i=1;i<points.length;i++)distance.push(distance[i-1]+points[i].distanceTo(points[i-1]));
 function across(i,d){
  const p=points[i],a=points[Math.max(0,i-1)],b=points[Math.min(i+1,points.length-1)];
  const yaw=Math.atan2(b.x-a.x,b.z-a.z);
  return [p.x+d*Math.cos(yaw),p.z-d*Math.sin(yaw),yaw];
 }
 let next=8;
 for(let i=2;i<points.length-2;i++){
  if(distance[i]<next)continue;
  const tunnel=tunnels.some(([a,b])=>i>=a&&i<=b);
  const [x,z,yaw]=across(i,4.58),y=points[i].y;
  const head=tunnel?0:2.9,[hx,hz]=across(i,head),height=tunnel?6.64:5.8;
  if(!tunnel){
   fixtures.box(x,y+.47,z,.42,.94,.42,0x88857d,0,yaw);
   fixtures.box(x,y+3.12,z,.16,5.48,.16,0x535e62,0,yaw);
   fixtures.box((x+hx)/2,y+5.98,(z+hz)/2,1.85,.14,.15,0x687275,0,yaw);
  }
  fixtures.box(hx,y+height+.15,hz,.63,.23,1.02,0x464d51,0,yaw);
  heads.box(hx,y+height,hz,.55,.10,.91,0xffdfac,0,yaw);
  positions.push(hx,y+height-.06,hz);
  // Lay the wash along the road ribbon so it follows the grade and hairpins.
  const start=vertices.length/3;
  for(let j=-3;j<=3;j++){
   const k=Math.max(0,Math.min(points.length-1,i+j));
   for(const side of [-4.46,4.46]){
    const [px,pz]=across(k,side);
    vertices.push(px,points[k].y+.051,pz);uv.push(side<0?0:1,(j+3)/6);
   }
   if(j>-3){const n=start+(j+3)*2;indices.push(n-2,n,n-1,n-1,n,n+1);}
  }
  const bend=points[i].clone().sub(points[i-2]).normalize().dot(points[i+2].clone().sub(points[i]).normalize());
  next=distance[i]+(tunnel?20:T.MathUtils.lerp(22,36,T.MathUtils.smoothstep(bend,.96,1)));
 }
 fixtures.mesh(group);
 const lamps=heads.mesh(group,0,true);
 const canvas=document.createElement('canvas');canvas.width=canvas.height=64;
 const brush=canvas.getContext('2d'),fade=brush.createRadialGradient(32,32,0,32,32,32);
 fade.addColorStop(0,'rgba(255,222,168,1)');fade.addColorStop(.52,'rgba(255,209,149,.48)');fade.addColorStop(1,'rgba(255,209,149,0)');
 brush.fillStyle=fade;brush.fillRect(0,0,64,64);
 const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indices);
 const wash=new T.Mesh(g,new T.MeshBasicMaterial({map:texture,side:T.DoubleSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
 const dots=new T.BufferGeometry();dots.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 const glints=new T.Points(dots,new T.PointsMaterial({map:texture,size:3.2,sizeAttenuation:false,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
 group.add(wash,glints);
 return level=>{
  lamps.material.color.setScalar(.30+1.65*level);
  wash.visible=glints.visible=level>.01;
  wash.material.opacity=.49*level;glints.material.opacity=.95*level;
 };
}
