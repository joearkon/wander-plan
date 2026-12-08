import * as T from 'three';
import {ImprovedNoise} from 'three/addons/math/ImprovedNoise.js';

const noise=new ImprovedNoise();
export function refineDistantPeak(root,scene){
 const old=root.getObjectByName('SM_Scenic_Distant_Peak'),cap=root.getObjectByName('SM_Scenic_Summit');
 if(!old||!cap)return;
 const summit=cap.getWorldPosition(new T.Vector3());
 old.removeFromParent();cap.removeFromParent();
 const mountain=new T.Group();mountain.position.set(summit.x,0,summit.z);scene.add(mountain);
 const pos=[],colors=[],indices=[],segments=256,rings=95;
 const rock=new T.Color('#67798e'),snow=new T.Color('#e6eaf0'),shade=new T.Color();
 for(let j=0;j<=rings;j++){
  const u=j/rings,r=55+3020*u;
  for(let i=0;i<segments;i++){
   const a=i*2*Math.PI/segments,x=r*Math.cos(a),z=r*Math.sin(a);
   const broad=noise.noise(x/390,2,z/390),fine=noise.noise(x/65,9,z/65);
   const channel=a+.033*Math.sin(a*5+u*9)+.045*broad;
   const gully=.54*Math.sin(channel*21)+.29*Math.sin(channel*41+.7)+.17*Math.sin(channel*63+2);
   const y=214+1175*Math.pow(1-u,1.66)+11*Math.sin(4*a+.3)*Math.exp(-u*14)
      +(14*gully+32*broad+7*fine)*Math.min(1,.19+u*10)*(1-u);
   const boundary=1132+54*gully+80*broad+54*fine;
   const cover=T.MathUtils.smoothstep(y-boundary,-20,35);
   shade.copy(rock).lerp(snow,cover).multiplyScalar(.89+.10*broad+.048*fine+.05*gully);
   pos.push(x,y,z);colors.push(shade.r,shade.g,shade.b);
   if(j<rings){const k=j*segments+i,l=j*segments+(i+1)%segments;indices.push(k,l,k+segments,l,l+segments,k+segments);}
  }
 }
 const center=pos.length/3;pos.push(0,1367,0);colors.push(.54,.60,.64);
 for(let i=0;i<segments;i++)indices.push(center,(i+1)%segments,i);
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 geo.setIndex(indices);geo.computeVertexNormals();
 const peak=new T.Mesh(geo,new T.MeshLambertMaterial({vertexColors:true}));peak.name='Fuji_summit';mountain.add(peak);

 // A broad, broken cloud bank. The transparent ends and holes leave the ravines visible.
 const w=256,h=64,pixels=new Uint8Array(w*h*4);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const u=x/(w-1),v=y/(h-1),n=noise.noise(u*6,v*3,2.7),detail=noise.noise(u*21,v*8,4.2);
  const edge=Math.max(0,1-(2*u-1)**2)*Math.max(0,1-(2*v-1+.29*n)**2);
  const density=T.MathUtils.smoothstep(edge*(.65+.90*n+.23*detail),.08,.79),k=(y*w+x)*4;
  pixels.set([219,230,239,Math.round(166*density)],k);
 }
 const texture=new T.DataTexture(pixels,w,h);texture.colorSpace=T.SRGBColorSpace;texture.magFilter=T.LinearFilter;texture.minFilter=T.LinearMipmapLinearFilter;texture.generateMipmaps=true;texture.needsUpdate=true;
 const banks=[];
 for(const [x,y,z,width,height,phase] of [[240,1170,630,1900,109,0],[-470,1110,620,1250,85,2.2],[630,1025,840,2200,126,4.8]]){
  const mist=new T.Mesh(new T.PlaneGeometry(width,height),new T.MeshLambertMaterial({map:texture,side:T.DoubleSide,transparent:true,depthWrite:false}));
  mist.position.set(x,y,z);mist.rotation.y=.9;mountain.add(mist);banks.push({mist,x,y,phase});
 }
 return seconds=>{for(const {mist,x,y,phase} of banks){mist.position.x=x+84*Math.sin(seconds*.027+phase);mist.position.y=y+7*Math.sin(seconds*.039+phase);}};
}
