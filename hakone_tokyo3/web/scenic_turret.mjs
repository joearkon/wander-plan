import {weatherPaint} from './equipment_patina.mjs?v=baked1';
import {markDisplayHead} from './display_direction.mjs';
import {applyDisplayMesh} from './display_mesh.mjs';
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

let geometry;
const enamel=new T.MeshStandardMaterial({vertexColors:true,roughness:.66,metalness:.29});

// Fine cast-metal grain fades out when individual grains become subpixel.
enamel.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 castingPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ncastingPoint=position;');
  shader.fragmentShader='varying vec3 castingPoint;\n'+shader.fragmentShader.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
    vec3 cell=castingPoint*18.;
    float detail=1.-smoothstep(.35,1.5,length(fwidth(cell)));
    float grain=fract(sin(dot(floor(cell),vec3(17.13,71.39,29.31)))*4375.83)-.5;
    roughnessFactor+=.14*grain*detail;
    diffuseColor.rgb*=1.+.055*grain*detail;`);
};

// Shared display miniature. Local forward is -Z and the origin is the deck surface.
function makeCasting(){
  const parts=[];
  function add(shape,color,x,y,z){
    const g=shape.index?shape.toNonIndexed():shape;
    g.deleteAttribute('uv');g.translate(x,y,z);
    const tint=new T.Color(color),colors=[];
    for(let i=0;i<g.attributes.position.count;i++)colors.push(tint.r,tint.g,tint.b);
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3));parts.push(g);
  }
  add(new T.CylinderGeometry(3.5,3.8,.68,20),0x61645e,0,.34,0);
  add(new T.CylinderGeometry(3.69,3.72,.14,32),0x404747,0,.52,0);
  for(let i=0;i<24;i++){
    const a=i*Math.PI/12;
    add(new T.CylinderGeometry(.094,.094,.10,6),0x89908c,3.60*Math.sin(a),.62,3.60*Math.cos(a));
  }
  const body=new T.CylinderGeometry(1,1,1,8);
  const pos=body.attributes.position;
  for(let i=0;i<pos.count;i++){
    const upper=pos.getY(i)>0,k=upper?.78:1;
    pos.setXYZ(i,pos.getX(i)*4.4*k,upper?3.1:.62,pos.getZ(i)*3.9*k+(upper?.24:0));
  }
  const shell=body.toNonIndexed();shell.computeVertexNormals();body.dispose();add(shell,0x606762,0,0,0);
  // Raised access covers and recessed vent slats break up the roof silhouette.
  for(const x of [-1.38,1.38]){
    add(new T.BoxGeometry(1.45,.09,1.8),0x414948,x,3.15,.43);
    add(new T.BoxGeometry(1.32,.10,1.66),0x78807a,x,3.22,.43);
    for(const z of [-.14,1.0])add(new T.BoxGeometry(.38,.10,.13),0x4d5452,x-.48,3.29,z);
  }
  add(new T.BoxGeometry(2.32,.09,.85),0x353e40,0,3.15,2.15);
  for(let i=0;i<9;i++)add(new T.BoxGeometry(.10,.12,.77),0x79817c,(i-4)*.25,3.23,2.15);
  for(const x of [-2,0,2]){
    const ringProfile=[[0,0],[.58,0],[.58,1.8],[.44,2.05],[.44,2.75],[.52,2.76],[.52,2.99],[.43,3.02],[.35,9.65],[.37,9.67],[.37,9.81],[.35,9.84],[.33,11.5],[.33,11.85],[.21,11.85],[.21,11.42],[0,11.42]];
    const tube=new T.LatheGeometry(ringProfile.map(([r,y])=>new T.Vector2(r,y)),16);
    tube.rotateX(-Math.PI/2+.12);add(tube,0x41494b,x,1.66,-2.36);
  }
  const casting=mergeGeometries(parts);parts.forEach(g=>g.dispose());return casting;
}
export function scenicTurret(parent,position,yaw){
  weatherPaint(enamel);geometry??=makeCasting();
  const mesh=new T.Mesh(geometry,enamel);mesh.name='Triple naval turret miniature';
  applyDisplayMesh(mesh,'Turret');mesh.position.copy(position);mesh.rotation.y=yaw;mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);markDisplayHead(mesh,Math.PI);
}
