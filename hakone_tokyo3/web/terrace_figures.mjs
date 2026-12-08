import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// Local -X faces the valley. Profiles are measured in metres from the deck.
export function terraceFigure(misato) {
  const pieces = [];
  const skin = '#e8b19a', hair = misato ? '#382951' : '#28202a';
  const red = '#b83440', shirt = '#e7ecea', navy = '#293447', black = '#292832';
  function add(geometry, color) {
    geometry.deleteAttribute('uv');
    const rgb = new T.Color(color);
    const colors = new Float32Array(geometry.attributes.position.count * 3);
    for (let i = 0; i < colors.length; i += 3) rgb.toArray(colors, i);
    geometry.setAttribute('color', new T.BufferAttribute(colors, 3));
    pieces.push(geometry);
  }
  function oval(x,y,z,rx,ry,rz,color,tilt=0) {
    const geo = new T.SphereGeometry(1,12,8);
    geo.scale(rx,ry,rz).rotateX(tilt).translate(x,y,z);
    add(geo,color);
  }
  function link(a,b,r0,r1,color) {
    const start = new T.Vector3(...a), end = new T.Vector3(...b);
    const axis = end.clone().sub(start);
    const geo = new T.CylinderGeometry(r1,r0,axis.length(),10);
    geo.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),axis.normalize()));
    const mid=start.lerp(end,.5);geo.translate(mid.x,mid.y,mid.z);add(geo,color);
  }
  function body(y,h,bottom,top,depth,color) {
    const geo = new T.CylinderGeometry(top,bottom,h,14);
    geo.scale(depth,1,1).translate(0,y,0);add(geo,color);
  }
  for(const side of [-1,1]){
    const z=side*.10, step=side*(misato?.028:.046);
    oval(step-.05,.061,z,.141,.063,.065,black);
    link([step,.09,z],[step*.55,.48,z],[.052,.067][+!misato],.079,misato?black:navy);
    link([step*.55,.48,z],[0,.86,z],.078,.098,misato?black:navy);
    const shoulder=[0,1.33,side*.19], elbow=[-.02,1.08,side*.226];
    link(shoulder,elbow,.09,.065,misato?red:shirt);
    link(elbow,[-.095,.91,side*.209],.061,.042,misato?red:skin);
    oval(-.096,.885,side*.209,.045,.062,.04,skin);
  }
  body(1.09,.44,.16,.215,.71,misato?red:shirt);
  if(misato){
    body(.855,.20,.205,.153,.70,black);
    body(.97,.065,.164,.16,.75,'#79303b');
    body(1.325,.07,.198,.155,.76,black);
  } else {
    body(.874,.045,.164,.166,.72,black);
    body(1.31,.07,.208,.126,.74,shirt);
  }
  oval(0,1.42,0,.072,.101,.066,skin);
  oval(-.013,1.54,0,.113,.151,.11,skin);
  oval(.013,1.606,0,.124,.112,.122,hair);
  if(misato){
    oval(.085,1.454,0,.086,.212,.126,hair);
    for(const side of [-1,1]) oval(.061,1.414,side*.082,.066,.181,.061,hair,-side*.17);
  } else {
    oval(.084,1.535,0,.059,.10,.105,hair);
    for(const side of [-1,1]) oval(-.038,1.588,side*.084,.072,.076,.049,hair,side*.25);
  }
  const geometry=mergeGeometries(pieces);
  pieces.forEach(piece=>piece.dispose());
  const mesh=new T.Mesh(geometry,new T.MeshStandardMaterial({vertexColors:true,roughness:.84}));
  mesh.name=misato?'葛城美里':'碇真嗣';
  mesh.castShadow=mesh.receiveShadow=true;
  mesh.scale.setScalar(misato?1:.926);
  mesh.rotation.y=misato?-.12:.12;
  mesh.position.set(misato?2192.9:2193.25,1116.02,misato?320:321.15);
  return mesh;
}
