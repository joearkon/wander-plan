import {miniatureTrees} from './woodland_forms.mjs';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import * as T from 'three';
import {kit} from './city_life.mjs?v=043';

const lines=[
    {kind:'bridgefront',p:[[1022,-995],[1094,-995],[1174,-995]]},
    {kind:'market',p:[[1039,-995],[1039,-970],[1062,-959],[1110,-955],[1148,-947],[1190,-945],[1230,-938],[1268,-928]]},
    {kind:'east',p:[[1173,-995],[1195,-991],[1232,-980],[1264,-957],[1268,-928],[1260,-900],[1230,-875],[1193,-849]]},

  ];
const curves=lines.map(({kind,p})=>{
    const path=new T.CatmullRomCurve3(p.map(([x,z])=>new T.Vector3(x,0,z)));
    return {kind,path,samples:path.getSpacedPoints(Math.ceil(path.getLength()/3))};
  });
// Clear baked woodland only inside the market road and frontage footprints.
export function marketFrontage(x,z){
  if(x<1010||x>1290||z< -1015||z> -735)return false;
  return curves.some(street=>street.samples.some(p=>(p.x-x)**2+(p.z-z)**2<16**2));
}

// Shop entrances face the same pavement that runs up to the school gate.
export function schoolMarket(scene, ground, approach){
  const k=kit(),strips=[],colors=[],signs=[],occupied=[];
  function place(route,distance,offset){
    const t=distance/route.getLength(),p=route.getPointAt(t),d=route.getTangentAt(t);
    return [p.x-d.z*offset,p.z+d.x*offset,Math.atan2(-d.z,d.x)];
  }
  // Subdivide across the road as well as along its length. The cut-and-fill
  // terrain has ridgelines between the curbs that a single wide quad misses.
  for(const street of curves){
    if(street.kind==='bridgefront')continue;
    const route=street.path,length=route.getLength(),rows=Math.ceil(length);
    const bands=[[-5,-3.65,.36,0xaaa99d],[-3.65,3.65,.34,0x565b5c],[3.65,5,.36,0xaaa99d]];
    for(const [left,right,offset,tint] of bands){
      const columns=Math.ceil(right-left),c=new T.Color(tint),roadColor=new T.Color(0x565b5c);
      let previous;
      for(let row=0;row<=rows;row++){
        const current=[];
        const center=route.getPointAt(row/rows);
        const blend=T.MathUtils.smoothstep(row*length/rows,8,72);
        const datum=T.MathUtils.lerp(784.24,ground(center.x,center.z),blend);
        for(let col=0;col<=columns;col++){
          const lateral=T.MathUtils.lerp(left,right,col/columns);
          const [x,z]=place(route,row*length/rows,lateral);
          current.push([x,Math.max(ground(x,z),datum)+offset,z]);
        }
        if(previous)for(let col=0;col<columns;col++){
          const [x,,z]=current[col];
          const crossesRoad=tint!==0x565b5c&&(
            curves.some(other=>other!==street&&other.samples.some(p=>(p.x-x)**2+(p.z-z)**2<4.8**2))
            ||[[1193,-849],[1148,-900]].some(([X,Z])=>(X-x)**2+(Z-z)**2<6**2));
          const color=crossesRoad?roadColor:c;
          for(const vertex of [previous[col],previous[col+1],current[col],previous[col+1],current[col+1],current[col]]){
            strips.push(...vertex);colors.push(color.r,color.g,color.b);
          }
        }
        if(previous&&(left===-5||right===5)){
          const edge=left===-5?0:columns,a=previous[edge],b=current[edge];
          const foot=([x,y,z])=>[x,Math.min(y,ground(x,z)-.15),z];
          const c=foot(a),d=foot(b),wall=new T.Color(0x888579);
          for(const v of [a,b,c,b,d,c]){
            strips.push(...v);colors.push(wall.r,wall.g,wall.b);
          }
        }
        previous=current;
      }
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(strips,3));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.computeVertexNormals();
  const street=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide}));street.name='School market pavement';scene.add(street);
  const names=['文具','青果','本屋','喫茶','花店','写真','弁当','自転車'];
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=names.length*64;
  const ctx=canvas.getContext('2d');
  names.forEach((name,i)=>{
    ctx.fillStyle=['#464e51','#356356','#745b47','#774e42'][i%4];ctx.fillRect(0,i*64,512,64);
    ctx.fillStyle='#f2e5c4';ctx.textAlign='center';ctx.font='bold 49px sans-serif';ctx.fillText(name,256,i*64+50);
  });
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;
  const signMaterial=new T.MeshStandardMaterial({map:tex,roughness:.86,side:T.DoubleSide});
  const plaster=[0xb7ac96,0x9e9c95,0xb4a495,0x967c68,0xb1aaa0],awnings=[0x6a837c,0x985d4b,0x596e82];
  for(const street of curves){
    const route=street.path,length=route.getLength();
  for(const side of [-1,1]){
    const bridgefront=street.kind==='bridgefront';
    if(bridgefront&&side<0)continue;
    let j=0;
    for(let d=12+(side+1)*2;d<length-15;){
      const w=[8.2,10,6.9,8.8,7.3][j%5],depth=6.6+(j%3),v=side*(5.6+depth/2);
      const [x,z,yaw]=place(route,d,v),c=Math.cos(yaw),s=Math.sin(yaw);
      const pt=(a,b)=>[x+c*a+s*b,z-s*a+c*b];
      const alt=(a,b)=>bridgefront?784.16:ground(...pt(a,b));
      const clear=depth/2+6.2;
      const inWay=curves.some(other=>other!==street&&other.samples.some(q=>Math.hypot(x-q.x,z-q.z)<clear+2))
        ||approach.some(q=>Math.hypot(x-q.x,z-q.z)<clear+3)
        ||occupied.some(([X,Z,R])=>Math.hypot(x-X,z-Z)<R+Math.min(w,depth)*.55)
        ||(!bridgefront&&x>1021&&x<1177&&z< -974)
        ||(bridgefront&&[1055,1137].some(stair=>Math.abs(x-stair)<15))
        ||(!bridgefront&&Math.abs(x-1148)<14&&z< -893)
        ||(x<1033&&z< -831);
      if(inWay){j++;d+=w+1;continue;}
      const pads=[-1,1].flatMap(a=>[-1,1].map(b=>alt(a*w/2,b*depth/2)));
      const low=Math.min(...pads),base=Math.max(...pads)+.12;
      if(base-low>2.7){j++;d+=w+1;continue;}
      occupied.push([x,z,Math.min(w,depth)*.55]);
      const commercial=street.kind==='market';
      const lowShop=bridgefront;
      const floors=commercial?3+j%4:lowShop?1+j%2:2+(j%6===1?1:0),H=floors*3.05;
      function part(a,b,y,W,h,D,color,pitch=0){
        const [X,Z]=pt(a,b);k.box(X,y,Z,W,h,D,color,pitch,yaw);
      }
      part(0,0,(base+low)/2-.2,w,base-low+.4,depth,0x8d8a80);
      part(0,0,base+H/2,w,H,depth,plaster[(j+(side+1)*2)%5]);
      part(0,0,base+H+.13,w+.23,.3,depth+.23,0x656967);
      part(w*.22,depth*.16,base+H+.7,1.55,1.1,1.3,0x999b90);
      const style=(j+(side+1)*2)%5;
      if(lowShop&&j%3!==0){
        for(const a of [-1,1])part(0,a*depth*.25,base+H+.66,w+.7,.24,depth*.55,0x635d5b,a*.29);
      }else if(style===0){ // Upper floor with recessed corner terrace and canopy.
        part(-w*.17,0,base+H+1.35,w*.62,2.6,depth*.83,plaster[j%5]);
        part(-w*.17,-side*depth*.36,base+H+1.42,w*.48,1.5,.55,0x50616a);
      }else if(style===1){
        for(const a of [-1,1])part(a*w*.45,-side*(depth/2+.25),base+H*.52,.46,H+.4,.5,0xd1c5a8);
      }else if(style===2){
        for(const a of [-1,1])part(0,a*depth*.25,base+H+.7,w+.65,.22,depth*.55, a>0?0x685750:0x73625a,a*.24);
      }else if(style===3){
        for(let f=1;f<floors;f++)part(0,-side*(depth/2+.4),base+3.05*f+.23,w*.82,.39,1.1,0xb5afa0);
      }else{
        part(w*.38,-side*(depth/2+.45),base+H*.61,.75,H*.68,.85,0x7a534b);
      }
      for(let f=0;f<floors;f++){
        const back=side*(depth/2+.06);
        part(w*.17,back,base+f*3.05+1.7,w*.31,1.05,.14,0x617071);
        part(-w*.30,back,base+f*3.05+1.9,1.1,.65,.48,0x918d80);
      }
      const front=-side*(depth/2+.07);
      part(0,front,base+1.45,w-.5,2.6,.13,0x45555a);
      for(let a=-1;a<=1;a++)part(a*w*.27,front-side*.09,base+1.42,.12,2.6,.13,0xa09f92);
      for(let f=1;f<floors;f++)for(let a=-1;a<=1;a++){
        part(a*w*.30,front,base+f*3.05+1.42,w*.23,1.65,.13,0x516471);
        part(a*w*.30,front-side*.09,base+f*3.05+.56,w*.25,.13,.28,0xc5bdae);
      }
      part(0,front-side*.62,base+2.65,w*.96,.17,1.28,awnings[j%3],side*.11);
      const g=new T.PlaneGeometry(w*.83,.67),uv=g.attributes.uv,i=(j+(side+1)*2)%names.length;
      for(let n=0;n<uv.count;n++)uv.setY(n,(names.length-i-1+uv.getY(n))/names.length);
      const sign=new T.Mesh(g,signMaterial),[X,Z]=pt(0,front-side*.17);
      sign.position.set(X,base+3.2,Z);sign.rotation.y=yaw+(side>0?Math.PI:0);sign.updateMatrix();g.applyMatrix4(sign.matrix);signs.push(g);
      d+=w+1.4+(j%4===1?3:0);j++;
    }
  }
  }
  if(signs.length){
    const signMesh=new T.Mesh(mergeGeometries(signs),signMaterial);
    signMesh.name='School district shop signs';scene.add(signMesh);signs.forEach(g=>g.dispose());
  }
  // Accessible green verge and equipment shed at the spectator side of the field.
  const [fieldX,fieldZ]=[1160,-1173],grade=784.15;
  k.box(fieldX,grade,fieldZ,37,.28,5.3,0x8c9c70);
  k.box(fieldX,grade+1.65,fieldZ,19,3.2,4.6,0xa6997d);
  k.box(fieldX,grade+3.4,fieldZ,19.8,.28,5.1,0x767971);
  for(let i=-3;i<=3;i++)k.box(fieldX+i*2.5,grade+1.53,fieldZ+2.33,2.35,2.5,.12,0x858479);
  // Link the existing gate to the entrance court on the reoriented wing.
  k.box(1158,grade-.02,-1023,3.7,.14,21,0x9e998c);
  // Plant the spectator verge up to the walking surface, with open gates.
  k.box(1152,grade+.04,-1197,144,.16,8.5,0x859968);
  k.box(1152,grade+.15,-1192,144,.18,3.3,0xb6ae9c);
  const crowns=[];
  for(const [left,right] of [[1082,1116],[1123,1166],[1172,1223]]){
    const span=right-left,mid=(left+right)/2;
    k.box(mid,grade+.14,-1186,span,.27,5,0x88976b);
    k.box(mid,grade+.17,-1190,span,.20,2.7,0xa69982);
    for(let row=0;row<5;row++)k.box(mid,grade+.4+row*.42,-1184,span,.046,.05,0x677967);
    for(let x=left;x<=right;x+=2)k.box(x,grade+1.15,-1184,.065,2.25,.065,0x617263);
    for(let x=left+3;x<right-1;x+=8.3){

      crowns.push([x,grade+3.1,-1186,1.9,2.1],[x+1.55,grade+.75,-1187,1.25,.8]);
    }
  }
  const dummy=new T.Object3D();
  for(const kind of [1,2]){
    const group=crowns.filter((_,i)=>1+(i%3===0?1:0)===kind);
    const trees=miniatureTrees(kind,group.length);
    group.forEach(([x,y,z,w,h],i)=>{
      dummy.position.set(x,Math.max(grade+.18,y-h*1.48),z);
      dummy.scale.set(w*2.65,h*2.64,w*2.45);dummy.rotation.y=i*1.37;dummy.updateMatrix();
      trees.setMatrixAt(i,dummy.matrix);
    });
    trees.userData.planterHeight=grade+.275;trees.name='School field verge planting';scene.add(trees);
  }
  k.mesh(scene).name='School market storefronts';
}

