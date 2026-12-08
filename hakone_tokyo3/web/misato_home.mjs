import {miniatureTrees} from './woodland_forms.mjs';
import * as T from 'three';
import {kit} from './city_life.mjs?v=043';
import {homeLight} from './home_lights.mjs';

// The old district batches also contain the school, parking and planted forecourt.
export function removeOldApartment(g,name,origin){
  if(!name.startsWith('SM_District_'))return g;
  const p=g.attributes.position,keep=[];
  const [X,Y,Z]=origin;
  for(let i=0;i<p.count;i+=3){
    const x=(p.getX(i)+p.getX(i+1)+p.getX(i+2))/3-X;
    const y=(p.getY(i)+p.getY(i+1)+p.getY(i+2))/3-Y;
    const z=(p.getZ(i)+p.getZ(i+1)+p.getZ(i+2))/3-Z;
    // These placeholder blocks closed the view from the side street to the rock cut.
    if(y>-.59&&y<22&&z< -56&&z> -79&&[-49,-14,21,55].some(cx=>Math.abs(x-cx)<16))continue;
    if(Math.abs(x+38)<2.1&&Math.abs(z)<34&&y>.2&&y<8.5)continue;
    if(y>.09 && ((Math.abs(x)<33&&Math.abs(z)<18.4)||(Math.abs(x-1)<8.1&&z>14&&z<30)))continue;
    keep.push(i,i+1,i+2);
  }
  if(keep.length===p.count)return g;
  g.setIndex(keep);const result=g.toNonIndexed();g.dispose();return result;
}

function plate(group,outline,holes,thickness,color){
  const ring=(pts,shape)=>{shape.moveTo(...pts[0]);for(const pt of pts.slice(1))shape.lineTo(...pt);shape.closePath();return shape;};
  const shape=ring(outline,new T.Shape());
  shape.holes=holes.map(points=>ring(points,new T.Path()));
  const geo=new T.ExtrudeGeometry(shape,{depth:thickness,bevelEnabled:false});
  const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({color,roughness:.91}));
  group.add(mesh);return mesh;
}

