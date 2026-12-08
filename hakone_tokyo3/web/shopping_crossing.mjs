import * as T from 'three';
import {kit} from './city_life.mjs?v=043';

// The 02:17 corner faces a wider shopping road. The footbridge spans its side street.
const X=1180,Z=-511;
export function marketLot(x,z,margin=0){
  return x>X-26-margin && x<X+56+margin && z>Z-20-margin && z<Z+90+margin;
}
const shops=[
  ['角の時計店',9.1,5,0x825e64,'#914339'],['みどり薬品',5.6,4,0x8e8b78,'#427452'],
  ['箱根文具',13.2,3,0xd7c9b0,'#35577b'],['喫茶アカネ',7.8,4,0xcab397,'#944d3e'],
  ['足柄書房',9.7,5,0xae9275,'#78603d'],['写真の森',8.3,4,0xaaa9a1,'#426276'],
  ['青葉洋品',8.7,5,0x817e78,'#734d5c'],['駅前食堂',10.1,4,0xbda38c,'#925243']
];
function facadeAtlas(){
  const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=1024;
  const c=canvas.getContext('2d');
  shops.forEach(([name,,,wall,brand],i)=>{
    const x=i%2*512,y=Math.floor(i/2)*256;
    c.fillStyle='#41494b';c.fillRect(x,y,512,256);
    c.fillStyle=brand;c.fillRect(x,y,512,66);c.fillStyle='#f5ebcf';
    c.font='bold 46px sans-serif';c.textAlign='center';c.fillText(name,x+256,y+48);
    for(let j=0;j<6;j++){
      const u=x+j*85;
      c.fillStyle=j===2?'#485353':['#9d9478','#657475','#878478'][j%3];c.fillRect(u+3,y+70,79,177);
      for(let k=0;k<3;k++)if(j!==2&&j!==3){
        c.fillStyle='#524e44';c.fillRect(u+6,y+125+k*42,72,5);
        for(let z=0;z<5;z++){c.fillStyle=['#dbc986','#ad6653','#d1c3a1','#57747a'][(i+j+k+z)%4];c.fillRect(u+9+z*13,y+108+k*42,7+(z%2)*3,17);}
      }
      c.fillStyle='#d4c7b2';c.fillRect(u,y+67,4,187);
    }
    c.fillStyle='#595952';c.fillRect(x,y+249,512,7);
  });
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;return tex;
}
export function shoppingCrossing(scene,k,ground,people,arteryHeight){
  const b=k.box,grey=0xa9a59b,green=0x768f81,road=0x545960,white=0xe4dfcc;
  const h=(x,z)=>ground(X+x,Z+z);
  function box(x,y,z,w,H,d,color){b(X+x,y,Z+z,w,H,d,color);}
  // The intersection and contiguous sidewalk share one triangulated roadbed.
  const v=[],ix=[],colors=[];
  function paving(x0,x1,z0,z1,level,col,height){
    const cols=Math.ceil((x1-x0)/2.5),rows=Math.ceil((z1-z0)/2.5),base=v.length/3,c=new T.Color(col);
    for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
      const x=x0+(x1-x0)*i/cols,z=z0+(z1-z0)*j/rows;
      v.push(X+x,height(x,z)+level,Z+z);colors.push(c.r,c.g,c.b);
      if(i&&j){const n=base+j*(cols+1)+i;ix.push(n-cols-2,n-1,n,n-cols-2,n,n-cols-1);}
    }
  }
  const grade=(x,z)=>Math.max(h(x,z), h(Math.min(7,Math.max(-7,x)),z)+.1);
  const cross=(x,z)=>{
    const floor=Math.max(grade(x,-5),grade(x,5),grade(x,z));
    const t=T.MathUtils.smoothstep(Math.abs(x),6,22);
    return Math.max(h(x,z)-.58,T.MathUtils.lerp(arteryHeight(Z+z)-1.01,floor,t));
  };
  paving(-25,61,-5,5,1.08,road,cross);
  paving(-7.4,7.4,-5,5,1.09,road,cross);
  for(const z of [-8.4,8.3])paving(-7,7,z,z+.22,1.11,white,grade);
  for(const s of [-1,1]){
    const [z0,z1]=s<0?[-7.9,-5]:[5,7.9];
    paving(7.7,61,z0,z1,1.2,grey,cross);
  }
  paving(6.6,11.45,7.9,88,1.12,grey,(x,z)=>{
    const t=T.MathUtils.smoothstep(x,6.6,11.45);
    return T.MathUtils.lerp(arteryHeight(Z+z)-.99,grade(x,z),t);
  });
  paving(7,12.5,4.97,9.2,1.21,grey,(x,z)=>Math.max(grade(x,z),cross(x,z)));
  // Grass berm and service paving soften the downhill roadside face.
  for(const [zs,ze] of [[-20,-6],[6,89]]){
    paving(-26,-9.4,zs,ze,.16,0x79866b,(x,z)=>{
      const t=T.MathUtils.smoothstep(x,-26,-9.4);
      return T.MathUtils.lerp(h(x,z),arteryHeight(Z+z)-.22,t);
    });
  }
  for(let j=-5;j<=5;j++){
    paving(j*1.11-.32,j*1.11+.32,8,11.3,1.13,white,cross);
    paving(9.5,12.3,j*.8-.22,j*.8+.22,1.14,white,cross);
  }
  for(let x=18;x<57;x+=6)paving(x,x+2.9,-.08,.08,1.16,white,cross);
  const signs=[],sinCols=[0x59636a,0x636a68,0x79817c,0x4e5e64];
  function shop(i,x,z,front=1){
    const [name,W,F,paint]=shops[i],D=[10.5,9.4,12.6,10,13.4,9.5,11.1,10.3][i],base=grade(x-front*(D/2+.65),z)+1.15,H=F*3.05,facex=x-front*D/2;
    const below=Math.min(base-1,h(x-D/2,z),h(x+D/2,z))-.9;
    box(x,(base+below)/2,z,D,Math.max(.45,base-below),W,0x969186);
    box(x,base+H/2,z,D,H,W,paint);
    for(let floor=1;floor<F;floor++){
      const wy=base+floor*3.05+1.65,windows=i===2?4:i%3+2;
      box(facex-front*.07,wy,z,.16,1.72,W-.83,sinCols[(i+floor)%4]);
      for(let j=0;j<windows;j++){
        const offset=(j+.5)/windows-.5,span=(W-.7)/windows;
        box(facex-front*.168,wy,z+offset*(W-.7),.045,1.55,span-.17,[0x4b5e66,0x63777a,0x829094,0x596c72][(i+floor+j)%4]);
        if((i+j+floor)%3===0)box(facex-front*.194,wy+.46,z+offset*(W-.7),.045,.5,span-.21,0xaaa79a);
      }
      for(let j=0;j<=windows;j++)box(facex-front*.17,wy,z+(j/windows-.5)*(W-.7),.23,1.86,.14,0xc4bdb0);
      box(facex-front*.19,wy-.92,z,.43,.23,W-.46,0xb3ada0);
      if(i===0||i===4){
        box(x,wy,z-W/2-.06,D-.9,1.5,.15,sinCols[i%4]);
        for(let n=-2;n<=2;n++)box(x+n*D*.18,wy,z-W/2-.15,.16,1.65,.25,paint);
      }
    }
    for(const end of [-1,1]){
      for(let floor=1;floor<F;floor++){
        const yy=base+floor*3.05+1.54,sideZ=z+end*(W/2+.08);
        box(x,yy,sideZ,D*.68,1.45,.12,sinCols[(i+1)%4]);
        for(const dx of [-.23,0,.23])box(x+dx*D,yy,sideZ+end*.07,.14,1.52,.14,grey);
      }
    }
    if(i===0){ // Double-aspect corner window bays and white stringcourses on the wine-colored block.
      for(let n=1;n<F;n++){
        box(facex-front*.27,base+n*3.05+.56,z,.48,.24,W+.16,0xd1c5ba);
        box(x,base+n*3.05+.56,z-W/2-.22,D+.3,.24,.45,0xd1c5ba);
      }
    }
    if(i===3||i===6){
      for(let n=1;n<F;n++){
        box(facex-front*.83,base+n*3.05+.64,z+.9,1.6,.22,W*.56,paint);
        box(facex-front*1.54,base+n*3.05+1.05,z+.9,.1,.72,W*.56,paint);
      }
    }
    if(i===2){ // Pale, recessed upper-floor workshop with projecting columns.
      for(let j=-2;j<=2;j++)box(facex-front*.48,base+H*.61,z+j*W*.22,1.12,H*.76,.35,0xd6cbb6);
    }
    box(x,base+H+.1,z,D+.25,.26,W+.24,0x777c78);
    for(const s of [-1,1]){
      box(x+s*(D/2-.1),base+H+.39,z,.22,.58,W,paint);
      box(x,base+H+.39,z+s*(W/2-.09),D,.58,.2,paint);
    }
    box(x+front*D*.21,base+H+1.05,z-W*.19,D*.27,2.1,W*.35,0x99988c);
    box(x-D*.2,base+H+.52,z+W*.18,1.65,.92,1.2,0xb0aa99);
    // Distinct rooflines and side elevations also read in the pan above the street.
    if(i===0){ // Corner stair tower above the wraparound shop windows.
      box(x+front*D*.27,base+H+2.1,z+W*.28,D*.37,4.2,W*.31,paint);
    }else if(i===1){ // Narrow pharmacy with a louvred screen on its upper face.
      for(let a=0;a<6;a++)box(facex-front*.4,base+H-1.7+a*.23,z,.39,.1,W*.83,0xb6bab0);
    }else if(i===2){
      for(let a=-1;a<=1;a++)box(x+front,base+H+.55,z+a*2.8,3.1,.75,1.65,0x768584);
    }else if(i===3){
      box(x+front*D*.21,base+H+2.65,z+W*.23,D*.54,2.7,W*.42,0xaf9681);
    }else if(i===4){ // Bookshop terrace and open pergola.
      for(const a of [-1,1])for(const c of [-1,1])box(x+a*2.3,base+H+1.4,z+c*2,.17,2.8,.17,grey);
      for(let c=-2;c<=2;c++)box(x,base+H+2.84,z+c,5.1,.18,.27,grey);
    }else if(i===5){
      for(let f=1;f<F;f++)box(facex-front*.58,base+f*3.05+1.75,z,1,1.9,W*.58,0x55636a);
    }else if(i===6){
      for(let a=-2;a<=2;a++)box(facex-front*.48,base+H*.67,z+a*W*.18,.55,H*.56,.18,0xb7b0a6);
    }else{
      box(x,base+H+1.9,z-W*.24,D*.77,3.8,W*.39,paint);
      box(x,base+H+3.92,z-W*.24,D*.83,.27,W*.44,grey);
    }
    signs.push({i,facex:facex-front*.2,base,z,W,front});
    if(i===1||i===3||i===6){
      box(facex-front*.15,base+H*.64,z+W*.35,.27,H*.42,1.43,[0xc8ae70,0x85654d,0x994e47][i%3]);
      for(let n=0;n<4;n++)box(facex-front*.32,base+H*.52+n*.75,z+W*.35,.08,.34,.54,white);
    }
    for(const j of [-1,1])box(facex-front*.85,base+2.7,z+j*W*.47,1.55,.16,.12,grey);
    box(facex-front*.79,base+2.87,z,1.6,.15,W+.3,[0x8a5449,0x75866e,0x557082,0x976359][i%4]);
    box(facex-front*.6,base+3.95,z+W*.45,1.14,2.65,.23,[0x9a5a4b,0x62766b,0xb3a16e][i%3]);
    if(i===1||i===2||i===5){
      box(facex-front*.85,base+.8,z-W*.33,1.06,1.6,.56,grey);
      box(facex-front*1.42,base+.9,z-W*.33,.12,1,.48,[0x517161,0x815e43,0x587782][i%3]);
    }
    for(let n=0;n<=2;n++){
      const sx=facex-front*(1.2+(n%2)*.8),sz=z-W*.34+n*W*.26;
      const sy=Math.max(grade(sx,sz),h(sx,sz))+1.2;
      if(n===0){
        people.push(()=>[new T.Vector3(X+sx,sy,Z+sz),front*Math.PI/2,'Idle']);
      }else if(n===1||i%3===0){
        people.push(time=>{
          const phase=(time*.75+i*2.9+n*1.3)%12,forward=phase<6;
          const along=sz+(forward?phase:12-phase)-3;
          return [new T.Vector3(X+sx,grade(sx,along)+1.2,Z+along),forward?0:Math.PI,'Walk'];
        });
      }
    }
  }
  let start=8.5;
  shops.forEach((entry,i)=>{
    const w=entry[1],z=start+w/2,D=[10.5,9.4,12.6,10,13.4,9.5,11.1,10.3][i];
    shop(i,11.4+D/2,z);start+=w+.42+(i===3?2.6:0);
  });
  const front=[],uv=[];
  for(const {i,facex,base,z,W,front:side} of signs){
    for(const [u,w] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
      front.push(X+facex,base+.08+w*2.72,Z+z+side*(u-.5)*(W-.35));
      uv.push((i%2+u)/2,1-(Math.floor(i/2)+1-w)/4);
    }
  }
  const faces=new T.BufferGeometry();faces.setAttribute('position',new T.Float32BufferAttribute(front,3));faces.setAttribute('uv',new T.Float32BufferAttribute(uv,2));faces.computeVertexNormals();
  scene.add(new T.Mesh(faces,new T.MeshStandardMaterial({map:facadeAtlas(),roughness:.84})));
  // Pedestrian bridge set one shop depth back from the intersection, over the side road.
  // Pale offices and plane trees along the return frontage behind the crossing.
  for(let j=0;j<4;j++){
    const x=13+j*9,z=-13.2,H=10+(j%3)*2.9,G=cross(x,-7.8)+1.13;
    box(x,G+H/2,z,8.6,H,9.3,[0xb4b4aa,0x9c9b91,0xc0b1a1][j%3]);
    for(let f=0;f<Math.floor(H/3);f++){
      box(x,G+1.85+f*3,z+4.71,7.35,1.38,.15,0x607078);
      for(const dx of [-2.35,0,2.35])box(x+dx,G+1.85+f*3,z+4.82,.16,1.5,.13,grey);
    }
    box(x+1.7,G+H+.65,z,2.5,1.3,2,grey);
  }
  const bx=18,G=cross(bx,0)+1.18;
  box(bx,G+4.9,0,2.9,.48,14.2,green);
  for(let i=0;i<6;i++)people.push(time=>[new T.Vector3(X+bx+(i%2)*.64-.32,G+5.18,Z+Math.sin(time*.17+i)*5.7),Math.cos(time*.17+i)>0?0:Math.PI,'Walk']);
  for(const s of [-1,1]){
    box(bx,G+2.38,s*6.35,.62,4.78,1.42,green);
    box(bx+s*1.32,G+5.68,0,.13,.11,14,green);
    box(bx+s*1.32,G+5.35,0,.084,.08,14,green);
    for(let z=-6.5;z<7;z+=1.25)box(bx+s*1.32,G+5.28,z,.1,.84,.1,green);
    const end=bx+9.5,far=cross(end,s*6.4)+1.29;
    for(let j=0;j<25;j++)box(bx+1.46+j*.34,G+4.85+(far-G-4.85)*j/24,s*6.4,.36,.21,1.65,green);
  }
  // Mid-block back lane and street furniture provide depth behind the glazed frontages.
  paving(26,29,8,87,1.05,0x70716d,grade);
  for(let i=0;i<7;i++){
    const x=36+i%3,z=14+i*10,G=grade(x,z),H=8+(i*5)%11;
    box(x,G+H/2,z,10,H,8.8,[0xb5afa0,0x928b7b,0x9ba19f][i%3]);
    for(let j=2;j<H;j+=3)box(x-5.05,G+j,z,.12,1.32,6.85,sinCols[i%4]);
    box(x+1.2,G+H+.7,z-1.5,2.5,1.6,3,grey);
  }
  for(let i=0;i<4;i++){
    const x=-8,z=13+i*20,G=grade(x,z)+1;
    box(x,G+3.4,z,.14,6.8,.14,0x5d6463);box(x+.75,G+6.75,z,1.6,.13,.13,grey);
    box(x+1.48,G+6.7,z,.66,.18,.36,white);
  }
  for(const z of [18,40,63]){
    const x=4.5;
    paving(x-.16,x+.16,z-.9,z+1.6,.85,white,(x,z)=>arteryHeight(Z+z)-.8);
    for(const s of [-1,1]){
      const p=new T.Vector3(X+x,arteryHeight(Z+z)+.055,Z+z+1.65);
      const q=new T.Vector3(p.x+s*.65,p.y,p.z-.92);
      const delta=q.clone().sub(p),m=p.clone().lerp(q,.5);
      b(m.x,m.y,m.z,.2,.04,delta.length(),white,0,Math.atan2(delta.x,delta.z));
    }
  }
  const pavingGeo=new T.BufferGeometry();pavingGeo.setAttribute('position',new T.Float32BufferAttribute(v,3));pavingGeo.setAttribute('color',new T.Float32BufferAttribute(colors,3));pavingGeo.setIndex(ix);pavingGeo.computeVertexNormals();
  scene.add(new T.Mesh(pavingGeo,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.98})));
  // The reference has a stopped green-and-cream local bus along the curb.
  const busKit=kit(),car=busKit.box;
  car(0,1.63,0,2.45,2.65,9.5,0xdfd6b6);car(0,.9,0,2.5,.54,9.55,0x557a65);
  car(0,2.03,4.77,2.19,1.02,.08,0x3f535a);
  for(const s of [-1,1])for(let n=-3;n<=3;n++)car(s*1.24,2.07,n*1.23,.08,.97,1.09,0x526269);
  for(const s of [-1,1])for(const z of [-2.8,2.8])busKit.wheel(s*1.24,.47,z,.47,.17,0x45464a);
  const bus=busKit.mesh(new T.Group());bus.position.set(X+5.45,grade(5.45,75)+.74,Z+75);
  const shot={p:[X-48,grade(10,30)+34,Z+10],t:[X+17,grade(10,30)+7,Z+23],mm:27};
  return {shot,bus,streetView:{p:[X+3,arteryHeight(Z+17)+3.4,Z+17],t:[X+16,grade(16,35)+2.7,Z+35]}};
}
