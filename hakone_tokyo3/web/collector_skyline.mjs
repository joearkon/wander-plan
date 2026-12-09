import {serviceMarks} from './service_marks.mjs?v=serial1';
import * as T from 'three';

// Parcels along the landward edges of the collector district (world metres).
// The north blocks step down toward the mirrors; the west blocks frame the close shot.
const parcels = [
  [-2240,1110,40,31,117],[-2190,1035,33,46,89],[-2270,961,39,37,148],
  [-2150,943,30,39,72],[-2218,873,53,33,122],[-2280,788,31,42,176],
  [-2128,800,42,29,102],[-2050,766,40,36,139],[-1977,790,32,39,84],
  [-1904,740,50,31,156],[-1850,792,32,34,96],[-1766,749,39,41,123],
  [-1690,807,32,30,74],[-1603,734,48,37,139],[-1512,767,31,36,98],
  [-2198,678,37,32,167],[-2090,635,45,36,142],[-1995,671,34,34,182],
  [-1830,640,41,38,148],[-1675,651,33,47,119]
];

export function collectorSkyline(scene,ground,kit,collectors){
  const park=new T.Group(); park.name='Collector industrial park';
  const box=new T.BoxGeometry(), cylinder=new T.CylinderGeometry(1,1,1,16);
  const finish=color=>new T.MeshStandardMaterial({color,roughness:.87});
  const concrete=finish(0x979a94), zinc=finish(0x849098), dark=finish(0x515d63);
  const steel=finish(0xb9c0bd), shutter=finish(0x556872), caution=finish(0xc8ae71);
  const batches=new Map(), temp=new T.Object3D();
  function add(geo,mat,matrix){
    if(!batches.has(mat))batches.set(mat,new Map());
    const geometries=batches.get(mat);
    if(!geometries.has(geo))geometries.set(geo,[]);
    geometries.get(geo).push(matrix.clone());
  }
  function part(geo,mat,x,y,z,w,h,d){
    temp.position.set(x,y,z);temp.scale.set(w,h,d);temp.updateMatrix();
    add(geo,mat,temp.matrix);
  }
  function shop(x,y,z,w,d,h){
    part(box,zinc,x,y+h/2,z,w,h,d);
    part(box,dark,x,y+h,z,w+1,1,d+1);
    for(let i=-1;i<=1;i++){
      part(box,shutter,x+i*w*.30,y+3,z+d*.5+.12,w*.19,6,.24);
      part(box,steel,x+i*w*.30,y+h+1.25,z,w*.16,2,d*.65);
    }
    part(box,concrete,x,y+.20,z+d*.61,w,.4,d*.22);
  }

  // Use the same Blender meshes and glazed/ceramic finishes as the central west district.
  kit.updateMatrixWorld(true);
  const models=kit.children.map(model=>({model,bounds:new T.Box3().setFromObject(model)}));
  const types=[3,-1,0,-1,2,5,-1,4,-1,1,-1,3,-1,2,-1,6,0,5,4,6];
  parcels.forEach(([x,z,w,d,h],i)=>{
    const corners=[-1,1].flatMap(a=>[-1,1].map(b=>ground(x+a*w*.57,z+b*d*.57)));
    const y=Math.max(...corners)+.5,low=Math.min(...corners)-1;
    part(box,concrete,x,(low+y)/2,z,w*1.14,y-low,d*1.14);
    const type=types[i];
    if(type<0){
      shop(x,y,z,w,d*.75,14+i%4*3);
      const sx=x+w*.34,sz=z-d*.36;
      part(cylinder,steel,sx,y+13,sz,3.2,26,3.2);
      part(cylinder,dark,sx,y+24,sz,3.45,1.6,3.45);
      return;
    }
    const {model,bounds}=models[type],dims=bounds.getSize(new T.Vector3());
    const center=bounds.getCenter(new T.Vector3());
    const fit=new T.Matrix4().makeTranslation(x,y,z)
      .multiply(new T.Matrix4().makeRotationY(i%4===0?Math.PI:0))
      .multiply(new T.Matrix4().makeScale(w/dims.x,h/dims.y,d/dims.z))
      .multiply(new T.Matrix4().makeTranslation(-center.x,-bounds.min.y,-center.z));
    model.traverse(o=>{if(o.isMesh)add(o.geometry,o.material,fit.clone().multiply(o.matrixWorld));});
  });
  // Service streets meet the district's existing north gate. Sample both shoulders
  // independently to keep the carriageway and curb lines attached on sloped ground.
  const surface=[], colors=[];
  function strip(ax,az,bx,bz,offset,width,lift,color){
    const dx=bx-ax,dz=bz-az,len=Math.hypot(dx,dz),nx=-dz/len,nz=dx/len;
    const steps=Math.ceil(len/10),shade=new T.Color(color);
    for(let i=0;i<steps;i++)for(const [j,k] of [[0,-1],[0,1],[1,-1],[1,-1],[0,1],[1,1]]){
      const t=(i+j)/steps,s=offset+k*width/2,x=ax+t*dx+s*nx,z=az+t*dz+s*nz;
      surface.push(x,ground(x,z)+lift,z);colors.push(shade.r,shade.g,shade.b);
    }
  }
  function street(ax,az,bx,bz){
    strip(ax,az,bx,bz,0,10,.55,0x53585b);
    for(const side of [-1,1])strip(ax,az,bx,bz,side*4.65,.24,.75,0xb3b4a8);
  }
  street(-2318,715,-1465,715);street(-2320,838,-1465,838);
  street(-2318,715,-2318,1115);street(-1953,715,-1953,831);
  street(-1726,715,-1726,838);street(-1465,715,-1465,838);
  // Meet the surviving OSM approach ribbons before their clipped ends.
  // Lead traffic through the gaps between the factory plots to the existing gates.
  function approach(points){
    for(let i=1;i<points.length;i++){
      const [ax,az]=points[i-1],[bx,bz]=points[i];
      const length=Math.hypot(bx-ax,bz-az),dx=(bx-ax)/length,dz=(bz-az)/length;
      strip(ax-dx,az-dz,bx+dx,bz+dz,0,8,.69,0x53585b);
    }
  }
  approach([[-2202,1147],[-2208,1137],[-2221,1134],[-2306,1134],[-2318,1126],[-2318,1114]]);
  approach([[-1832,593],[-1840,601],[-1856,608],[-1938,608],[-1953,618],[-1953,716]]);
  approach([[-2318,993],[-2204,993],[-2146,995],[-2118,1010],[-2080,1020],[-2056,1020]]);
  parcels.forEach(([x,z,w,d],i)=>{
    // Paved service courts surround the foundations; wider loading aprons sit in front of the workshops.
    const apron=types[i]<0?14:7;
    for(let lane=-2;lane<=2;lane++){
      const span=(w+15)/5;
      strip(x+lane*span,z-d*.56-4,x+lane*span,z+d*.56+apron,0,span,.32,types[i]<0?0xa6a9a2:0x989d96);
    }
    if(types[i]<0){
      for(let bay=-1;bay<=1;bay++){
        const line=x+bay*w*.29;
        strip(line,z+d*.56+2,line,z+d*.56+11,0,.42,.49,0xd1c59b);
      }
    }
    const to=z>880?-2318:null;
    if(to!==null)street(to,z,x-w*.55,z);
    else {const end=Math.abs(z-715)<Math.abs(z-838)?715:838;
      street(x,z+Math.sign(end-z)*d*.56,x,end);}
    if(types[i]<0){
      const gx=x+w*.44,gz=z+d*.5,gy=ground(gx,gz);
      part(cylinder,caution,gx,gy+1.25,gz,.55,2.5,.55);
    }
  });
  const road=new T.BufferGeometry();road.setAttribute('position',new T.Float32BufferAttribute(surface,3));
  road.setAttribute('color',new T.Float32BufferAttribute(colors,3));road.computeVertexNormals();
  const pavement=new T.Mesh(road,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:1}));
  pavement.receiveShadow=true;park.add(pavement);
  for(const [mat,geometries] of batches)for(const [geo,matrices] of geometries){
    const mesh=new T.InstancedMesh(geo,mat,matrices.length);
    matrices.forEach((m,i)=>mesh.setMatrixAt(i,m));mesh.castShadow=true;mesh.receiveShadow=true;park.add(mesh);
  }
  scene.add(park);
  serviceMarks(scene,ground,collectors,parcels.filter((_,i)=>types[i]<0));
}