export function misatoHome(scene,origin){
  const root=new T.Group();root.position.fromArray(origin);scene.add(root);
  const k=kit(),b=k.box,brick=0x906958,edge=0xa28b7c,shadow=0x4c3a34;
  const glass=kit(),lit=kit(),slab=0xb5aba1;
  sideStreetCourt(root,k);
  const profile=[[-17,0],[17,0],[17,28.1],[6,40.7],[-6,40.7],[-17,28.1]];
  const aperture=[[-6,1],[6,1],[6,25.5],[3.9,25.5],[3.9,29.2],[-3.9,29.2],[-3.9,25.5],[-6,25.5]];
  const vent=(u,v)=>[[u-.44,v],[u+.44,v],[u+.44,v+1.05],[u-.44,v+1.05]];
  for(const x of [-31,-17,-3,11,22,31]){
    const outer=Math.abs(x)===31;
    const holes=outer?[aperture,...[3,8,13,18,23,27].map(y=>vent(-14.5,y)),vent(-1,33),vent(2,36)]:[];
    const wall=plate(root,profile,holes,.48,brick);wall.rotation.y=Math.PI/2;wall.position.x=x-.24;
    for(const side of [-1,1])b(x,34.4,side*11.5,.52,.21,16.76,edge,side*.853);
  }
  for(let f=0;f<12;f++){
    const upper=Math.max(0,f-8),d=27.8-5.78*upper,y=f*3.35;
    b(0,y+1.62,0,54.6,3.23,d,shadow);
    for(const side of [-1,1]){
      const z=side*d/2;
      b(0,y+.13,z+side*1.49,61.4,.25,3.14,slab);
      b(0,y+.68,z+side*2.91,61.5,1.14,.25,brick);
      b(0,y+1.29,z+side*2.91,61.5,.11,.32,edge);
      for(let j=0;j<14;j++){
        const x=(j-6.5)*3.81,window=(f===10&&j===1)||(j*17+f*7+(side+1)*3)%13===0?lit:glass;
        window.box(x,y+1.61,z+side*.04,3.2,2.52,.12,window===lit?0x82776b:0x383b40);
        b(x,y+1.61,z+side*.12,.09,2.55,.11,0x493d38);
        if(j%3===2)b(x+1.77,y+1.36,z+side*1.42,.12,2.45,2.42,0xaaa299);
        if(window===lit)b(x-.96,y+1.65,z+side*.13,.58,2.34,.06,0xae9b83);
        if(f>8 && (j+f)%5===0){
          b(x,y+.45,z+side*1.3,.74,.54,.55,0x766657);
          b(x,y+.99,z+side*1.3,.58,.7,.52,0x52624a);
        }
      }
    }
    if(f<9)for(const side of [-1,1]){
      b(side*29.1,y+.18,0,3.5,.27,11.85,slab);
      b(side*30.8,y+.73,0,.24,1.07,11.85,brick);
      b(side*30.8,y+1.31,0,.31,.09,11.85,edge);
      b(side*27.44,y+1.55,0,.18,2.5,6.6,0x484145);
    }
  }
  const foyer=plate(root,[[-7,0],[7,0],[7,9.8],[2.7,13],[-2.7,13],[-7,9.8]],[],9.5,brick);
  foyer.position.set(.8,0,16);
  b(.8,1.6,25.58,4.1,3.18,.16,0x383837);
  b(.8,3.35,26.1,6.1,.31,1.5,edge);
  for(const x of [-2.9,0,2.9])b(x,7,25.58,.95,1.4,.13,0x433c38);
  lit.box(.8,3.12,26.03,3.6,.12,.34,0xe3d2ab);
  const masonry=k.mesh(root);glass.mesh(root);
  // Fine horizontal courses keep the brick scale legible in the balcony close-up.
  masonry.material.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 apartmentP;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\napartmentP=position;');
    shader.fragmentShader='varying vec3 apartmentP;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      float line=abs(fract(apartmentP.y/.115)-.5);
      float frequency=fwidth(apartmentP.y)/.115;
      diffuseColor.rgb*=1.-.085*(1.-smoothstep(.025,.11,line))*(1.-smoothstep(.15,.8,frequency));`);
  };
  const windows=lit.mesh(root);
  windows.material.emissive.set(0xffc77a);
  windows.onBeforeRender=()=>{windows.material.emissiveIntensity=.04+1.05*homeLight.value;};
}

// The pullback reveals two planted traffic islands between the grey hall and the escarpment.
function sideStreetCourt(parent,k){
  const paving=0x858685,curb=0xc1bcb1;
  k.box(-52,.24,-26,32,.22,27,paving);
  k.box(-53,.24,-40.5,25,.22,5,paving);
  k.box(-30,.24,-62,34,.22,18,paving);
  k.box(-17,.28,25,36,.32,11,0xb3a49a);
  k.box(17,.28,25,28,.32,11,0xb3a49a);
  const concrete=new T.MeshStandardMaterial({color:curb,roughness:.97});
  const grass=new T.MeshStandardMaterial({color:0x7e8857,roughness:1});
  const trees=miniatureTrees(1,10),pose=new T.Object3D();
  parent.updateWorldMatrix(true,false);
  trees.userData.planterHeight=parent.localToWorld(new T.Vector3(0,.70,0)).y;
  let planted=0;
  const disc=new T.CylinderGeometry(1,1,.28,24);
  for(const [x,z,rx,rz] of [[-46,-19,3.1,2.05],[-54,-37,5.9,2.3],[-63,-23,1.9,5.8],[-38,-57,3.4,1.9],[-23,-66,5.4,1.8]]){
    for(const [mat,y,scale] of [[concrete,.48,1],[grass,.56,.9]]){
      const m=new T.Mesh(disc,mat);m.scale.set(rx*scale,1,rz*scale);m.position.set(x,y,z);parent.add(m);
    }
    for(const s of [-.46,.4]){
      const X=x+rx*s,Z=z+rz*s;
      pose.position.set(X,.70,Z);pose.rotation.y=planted*2.4;pose.scale.set(3.8,4.3,3.8);
      pose.updateMatrix();trees.setMatrixAt(planted++,pose.matrix);
    }
  }
  parent.add(trees);
  for(let i=0;i<7;i++)k.box(-36, .99,-34+i*.72,6.5,.035,.34,0xdad8ca);
  for(let i=0;i<5;i++)k.box(-46.8-i*2.65,.37,-28.6,.1,.03,4.2,0xd5d1c3);
}
