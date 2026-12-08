import * as T from 'three';

let finish;
function servicePanels(){
 if(finish)return finish;
 const canvas=document.createElement('canvas');canvas.width=768;canvas.height=384;
 const g=canvas.getContext('2d');
 g.fillStyle='#797e77';g.fillRect(0,0,768,384);
 let seed=6401;const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 for(let i=0;i<11000;i++){g.fillStyle=random()<.5?'#ffffff0a':'#12161012';g.fillRect(random()*768,random()*384,random()*4+1,1)}
 for(let j=0;j<3;j++){
  const x=j*256;
  g.fillStyle='#323c3c';g.fillRect(x,0,3,384);
  g.fillStyle='#9b9e91';g.fillRect(x+3,0,2,384);
  for(const a of [12,244])for(const y of [16,108,265,370]){
   g.fillStyle='#38413e';g.fillRect(x+a,y,4,4);g.fillStyle='#cec8ae';g.fillRect(x+a,y,3,1);
   g.fillStyle='#44372f23';g.fillRect(x+a,y+4,2,6+random()*28);
  }
 }
 g.fillStyle='#414947';g.fillRect(32,52,180,93);
 for(let i=0;i<7;i++){g.fillStyle='#a2a69a';g.fillRect(39,57+i*12,165,3)}
 g.fillStyle='#4d5652';g.fillRect(281,39,205,137);
 g.fillStyle='#777d74';g.fillRect(286,44,195,127);
 g.fillStyle='#d2cebb';g.font='bold 24px monospace';g.fillText('SERVICE',304,84);
 g.fillStyle='#813f33';g.fillRect(305,103,83,8);
 g.fillStyle='#e1d5af';g.font='bold 24px monospace';g.fillText('NERV',564,84);
 for(let i=0;i<7;i++){g.fillStyle=i%2?'#363c3c':'#b8a36c';g.fillRect(555+i*17,102,17,9)}
 g.fillStyle='#404945';g.fillRect(0,210,768,5);g.fillStyle='#92978b';g.fillRect(0,215,768,3);
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=4;
 finish=new T.MeshStandardMaterial({map,roughness:.86,metalness:.12,side:T.DoubleSide});return finish;
}

// A continuous skirt, with the lower edge sampled on both sides of each corner.
// Texture dimensions stay in model units even when a downhill panel is deep.
export function serviceSkirt(w,d,top,foot){
 // Walls and underside share the same terrain samples. Keep the cache local:
 // district grading may change between skirts, while each build is immutable.
 const heights=new Map();
 function height(x,z){
  const key=x+','+z;
  if(!heights.has(key))heights.set(key,foot(x,z));
  return heights.get(key);
 }
 const pos=[],uv=[],edge=[[-w,-d],[w,-d],[w,d],[-w,d]];
 function vertex(x,y,z,u){pos.push(x,y,z);uv.push(u,1-(top-y)/4)}
 for(let i=0;i<4;i++){
  const [x,z]=edge[i],[X,Z]=edge[(i+1)%4],len=Math.hypot(X-x,Z-z),count=Math.ceil(len/1.75);
  function at(j){const f=j/count,a=x+(X-x)*f,b=z+(Z-z)*f;return [a,Math.min(top-.1,height(a,b)),b,f*len/8]}
  for(let j=0;j<count;j++){
   const a=at(j),b=at(j+1),A=[a[0],top,a[2],a[3]],B=[b[0],top,b[2],b[3]];
   for(const v of [a,A,B,a,B,b])vertex(...v);
  }
 }
 // Close the entire underside, following the same sampled perimeter as the walls.
 const centerY=Math.min(...edge.map(([x,z])=>height(x,z)),height(0,0))-.08;
 for(let i=0;i<4;i++){
  const [x,z]=edge[i],[X,Z]=edge[(i+1)%4],count=Math.ceil(Math.hypot(X-x,Z-z)/1.75);
  for(let j=0;j<count;j++){
   for(const f of [j/count,(j+1)/count]){
    const a=x+(X-x)*f,b=z+(Z-z)*f;
    vertex(a,Math.min(top-.1,height(a,b)),b,a/8);
   }
   vertex(0,centerY,0,0);
  }
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();
 const mesh=new T.Mesh(g,servicePanels());mesh.name='Service casing';mesh.receiveShadow=true;return mesh;
}
