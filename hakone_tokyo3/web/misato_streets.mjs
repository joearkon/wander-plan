import * as T from 'three';

// Tie points are on the existing streets in urban_edge.py (north is -Z).
// The two gallery-block side streets already meet the north frontage at Z=32.
const alignments=[
  [[1234,32],[1234,64],[1234,110],[1234,146.85]],
  // Follow the row of shops, then meet OSM way 130424499 at its mapped bend.
  [[1337,32],[1343,22],[1353,19.36],[1366,21.5],[1378.1,26],[1392,24.5],[1449,27.52],
    [1463,32],[1473,44],[1475,60],[1471.4,86]],
  [[1172,83],[1180,84],[1184,93],[1186,105],[1192,113],[1203,117]],
  // The estate shop apron joins its existing north cross street at both ends.
  [[1471,-402],[1476,-393],[1484,-385.4],[1500,-385.1],[1529,-385.1],[1541,-391],[1546,-402]],
  // Extend the street under the pedestrian bridge along the west edge of Area 06.
  [[1241,-511],[1249,-509],[1251,-499],[1247,-482],[1244,-457],[1246,-430],[1253,-414],[1264,-402]],
  [[1242,-402],[1330,-402],[1431,-402],[1546,-402]],
  [[1242,-603],[1322,-603],[1392,-603],[1540,-603]],
];
const routes=alignments.map(points=>{
  const path=new T.CatmullRomCurve3(points.map(([x,z])=>new T.Vector3(x,0,z)));
  const length=path.getLength(),steps=Math.ceil(length/1.8);
  return path.getSpacedPoints(steps);
});

export function misatoStreetLot(x,z,r){
  if(x<1150||x>1565||z< -535||z>170)return false;
  return routes.some(route=>route.some(p=>Math.hypot(x-p.x,z-p.z)<r+5.2));
}

export function misatoStreets(scene,ground){
  const positions=[],colors=[];
  const asphalt=new T.Color(0x3c4145),pavement=new T.Color(0xa8a69b),paint=new T.Color(0xdad6c5);
  for(const [index,points] of routes.entries()){
    const half=index===2||index===3?2.8:index===4?4.4:3.65;
    const sections=points.map((p,i)=>{
      const d=points[Math.min(points.length-1,i+1)].clone().sub(points[Math.max(0,i-1)]).normalize();
      return (offset,level)=>{
        const x=p.x+d.z*offset,z=p.z-d.x*offset;
        return [x,ground(x,z)+level,z];
      };
    });
    for(let i=1;i<sections.length;i++){
      function strip(left,right,level,tint){
        const a=sections[i-1](left,level),b=sections[i-1](right,level);
        const c=sections[i](right,level),d=sections[i](left,level);
        for(const tri of [[a,d,b],[b,d,c]]){
          const [p,q,r]=tri;
          if((q[2]-p[2])*(r[0]-p[0])<(q[0]-p[0])*(r[2]-p[2]))tri.reverse();
          for(const v of tri){positions.push(...v);colors.push(tint.r,tint.g,tint.b);}
        }
      }
      strip(-half,half,.79,asphalt);
      const p=points[i];
      // Open the pavements at each tie-in and the existing street crossing.
      const sideEntries=index===5?[1264,1368,1381,1431,1471]:index===6?[1322,1392]:[];
      const onJunction=i<4||i>sections.length-5||sideEntries.some(x=>Math.abs(p.x-x)<4.5)||
        (index===1&&(Math.hypot(p.x-1403,p.z-24)<7||Math.hypot(p.x-1378.1,p.z-27.4)<6))||
        (index===0&&Math.abs(p.z-120)<5);
      if(onJunction)continue;
      strip(-half-1.2,-half,.90,pavement);strip(half,half+1.2,.90,pavement);
      if(index===1&&i%6<3)strip(-.07,.07,.82,paint);
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.computeVertexNormals();
  const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,roughness:.98,side:T.DoubleSide}));
  mesh.name='Misato_Station_Residential_Streets';mesh.receiveShadow=true;scene.add(mesh);
}
