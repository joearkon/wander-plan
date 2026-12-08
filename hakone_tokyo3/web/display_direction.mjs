// Compass presets for the diorama. Map south is world +Z, east is +X.
export function displayBearing(cue){
 return cue==='south'?0:cue==='southeast'?Math.PI/4:null;
}

// Only registered display heads rotate. Their parent carries the deck or lift.
export function markDisplayHead(node,forward=0){
 node.userData.displayFacing={rest:node.rotation.y,forward};
 return node;
}

export function setDisplayDirection(scene,cue){
 const bearing=displayBearing(cue);
 scene.traverse(node=>{
  const mount=node.userData.displayFacing;
  if(!mount)return;
  let yaw=mount.rest;
  if(bearing!==null){
   node.parent.updateWorldMatrix(true,false);
   const e=node.parent.matrixWorld.elements;
   yaw=bearing-Math.atan2(e[8],e[10])-mount.forward;
  }
  node.rotation.y=yaw;
 });
}
