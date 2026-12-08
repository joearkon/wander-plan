import {g2Stencil} from './g2_tower.mjs';
import * as T from 'three';

// Two elevations share each atlas cell. Keep the lettering in building space.
export function installFacadeNumbers(scene, towers, mounts, renderer) {
 const canvas=document.createElement('canvas');
 canvas.width=4096; canvas.height=2048;
 const ctx=canvas.getContext('2d');
 const texture=new T.CanvasTexture(canvas);
 texture.colorSpace=T.SRGBColorSpace;
 texture.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
 const material=new T.MeshStandardMaterial({map:texture,roughness:.98,transparent:true,depthWrite:false,alphaTest:.012,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
 let cell=0,major=0;
 const groups=towers.map((tower,i)=>{
  const positions=[],uv=[];
  for(const [key,...faces] of mounts[i]){
   const small=key.includes('-S');
   const additional=['A7','A8','A9','H8','H9','H10'].indexOf(key);
   const serial=small?key:'BST1-'+String(additional>=0?58+additional:++major).padStart(3,'0');
   const col=(cell%16)*256,row=Math.floor(cell/16)*64;
   cell++;
   ctx.save();ctx.translate(col,row);
   ctx.fillStyle='#485256';
   ctx.font='600 16px "Bahnschrift Condensed","Arial Narrow",sans-serif';
   ctx.fillText('TOKYO-III',19,23);
   ctx.font='bold 32px "Bahnschrift Condensed","Arial Narrow",sans-serif';
   ctx.fillText(serial,17,53,165);
   if(['C2','D1','E2','G1','I2'].includes(key)){
    // Muted red fig-leaf stencil on selected institutional facades.
    ctx.save();ctx.translate(217,28);ctx.fillStyle='#823d40';
    ctx.beginPath();ctx.moveTo(-16,7);ctx.lineTo(-10,-4);ctx.lineTo(-14,-9);
    ctx.lineTo(-5,-7);ctx.lineTo(-4,-18);ctx.lineTo(1,-13);ctx.lineTo(10,-23);
    ctx.lineTo(8,-13);ctx.lineTo(17,-15);ctx.lineTo(11,-7);ctx.lineTo(14,-4);
    ctx.quadraticCurveTo(6,0,-10,5);ctx.closePath();ctx.fill();
    ctx.font='italic bold 19px Georgia,serif';ctx.fillText('NERV',-26,17);ctx.restore();
   }else{
    ctx.font='600 16px "Arial Narrow",sans-serif';ctx.fillText(key==='G2'?key:tower.label,222,46);
   }
   ctx.restore();
   const building=key==='G2'&&tower.buildings.find(b=>b.id===key);
   const elevations=building?[g2Stencil(building,-1),g2Stencil(building,1)]:faces;
   for(const elevation of elevations){
    for(const [u,v] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
     if(building){positions.push(...elevation(u,v).toArray());}else{
     const [x,y,z,facing,width]=elevation;
     const along=(u-.5)*width*Math.sign(facing);
     positions.push(x+(Math.abs(facing)===1?along:0),y+(v-.5)*width*.25,z-(Math.abs(facing)===2?along:0));
     }
     uv.push((col+2+252*u)/4096,1-(row+2+60*(1-v))/2048);
    }
   }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.computeVertexNormals();
  const mesh=new T.Mesh(geo,material);mesh.name='Lift facade numbers '+tower.label;
  mesh.rotation.y=tower.angle;mesh.position.set(tower.x,tower.base,-tower.y);mesh.receiveShadow=true;scene.add(mesh);
  return mesh;
 });
 texture.needsUpdate=true;
 return groups;
}

