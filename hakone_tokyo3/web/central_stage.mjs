import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {dustMap} from './armor_dust.mjs?v=launch1';
import {powerTether} from './power_tether.mjs';
import {unit01} from './unit01.mjs?v=actor-shadow1';

// The central elevator follows its independent EVA timeline, including reverse seeks.
const smooth=T.MathUtils.smoothstep;
export function stagePose(p){
 return [smooth(p,.05,.17),smooth(p,.19,.30),smooth(p,.32,.46),smooth(p,.47,.64),smooth(p,.64,.735)];
}
function batch(parent){
 const group=new T.Group(),parts=[];parent.add(group);
 function add(g,c){
  const color=new T.Color(c),n=g.attributes.position.count,a=new Float32Array(n*3);
  for(let i=0;i<n;i++)color.toArray(a,i*3);
  g.deleteAttribute('uv');g.setAttribute('color',new T.BufferAttribute(a,3));parts.push(g);
 }
 function box(x,y,z,w,h,d,c,tilt=0){
  add(new T.BoxGeometry(w,h,d).toNonIndexed().rotateZ(tilt).translate(x,y,z),c);
 }
 // Tapered octagonal sections for the stylized figure and stepped fairings.
 function form(c,...rings){
  const pts=[],faces=[],outline=[[-.65,1],[.65,1],[1,.57],[1,-.57],[.65,-1],[-.65,-1],[-1,-.57],[-1,.57]];
  for(const [x,y,z,w,d] of rings)for(const [u,v] of outline)pts.push(x+u*w,y,z+v*d);
  for(let i=8;i<pts.length/3;i++){
   const j=i%8===7?i-7:i+1;faces.push(i-8,j-8,j,i-8,j,i);
  }
  const n=pts.length/3-8;
  for(let i=1;i<7;i++)faces.push(0,i+1,i,n,n+i,n+i+1);
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setIndex(faces);
  const flat=g.toNonIndexed();flat.computeVertexNormals();add(flat,c);
 }
 function finish(){
  const g=mergeGeometries(parts);parts.forEach(p=>p.dispose());
  group.add(new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.66,side:T.DoubleSide})));
  return group;
 }
 return {box,form,finish};
}
const dark=0x263242,steel=0x566577,white=0xd2d1c4,gold=0xf5ae37;
// The lower armour leaf sweeps down to -5.15. Both rail stages must park below it.
const guideParkTop=-7,guideFoot=-180,sleeveStroke=64-guideParkTop;
export function figure(parent,unit=1){
 if(unit===1)return unit01(parent);
 const k=batch(parent),f=k.form,b=k.box,P=unit===0?0xc67e26:unit===2?0xc13432:0x6841aa,L=unit===0?0xe6a650:unit===2?0xf16a45:0x9371ce,N=0x242235,G=unit===2?0xefdfbd:0x93ea40;
 f(N,[0,26,0,4,2.5],[0,34,0,3,2],[0,41,0,6.2,3.5],[0,44,0,2.1,2]);
 for(let i=0;i<4;i++)f(i%2?P:L,[0,28+i*2,0,3.4,2.5],[0,29.8+i*2,0,3.9,2.9]);
 f(P,[0,36,0,4,2.7],[0,40,0,6.9,4],[0,43,0,5.3,2.9]);
 f(N,[0,44,1,1.5,2],[0,47,1,2.45,2.5],[0,49,0,2.2,2]);
 f(P,[0,46.8,1,2.5,2.8],[0,49,0,2.7,3],[0,50,0,1.5,2]);
 if(unit===0){
  f(0xdfd7b8,[0,46.6,2.7,.9,.4],[0,48.2,2.9,1.9,.65],[0,49.1,2.4,1.5,.5]);
  f(0xa1372e,[0,47.5,3.5,.45,.22],[0,48.2,3.55,.65,.24]);
 }
 if(unit===1)f(L,[0,48,3,.57,.81],[0,55,6,.07,.07]);
 f(white,[0,43.3,3,.31,.45],[0,45.4,3,1.25,.69]);
 for(const s of [-1,1]){
  const limb=(c,...rs)=>f(c,...rs.map(([x,...r])=>[s*x,...r]));
  limb(P,[5,0,1.5,2.2,4.2],[5,2,1,2,3.8],[5,4,0,1.45,1.65]);
  limb(P,[5,3,0,1.5,1.65],[4.7,11,-.5,2,2.56],[4,16,1,1.52,1.75]);
  limb(N,[4,14,1,1.55,2],[4,17,1,1.68,2]);
  limb(L,[4,15.6,1,1.74,1.94],[3,24,0,2.38,2.55],[2.7,28,0,2,2.18]);
  limb(P,[4,13,3,.44,.4],[4,17,3,1.35,.86],[4,18,3,.74,.45]);
  limb(G,[5,3,1.7,1.44,.31],[5,4,1.6,1.42,.31]);
  limb(N,[8.5,22,1,1.23,1.2],[9,32,0,1.55,1.5],[7,41,0,2,2]);
  limb(P,[8.5,25,1,1.36,1.32],[9,30,0,2.04,1.97],[9,32,0,1.5,1.5]);
  limb(L,[9,33,0,1.6,1.58],[7,41,0,2.28,2.38]);
  limb(G,[8,36,0,1.92,2.1],[7.6,38,0,2.18,2.35]);
  limb(P,[8,38,-1,1.7,2.7],[8.1,44,-1,1.45,3.25],[8.6,51,-2,.71,2.6]);
  limb(N,[8,42,2,1.14,.44],[8.6,51,.6,.68,.3]);
  b(s*8.48,49,1.34,1.38,.81,.38,G);
  b(s*3,40,3.77,5.6,1.65,.8,N,s*.32);
  b(s*3,39.5,4.21,5.3,.46,.16,G,s*.32);
  if(unit===2){
   limb(P,[1.3,47.8,2.5,.8,.6],[2.1,50,1.4,.63,.7],[2.6,51.5,.2,.12,.2]);
   for(const y of [46.55,47.48])b(s*1.16,y,3.65,1.18,.44,.45,0x92eec2,s*.20);
  }else b(s*1.13,46.53,3.51,1.13,.32,.31,0xffea74,s*.25);
  limb(G,[2,44,1,.35,.65],[2.5,47,1,.42,1.27]);
 }
 b(0,38.6,4.21,1.38,1.38,.57,0xc42b34,Math.PI/4);
 k.finish();
}
// Paint is split at the physical seam so it travels with each outer leaf.
function gatePaint(){
 const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=1024;
 const c=canvas.getContext('2d');
 c.fillStyle='#727f83';c.fillRect(0,0,1024,1024);
 for(let j=0;j<4;j++)for(let i=0;i<4;i++){
  c.strokeStyle='#606e72';c.strokeRect(256*i+1,256*j+1,254,254);
 }
 for(const x of [112,352,672,912]){c.fillStyle='#c3ced0';c.fillRect(x,82,4,855);}
 c.fillStyle='#85233a';c.beginPath();c.moveTo(462,330);
 c.bezierCurveTo(531,312,573,324,605,353);c.lineTo(599,329);c.lineTo(645,369);
 c.lineTo(653,354);c.quadraticCurveTo(714,383,785,467);c.lineTo(712,445);
 c.lineTo(721,466);c.lineTo(642,428);c.lineTo(649,446);
 c.quadraticCurveTo(548,410,507,354);c.closePath();c.fill();
 c.textAlign='center';c.fillStyle='#732334';c.font='bold 172px Georgia';c.fillText('NERV',512,518);
 c.fillStyle='#d0dada';c.font='bold 36px sans-serif';
 c.fillText('EVANGELION',512,660);c.fillText('ELEVATOR GATE AREA',512,704);
 c.font='bold 48px monospace';c.fillText('ROUTE 057',265,827);c.fillText('GATE E36',762,827);
 for(const x of [50,974]){
  c.fillStyle='#c7a14d';c.font='bold 48px sans-serif';
  Array.from('駐車禁止').forEach((letter,i)=>c.fillText(letter,x,290+i*106));
 }
 c.fillStyle='#555e5c';c.fillRect(489,0,46,1024);
 c.fillStyle='#d6a547';c.fillRect(486,0,3,1024);c.fillRect(535,0,3,1024);
 for(const y of [135,402,672,923]){
  c.fillStyle='#374145';c.fillRect(491,y,42,6);c.beginPath();c.arc(512,y-26,10,0,2*Math.PI);c.fill();
 }
 c.fillStyle='#222a2c';c.fillRect(274,939,476,62);c.fillStyle='#e36f59';c.font='bold 40px monospace';c.fillText('DANGER ELEVATOR',512,984);
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;
 return new T.MeshStandardMaterial({map:tex,roughness:.86});
}
export function centralStage(scene,site){
 const root=new T.Group();root.position.set(site.x,site.y,site.z);root.rotation.y=site.angle;scene.add(root);
 const fixed=batch(root),b=fixed.box,actions=[];
 const paint=gatePaint();
 const rim=document.createElement('canvas');rim.width=1080;rim.height=1200;
 const ctx=rim.getContext('2d');
 for(let i=0;i<4;i++){
  ctx.save();ctx.translate(540,600);ctx.rotate(i*Math.PI/2);
  const horizontal=i%2===0,half=horizontal?428:490,edge=horizontal?490:428;
  const bloom=ctx.createLinearGradient(0,edge-22,0,edge+32);
  bloom.addColorStop(0,'transparent');bloom.addColorStop(.41,'rgba(255,25,28,.78)');bloom.addColorStop(1,'transparent');
  ctx.fillStyle=bloom;ctx.fillRect(-half-12,edge-22,half*2+24,54);
  ctx.fillStyle='#4f1720';ctx.fillRect(-half,edge-8,half*2,16);
  for(let x=-half;x<half-12;x+=30){
   ctx.fillStyle='#ff3638';ctx.beginPath();ctx.moveTo(x,edge-8);ctx.lineTo(x+15,edge-8);
   ctx.lineTo(x+24,edge+8);ctx.lineTo(x+9,edge+8);ctx.fill();
  }
  ctx.fillStyle='#252c32';ctx.fillRect(-107,edge+10,214,horizontal?47:30);
  ctx.textAlign='center';
  ctx.fillStyle=horizontal?'#ff4948':'#efe8dc';ctx.font=horizontal?'bold 24px sans-serif':'bold 13px monospace';
  ctx.fillText(horizontal?'DANGER':'STAND CLEAR OF',0,edge+30);
  if(horizontal)ctx.fillText('ELEVATOR',0,edge+52);
  ctx.restore();
 }
 const rimMap=new T.CanvasTexture(rim);rimMap.colorSpace=T.SRGBColorSpace;
 const warning=new T.MeshBasicMaterial({map:rimMap,transparent:true,depthWrite:false,toneMapped:false});
 const stripes=new T.Mesh(new T.PlaneGeometry(54,60).rotateX(-Math.PI/2),warning);
 stripes.position.y=.29;
 const idleColor=new T.Color(0x55494a),lowColor=new T.Color(0xf4cece),highColor=new T.Color(0xffffff);
 let warningActive=false;
 stripes.onBeforeRender=()=>{
  if(warningActive)warning.color.copy(lowColor).lerp(highColor,.5-.5*Math.cos(performance.now()*.0035));
  else warning.color.copy(idleColor);
 };
 root.add(stripes);
 const tile=[0x777f80,0x808887,0x788283,0x838984];
 const railLight=new T.MeshBasicMaterial({color:0xd8fff2});
 const guideLightColor=railLight.color.clone();
 b(0,-181,0,44,1,50,dark);
 for(const s of [-1,1]){
  const strip=new T.Mesh(new T.BoxGeometry(.24,176,.48),railLight);
  strip.position.set(s*20.29,-90,-5);root.add(strip);
  b(21.4*s,.16,0,1.35,.12,49.5,0x481d24);b(0,.16,24.5*s,42,.12,1.35,0x481d24);
  for(let j=0;j<8;j++){
   const y=-7-j*10;
   for(const a of [-1,1]){
    b(a*9,y,s*23.55,14,9.45,.36,0x545f65);
    b(a*9,y+1.2,s*23.25,8,5.7,.48,0x475055);
    b(a*15.7,y,s*23.29,.48,9.4,.55,0xcde8cf);
    for(const dx of [-2,2])b(a*9+dx,y+1.6,s*22.95,.78,.82,.18,dark);
   }
  }
  b(21.4*s,-90,0,.8,180,48,dark);b(0,-90,24.4*s,44,180,.8,dark);
  // The lower transfer gate masks the car during its underground dwell.
  const transfer=batch(root);
  transfer.box(s*10.5,-105,0,21,.55,48,0x232e39);
  const lowerGate=transfer.finish();
  for(let j=0;j<12;j++)b(0,-6-j*7,s*23.84,41,.52,.42,steel);
  // Wrap the concealed hatch in the same paving as the surrounding plaza.
  b(s*26,-.45,0,10,1.22,66,tile[0]);b(0,-.45,s*28.5,42,1.22,9,tile[0]);
  for(const z of [-12,12]){
   b(s*23.5,.20,z,2.05,.08,5.3,dark);
   for(let j=-4;j<=4;j++)b(s*23.5,.26,z+j*.52,1.85,.08,.18,steel);
  }
  for(const x of [-14,14]){
   b(x,.19,s*27.8,4,.09,2.6,steel);
   b(x,.25,s*27.8,3.72,.05,2.34,0x818982);
   b(x,.3,s*28.2,.72,.07,.15,dark);
  }
  b(s*37,.08,10,12,.16,4,tile[0]);
  for(const z of [-19,0,19]){
   b(s*27,.58,z,3,.85,10,0xaaa999);b(s*27,1.29,z,2.7,.73,9.6,0x365741);
   b(s*24.9,.63,z,.95,.19,5.2,0x95684b);
   for(const d of [-2,2])b(s*24.9,.37,z+d,.62,.42,.2,dark);
  }
  for(let j=0;j<8;j++){
   b(s*20.82,-7-j*10,0,.35,9.3,14,steel);
   b(s*20.52,-7-j*10,-5,.19,8.55,.46,0xc3e2cd);
   b(s*20.49,-7-j*10,3.4,.24,4,3.2,dark);
  }
  const ground=batch(root),net=batch(root),armor=batch(root),rail=batch(root);
  ground.box(s*10.5,-.23,0,20.99,.68,47.99,steel);
  for(let i=0;i<7;i++)for(let j=0;j<16;j++)
   ground.box(s*(1.5+3*i),.135,j*3-22.5,3,.05,3,tile[(i*j+i+j*5)%4]);
  for(let j=0;j<=42;j+=2)net.box(j-21,-2,s*12,.28,.23,24,steel);
  for(let j=0;j<=24;j+=2)net.box(0,-2.12,s*j,42,.16,j%6?.24:.44,dark);
  armor.box(0,-4.4,s*12,42,1.5,24,steel);
  for(let j=0;j<6;j++){
   armor.box(j*7-17.5,-3.59,s*12,6.86,.16,23.8,white);
   armor.box(j*7-17.5,-3.46,s*.86,6.86,.12,1.55,dark);
   for(let i=0;i<4;i++)armor.box(j*7-20+i*1.65,-3.38,s*.86,.79,.08,1.5,gold);
  }
  const r=rail.box;
  // The lower rail reaches the pit floor. The broader upper sleeve slides
  // outside it and still overlaps the inner rail at full extension.
  const guideX=s*9;
  const guideMid=(guideFoot+guideParkTop)/2,guideLength=guideParkTop-guideFoot;
  b(guideX,guideMid,-19.6,2.32,guideLength,3.35,steel);
  b(guideX,guideMid,-17.83,2.18,guideLength,.16,white);
  b(guideX,guideMid,-17.70,.36,guideLength,.10,gold);
  for(let depth=-guideParkTop+1;depth<179;depth+=8){
   b(guideX,-depth,-17.62,2.27,.2,.08,dark);
  }
  // Rear guides extend above the horn; the deck has two matching guide slots.
  for(const side of [-1,1])r(guideX+side*1.43,24,-19.5,.28,80,4.45,steel);
  r(guideX,24,-21.62,2.62,80,.26,dark);
  r(guideX,24,-17.43,2.8,80,.28,dark);
  for(let j=0;j<10;j++){
   const mid=60-j*8;
   r(s*9,mid,-17.16,2.35,7.75,.18,white);
   r(s*9,mid,-17.02,.32,7.64,.12,0xb64029);
  }
  r(s*7.42,24,-19.5,.14,79,.62,gold);
  const g=ground.finish(),n=net.finish(),a=armor.finish(),h=rail.finish();
  const skin=new T.PlaneGeometry(21,48).rotateX(-Math.PI/2),uv=skin.attributes.uv;
  for(let i=0;i<uv.count;i++)uv.setX(i,uv.getX(i)*.5+(s>0?.5:0));
  const panel=new T.Mesh(skin,paint);panel.position.set(s*10.5,.185,0);g.add(panel);
  actions.push(([v,w,x,y],progress)=>{
   const lower=smooth(progress,.57,.63);
   lowerGate.position.x=s*21.6*lower;lowerGate.visible=lower<1;
   g.position.y=-.94*smooth(v,0,.18);g.position.x=s*21.2*smooth(v,.18,1);
   n.position.z=s*24.25*w;a.position.z=s*24.3*x;h.position.y=-sleeveStroke*(1-y);
   g.visible=v<1;n.visible=w<1;a.visible=x<1;
  });
 }
 fixed.finish();
 const base=batch(root),bodyZ=-11.7;
 // Fill the opening up to its running clearance. Only the two rear guide
 // channels interrupt the floor, so the occupied platform closes the shaft.
 function deckPlate(x,z,w,d){
  base.box(x,-1.67,z,w,3,d,dark);
  base.box(x,-.08,z,w,.18,d,steel);
 }
 deckPlate(0,3.45,41.1,40.1);
 for(const [x,w] of [[-15.65,9.8],[0,14.4],[15.65,9.8]])deckPlate(x,-20.05,w,6.9);
 for(const s of [-1,1]){
  base.box(s*19.7,.04,1,.22,.06,43,white);
  for(let j=0;j<7;j++)base.box(s*15,.05,-14+j*5.5,9,.08,.09,dark);
 }
 for(const s of [-1,1])base.box(s*10,.04,0,.51,.08,28,gold);
 for(const s of [-1,1]){
  for(let i=0;i<6;i++)base.box(s*10,.09,i*1.34+5,.51,.04,.6,dark);
  for(let i=0;i<5;i++)base.box(s*5.6,.06,8+i*.57,3.35,.12,.24,dark);
  base.box(s*5,.07,bodyZ+1.2,4.94,.14,9.8,dark);
  base.box(s*5,.19,bodyZ-3.44,4.91,.38,.54,gold);
 }
 for(const x of [-2,-.4,1.6])base.box(x,.065,13,.29,.13,2.78,white);
 for(const z of [11.76,14.24])base.box(-1.2,.065,z,1.4,.13,.29,white);
 const deck=base.finish();
 deck.children[0].receiveShadow=true;
 const body=new T.Group();body.position.z=bodyZ;deck.add(body);const actor=figure(body), tether=powerTether(root,actor);
 const eyeLevel={value:0};
 actor.traverse(part=>{
  if(!part.isMesh||!part.material.map)return;
  const source=part.material, mat=part.material=source.clone();
  mat.onBeforeCompile=shader=>{
   source.onBeforeCompile(shader);
   shader.uniforms.eyeLevel=eyeLevel;
   shader.vertexShader='varying vec3 actorLocal;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nactorLocal=position;');
   shader.fragmentShader='uniform float eyeLevel; varying vec3 actorLocal;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
    float eyeRegion=1.0-smoothstep(0.8,1.25,length((vec2(abs(actorLocal.z),actorLocal.y)-vec2(.015,.838))/vec2(.008,.010)));
    float amber=smoothstep(.03,.16,min(diffuseColor.r,diffuseColor.g)-diffuseColor.b);
    outgoingLight+=vec3(2.8,2.1,.60)*eyeRegion*amber*eyeLevel;
    #include <opaque_fragment>`);
  };
 });
 const dustMaterial=new T.SpriteMaterial({map:dustMap(),color:0xabb7ca,transparent:true,depthWrite:false});
 const mist=[-1,1].map(side=>{
  const sprite=new T.Sprite(dustMaterial);root.add(sprite);sprite.visible=false;return {sprite,side};
 });
 const clamps=[];
 for(const side of [-1,1]){
  const lock=batch(deck);
  for(const z of [-2.6,.2,3]){
   lock.box(0,.95,z,1.02,1.85,1.35,0x515a54);
   lock.box(-side*.38,1.65,z,.63,.5,1.19,0x9a8060);
  }
  const foot=lock.finish();foot.position.set(side*7.5,0,bodyZ+1.2);
  const bracket=batch(deck);
  const housing=batch(deck);
  for(const edge of [-1,1])housing.box(edge*.99,0,0,.3,3.1,1.3,steel);
  housing.box(0,1.48,0,2.28,.32,1.3,steel);
  for(const x of [-.48,.48])housing.box(x,1.48,.7,.33,.19,.12,0xffbc64);
  const mount=housing.finish();mount.position.set(side*8.6,45,-16.2);
  bracket.box(0,0,0,1.6,1.85,.94,0x843d37);
  const shoulder=bracket.finish();shoulder.position.set(side*8.6,45,-16.2);
  clamps.push({side,foot,shoulder});
 }
 // Each rear rail carries its own guide shoe.
 const carriage=batch(deck);
 const followers=[];
 for(const elevation of [30,40]){
  for(const side of [-1,1]){
   carriage.box(side*9,elevation,-16.82,2.25,3.1,.47,0x879598);
  }
  const shoes=batch(deck);
  for(const side of [-1,1])shoes.box(side*9,0,-.5,1.75,2.6,1,steel);
  const shoe=shoes.finish();shoe.position.set(0,elevation,-16.78);followers.push(shoe);
 }
 carriage.finish();
 return (p,arrivalAge=-1)=>{
  warningActive=p>0;
  const pose=stagePose(p);actions.forEach(fn=>fn(pose,p));deck.position.y=-174+174.19*pose[4];
  eyeLevel.value=smooth(arrivalAge,.48,.86);
  const age=Math.max(0,arrivalAge);
  body.position.y=age<.36?-.22*Math.sin(Math.PI*age/.36)**2:0;
  for(const {sprite,side} of mist){
   sprite.visible=arrivalAge>=0&&age<1.45;
   if(sprite.visible){
    sprite.position.set(side*(15+2.6*age),1+age*1.4,-8);
    sprite.scale.set(6+6*age,2.2+3*age,1);
    dustMaterial.opacity=.48*smooth(age,0,.12)*(1-smooth(age,.22,1.45));
   }
  }
  tether(pose[4]>0);
  const shoulderRelease=smooth(p,.80,.86),footRelease=smooth(p,.86,.93);
  for(const {side,foot,shoulder} of clamps){
   foot.position.x=side*(7.5+1.75*footRelease);
   shoulder.position.z=-16.2-.35*shoulderRelease;
  }
  railLight.color.setScalar(.12).lerp(guideLightColor,smooth(p,.32,.46));
  const sleeveBottom=-16-sleeveStroke*(1-pose[3]);
  for(const shoe of followers)shoe.scale.z=T.MathUtils.lerp(.89,.20,smooth(deck.position.y+shoe.position.y-sleeveBottom,-1.4,1.4));
 };
}
