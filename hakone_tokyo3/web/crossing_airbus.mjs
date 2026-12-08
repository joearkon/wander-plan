import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// A320-200 with Sharklets. Metres, nose along +Z.
export function crossingAirbus(){
 const parts=[],white=0xe6e9ea,belly=0xafbcc4,blue=0x245276,glass=0x243e50;
 function add(g,color){
  if(g.index)g=g.toNonIndexed();
  g.deleteAttribute('uv');
  const c=new T.Color(color),v=new Float32Array(g.attributes.position.count*3);
  for(let i=0;i<v.length;i+=3)c.toArray(v,i);
  g.setAttribute('color',new T.BufferAttribute(v,3));parts.push(g);
 }
 function hull(profile,color){
  const g=new T.LatheGeometry(profile.map(([z,r])=>new T.Vector2(r,z)),40);
  return g.rotateX(Math.PI/2);
 }
 const body=hull([[-18.78,.04],[-17,.52],[-13,1.3],[-9,1.91],[-6,1.975],[11.3,1.975],[14,1.84],[16.2,1.55],[18.15,.82],[18.79,.03]]);
 const p=body.attributes.position;
 for(let i=0;i<p.count;i++){
  const z=p.getZ(i);p.setY(i,p.getY(i)+Math.max(0,-9-z)*.075-Math.max(0,z-14)*.11);
 }
 body.computeVertexNormals();add(body,white);
 function panel(points,width,color){
  const shape=new T.Shape(points.map(([x,z])=>new T.Vector2(x,-z)));
  return new T.ExtrudeGeometry(shape,{depth:width,bevelEnabled:false}).rotateX(-Math.PI/2);
 }
 for(const side of [-1,1]){
  function foil(points,y,h,tint){add(panel(points.map(([x,z])=>[side*x,z]),h).translate(0,y,0),tint);}
  foil([[1.4,4],[7.8,1.2],[17.7,-4.3],[17.7,-5.65],[7.8,-3],[1.4,-3.7]],-.85,.32,belly);
  foil([[.6,-11],[6.1,-14.75],[6.1,-15.85],[.6,-14.7]],.45,.17,belly);
  const tip=new T.BoxGeometry(.14,2.05,1.16).rotateZ(-side*.19).translate(side*17.7,.42,-5.05);
  add(tip,blue);
  add(new T.BoxGeometry(.37,1.1,2.8).translate(side*5.95,-1.1,1.65),belly);
  add(hull([[-2,.72],[-1.35,.96],[1.5,1.18],[2.02,1.08],[2.04,.91]],white).translate(side*5.95,-2.25,2.2),white);
  add(new T.CircleGeometry(.92,32).translate(side*5.95,-2.25,4.18),glass);
  add(new T.CircleGeometry(.72,24).rotateY(Math.PI).translate(side*5.95,-2.25,.19),glass);
  for(let j=0;j<33;j++){
   const z=-10.4+j*.68,r=z< -9?1.82:1.95;
   add(new T.SphereGeometry(1,8,6).scale(.08,.155,.125).translate(side*r,.48,z),glass);
  }
  add(new T.SphereGeometry(1,16,10).scale(.14,.40,1.24).rotateY(-side*.25).translate(side*1.37,.84,15.4),glass);
 }
 const fin=new T.Shape([[-12,.9],[-16.25,7.7],[-18.1,7.7],[-17.5,.65]].map(([z,y])=>new T.Vector2(-z,y)));
 add(new T.ExtrudeGeometry(fin,{depth:.24,bevelEnabled:false}).rotateY(Math.PI/2).translate(-.12,0,0),blue);
 const plane=new T.Mesh(mergeGeometries(parts),new T.MeshStandardMaterial({vertexColors:true,roughness:.58,metalness:.09,side:T.DoubleSide}));
 parts.forEach(g=>g.dispose());plane.name='Airbus A320-200 · sunrise crossing';return plane;
}
