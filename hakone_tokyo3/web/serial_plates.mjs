import * as T from 'three';

// One atlas and one moving label mesh per hillside, including both visible side faces.
export function serialPlates(items,yaw,sector){
 const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=512;
 const ctx=canvas.getContext('2d'),vertices=[],uv=[],c=Math.cos(yaw),s=Math.sin(yaw);
 ctx.font='300 36px "Segoe UI Light", "Arial Narrow", sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
 items.forEach((p,i)=>{
  const x=(i%8)*128,y=Math.floor(i/8)*48;
  ctx.fillStyle='#ece6ce';ctx.fillText(String(sector).padStart(2,'0')+'-'+String(i+1).padStart(2,'0'),x+64,y+25);
  function quad(corners){
   for(const j of [0,1,2,0,2,3]){
    const [u,h,v]=corners[j];vertices.push(p.x+c*u+s*v,p.level+h,p.z-s*u+c*v);
    uv.push((x+2+(j===1||j===2?124:0))/1024,1-(y+2+(j<2?44:0))/512);
   }
  }
  quad([[-2.6,4.38,4.47],[2.6,4.38,4.47],[2.6,6.23,4.47],[-2.6,6.23,4.47]]);
  quad([[5.73,4.38,2.6],[5.73,4.38,-2.6],[5.73,6.23,-2.6],[5.73,6.23,2.6]]);
  quad([[-5.73,4.38,-2.6],[-5.73,4.38,2.6],[-5.73,6.23,2.6],[-5.73,6.23,-2.6]]);
  quad([[2.6,4.38,-4.47],[-2.6,4.38,-4.47],[-2.6,6.23,-4.47],[2.6,6.23,-4.47]]);
 });
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();
 return new T.Mesh(g,new T.MeshStandardMaterial({map:tex,roughness:.95,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}));
}
