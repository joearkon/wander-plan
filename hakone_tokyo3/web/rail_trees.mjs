import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// A branch silhouette with empty space between leaves. Mipmapped cutouts keep
// the skyline visible through the crown as the passenger camera passes it.
export function railTrees(){
 let seed=712;
 const rnd=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
 const models=[];
 for(let kind=0;kind<3;kind++){
  const pine=kind===0;
  const canvas=document.createElement('canvas');canvas.width=canvas.height=128;
  const ctx=canvas.getContext('2d');
  ctx.strokeStyle='#6a6755';ctx.lineWidth=2;
  ctx.beginPath();ctx.moveTo(64,125);ctx.quadraticCurveTo(58,68,68,8);ctx.stroke();
  for(let row=0;row<11;row++)for(const side of [-1,1]){
   const y=118-row*9,span=(15+34*Math.sin((row+1)*Math.PI/13))*(.87+.13*rnd());
   const x=64+side*span;
   ctx.beginPath();ctx.moveTo(64,y);ctx.lineTo(x,y-21);ctx.stroke();
   for(let j=1;j<=8;j++){
    const f=j/8,lx=64+side*span*f,ly=y-21*f;
    ctx.fillStyle=['#82966b','#a8b68a','#657b57','#98ab79'][Math.floor(rnd()*4)];
    ctx.beginPath();ctx.ellipse(lx,ly-3,pine?1.7:3.8,pine?9:6,side*(.42+rnd()*.55),0,Math.PI*2);ctx.fill();
   }
  }
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  const leaves=new T.MeshStandardMaterial({map:tex,vertexColors:true,side:T.DoubleSide,alphaTest:.31,roughness:.93});
  const parts=[],pos=[],uv=[],colors=[],idx=[];
  function wood(a,b,r){
   const d=b.clone().sub(a),g=new T.CylinderGeometry(r*.48,r,d.length(),7);
   g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.normalize()));
   const mid=a.clone().lerp(b,.5);g.translate(mid.x,mid.y,mid.z);parts.push(g);
  }
  const V=(x,y,z)=>new T.Vector3(x,y,z);
  wood(V(0,0,0),V(.01,.91,0),.027);
  const branches=pine?38:27;
  for(let i=0;i<branches;i++){
   const h=i/branches,theta=i*2.4+rnd()*.4;
   const reach=(pine?.34*(1-h)+.035:.34*Math.sin(.65+2.3*h))*(.82+.3*rnd());
   const x=Math.cos(theta),z=Math.sin(theta),y=.20+.64*h;
   const fork=V(x*reach*.42,y+.09,z*reach*.42),end=V(x*reach,y+(pine?.045:.15),z*reach);
   wood(V(.008,y,0),fork,.012*(1-.5*h));wood(fork,end,.008);
   for(let j=0;j<14;j++){
    const f=.25+.75*rnd(),spread=(rnd()-.5)*.15;
    const origin=fork.clone().lerp(end,f);origin.x-=z*spread;origin.z+=x*spread;
    const a=theta+(rnd()-.5)*2.4,w=.048+rnd()*.05;
    const right=V(-Math.sin(a)*w,0,Math.cos(a)*w);
    const lift=pine?.01+rnd()*.07:.065+rnd()*.085;
    const tip=origin.clone().add(V(Math.cos(a)*.10,lift,Math.sin(a)*.10));
    const c=new T.Color(pine?0x829d82:kind===1?0xb7c68e:0x95b891).multiplyScalar(.63+.24*h+.29*rnd());
    const k=pos.length/3;
    for(const [p,s] of [[origin,-1],[origin,1],[tip,1],[tip,-1]]){
     pos.push(p.x+right.x*s,p.y,p.z+right.z*s);colors.push(c.r,c.g,c.b);
    }
    uv.push(0,0,1,0,1,1,0,1);idx.push(k,k+1,k+2,k,k+2,k+3);
   }
  }
  const crown=new T.BufferGeometry();
  crown.setAttribute('position',new T.Float32BufferAttribute(pos,3));crown.setAttribute('color',new T.Float32BufferAttribute(colors,3));crown.setAttribute('uv',new T.Float32BufferAttribute(uv,2));crown.setIndex(idx);crown.computeVertexNormals();
  models.push({crown,leaves,wood:mergeGeometries(parts)});parts.forEach(g=>g.dispose());
 }
 return models;
}
