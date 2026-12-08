import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';

let geometryLibrary;
export function applyDisplayMesh(mesh,name){
  geometryLibrary??=new GLTFLoader().loadAsync('/models/scenic-armor.glb')
    .then(({scene})=>new Map(scene.children.map(o=>[o.name,o.geometry])))
    .catch(error=>{console.warn('Scenic armor detail unavailable',error);return new Map()});
  return geometryLibrary.then(library=>{
    const geometry=library.get(name);
    if(geometry)mesh.geometry=geometry;
  });
}
