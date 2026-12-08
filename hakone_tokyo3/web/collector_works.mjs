import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// Replace the paired service buildings beside each receiver on their original pads.
export function collectorWorks(city, collectors, grade){
  const pads=collectors.flatMap(({receiver:[x,,z]},i)=>[-1,1].map(sign=>({
    x:x+34*sign,z:z-35*sign,sign,i
  })));
  // The east service strip shares the same survey translation as the receivers.
  const [cx,,cz]=collectors[0].receiver;
  const shops=[];
  for(let row=0;row<11;row++)for(let col=0;col<2;col++){
    shops.push({x:cx+230+39*col,z:cz+53-row*28,row,col});
  }
  const footprints=[...pads.map(p=>({...p,w:6.4,d:6.9})),...shops.map(p=>({...p,w:13.4,d:10.4}))];
  const point=new T.Vector3();
  for(const material of [1,2,5,6,8]){
    const geometry=city.getObjectByName('SM_Lakeside_07_08_'+material)?.geometry;
    if(!geometry)continue;
    const mesh=city.getObjectByName('SM_Lakeside_07_08_'+material);
    const position=geometry.attributes.position,indices=geometry.index,keep=[];
    const count=indices?.count??position.count;
    for(let n=0;n<count;n+=3){
      const ids=[0,1,2].map(j=>indices?indices.getX(n+j):n+j);
      const inside=footprints.some(p=>ids.every(k=>{
        point.fromBufferAttribute(position,k).applyMatrix4(mesh.matrixWorld);
        return Math.abs(point.x-p.x)<p.w&&Math.abs(point.z-p.z)<p.d&&point.y>grade-.25;
      }));
      if(!inside)keep.push(...ids);
    }
    if(keep.length!==count)geometry.setIndex(keep);
  }
  const parts=[];
  for(const {x,z,sign,i} of pads){
    function put(g,a,b,c,color){
      g.translate(x+a,grade+b,z+c);
      const rgb=new Float32Array(g.attributes.position.count*3),tone=new T.Color(color);
      for(let k=0;k<rgb.length;k+=3)tone.toArray(rgb,k);
      g.setAttribute('color',new T.BufferAttribute(rgb,3));parts.push(g);
    }
    const box=(a,b,c,w,h,d,col)=>put(new T.BoxGeometry(w,h,d),a,b,c,col);
    const cyl=(a,b,c,r,h,col)=>put(new T.CylinderGeometry(r,r,h,20),a,b,c,col);
    const concrete=0x99968b,metal=0x627276,shadow=0x37464b,trim=0xaa8460;
    const h=sign>0?5:7+i%3;
    // Cast concrete service aprons follow the circular rim in individual pours.
    if(sign>0)for(let segment=0;segment<32;segment++){
      const start=segment*Math.PI/16;
      const g=new T.RingGeometry(32.1,45.2,4,1,start+.002,Math.PI/16-.004).rotateX(-Math.PI/2);
      put(g,-34,.16,35,segment%3===0?0x87867c:0x919087);
    }
    box(0,.11,0,18,.20,19,0x929187);
    box(0,.35,0,14,.7,16,concrete);
    box(0,h/2+.7,0,12,h,13,i%2?0x9a9c94:0xaba99e);
    box(0,h+.75,0,12.5,.35,13.6,metal);
    for(const end of [-1,1]){
      box(0,h*.54,end*6.54,9,h*.58,.16,shadow);
      for(let n=0;n<7;n++)box(0,h*.30+n*h*.073,end*6.69,9,.13,.29,metal);
    }
    for(const a of [-5.5,0,5.5])box(a,h/2+.65,6.8,.28,h,.4,concrete);
    if(sign>0){
      for(const a of [-3,3])for(const c of [-3,3]){
        cyl(a,h+1.12,c,2.25,.60,metal);cyl(a,h+1.45,c,1.97,.10,shadow);
        for(let j=0;j<4;j++)put(new T.BoxGeometry(3.3,.13,.19).rotateY(j*Math.PI/4),a,h+1.55,c,metal);
      }
    }else{
      for(const a of [-3.3,2.8]){
        cyl(a,h+2.4,1,1.55,3.3,metal);cyl(a,h+4.05,1,1.7,.27,trim);
        put(new T.CylinderGeometry(.38,.38,6.3,12).rotateX(Math.PI/2),a,h+1.58,-3,trim);
      }
      for(let c=-5;c<=5;c+=2.5)box(-5.9,h+1.42,c,.12,1.4,.12,metal);
      box(-5.9,h+2.1,0,.14,.14,10.3,metal);
    }
    // An elevated twin pipe run reaches the service apron of each circular court.
    for(const a of [0,1.1])put(new T.CylinderGeometry(.31,.31,7,12).rotateZ(Math.PI/2),sign*(-8.5),3.25+a*.75,2,metal);
    box(-10.9*sign,1.6,2,.45,3.2,.9,concrete);
  }
  for(const {x,z,row,col} of shops){
    function block(a,b,c,w,h,d,color){
      const g=new T.BoxGeometry(w,h,d).translate(x+a,grade+b,z+c);
      const rgb=new Float32Array(g.attributes.position.count*3),tone=new T.Color(color);
      for(let k=0;k<rgb.length;k+=3)tone.toArray(rgb,k);
      g.setAttribute('color',new T.BufferAttribute(rgb,3));parts.push(g);
    }
    const h=6+((row+2*col)%3)*2,steel=0x636c70,concrete=0xaba89c;
    block(0,.11,0,32,.21,27.9,0x858781);
    block(0,.35,0,28,.7,22,0x858781);
    block(0,h/2+.7,0,26,h,20,concrete);
    block(0,h+.9,0,26.5,.5,20.5,steel);
    for(const a of [-9,0,9]){
      block(a,h+1.67,0,5.7,1.25,15,0x48575c);
      block(a,h+2.35,0,6.2,.25,15.5,0x9ba9a9);
      block(a,3.05,10.04,6.6,4.7,.2,steel);
      for(let n=0;n<6;n++)block(a,1.3+n*.63,10.18,6.2,.10,.14,0x869494);
    }
    if((row+col)%4===0){
      block(-9,h+4,-5,5.6,6,6,concrete);
      block(-9,h+7.1,-5,6.1,.38,6.5,steel);
    }
    // Parallel utility mains bridge the intervening yards on concrete bents.
    for(const a of [9,10.3])block(a,h+1.15,0,.65,.65,20,0x997d67);
    if(row<10){
      for(const a of [9,10.3])block(a,4.7,-14,.62,.62,8.2,0x997d67);
      block(9.65,2.15,-14,.65,4.3,.65,concrete);
      block(9.65,4.36,-14,2.7,.34,.7,steel);
    }
  }
  const geometry=mergeGeometries(parts);parts.forEach(g=>g.dispose());
  const plant=new T.Mesh(geometry,new T.MeshStandardMaterial({vertexColors:true,roughness:.77,metalness:.18}));
  plant.name='Collector pump halls and heat exchangers';plant.castShadow=plant.receiveShadow=true;city.add(plant);
}