// Scenery on the fixed flank of the rock ridge, clear of the animated portal.
export function ridgeWorks(scene,city){
  const ridge=city.getObjectByName('SM_School_Rock_Ridge');
  const ray=new T.Raycaster(),down=new T.Vector3(0,-1,0);
  const sites=[[982,-1477,27],[964,-1510,34]];
  for(const tree of [city.getObjectByName('SM_School_Ridge_Trees_0'),city.getObjectByName('SM_School_Ridge_Trees_1')].filter(o=>o?.isMesh)){
    const g=tree.geometry,p=g.attributes.position,ids=g.index,keep=[],v=new T.Vector3();
    // Cut the outline of the excavated ledge in the original tree batch.
    for(let i=0,n=ids?.count??p.count;i<n;i+=3){
      const a=ids?ids.getX(i):i;v.fromBufferAttribute(p,a).applyMatrix4(tree.matrixWorld);
      if(sites.some(([x,z,w])=>Math.abs(v.x-x)<w*.5+5 && Math.abs(v.z-z)<13))continue;
      keep.push(a,ids?ids.getX(i+1):i+1,ids?ids.getX(i+2):i+2);
    }
    g.setIndex(keep);
  }
  const k=kit();
  for(const [i,[x,z,width]] of sites.entries()){
    ray.set(new T.Vector3(x,1300,z),down);
    const hit=ray.intersectObject(ridge,false)[0];if(!hit)continue;
    const y=hit.point.y;
    k.box(x,y-2,z,width,13,15,0x888779);
    for(let n=-2;n<=2;n++)k.box(x+width*.5+.12,y-2,z+n*2.8,.49,10,.36,0xaca899);
    k.box(x,y+3,z,width+1.6,1.1,16.2,0xb0ada0);
    k.box(x+width*.5+.04,y+.9,z,.2,3.2,10.6,0x353b3a);
    for(let j=-2;j<=2;j++)k.box(x+width*.5+.18,y+.9,z+2*j,.35,3.2,.19,0x686b63);
    k.box(x+2,y+4.4,z-1,9,2.2,6,0x797d73);
    const wallX=x+width*.5+.24;
    for(const side of [-1,1]){
      k.box(wallX,y+.8,z+side*5.9,1.1,5.8,1.15,0xb3af9e);
      k.box(wallX,y+3.32,z+side*5.40,1.1,1.5,1.05,0xb3af9e,side*.56);
    }
    const canvas=document.createElement('canvas');canvas.width=192;canvas.height=128;
    const ctx=canvas.getContext('2d');ctx.fillStyle='#b3b0a2';ctx.fillRect(0,0,192,128);
    ctx.fillStyle='#90483f';ctx.font='bold 101px sans-serif';ctx.textAlign='center';ctx.fillText(String(27+i),96,102);
    const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;
    const plate=new T.Mesh(new T.PlaneGeometry(3.7,2.5),new T.MeshStandardMaterial({map:tex,roughness:.94}));
    plate.rotation.y=Math.PI/2;plate.position.set(wallX+.64,y-2.72,z+4.6);scene.add(plate);
  }
  k.mesh(scene).name='School wooded ridge galleries';
}
