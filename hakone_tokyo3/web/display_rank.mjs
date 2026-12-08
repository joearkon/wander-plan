import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';

let library;
export function displayRank(parent,count){
  library??=new GLTFLoader().loadAsync('/models/display-rank.glb?v=2');
  const heading=new T.Matrix4();
  const draw=[],matrix=new T.Matrix4(),pivot=new T.Matrix4(),pitch=new T.Matrix4(),roll=new T.Matrix4();
  let last=[];
  const timers=new Float32Array(count);
  function apply(poses,tipsOnly=false){
    for(const {mesh,tip,offset} of draw){
      if(tipsOnly&&!tip)continue;
      mesh.count=poses.length;
      poses.forEach(({transform,tilt,yaw=0,slot},i)=>{
        matrix.copy(transform);
        if(tip)matrix.multiply(pivot.makeTranslation(0,7.39,1.19)).multiply(heading.makeRotationY(yaw)).multiply(pitch.makeRotationX(-tilt)).multiply(roll.makeRotationZ(4*Math.PI*T.MathUtils.smootherstep(timers[slot],0,2)));
        mesh.setMatrixAt(i,matrix.multiply(offset));
      });
      mesh.instanceMatrix.needsUpdate=true;
    }
  }
  function paint(poses){
    const raised=new Set(poses.filter(p=>p.raised).map(p=>p.slot));
    for(let i=0;i<count;i++)if(!raised.has(i))timers[i]=0;
    last=poses;apply(last);
  }
  function spin(dt){
    if(!dt)return;
    let changed=false;
    for(const p of last)if(p.raised&&timers[p.slot]<2){
      timers[p.slot]=Math.min(2,timers[p.slot]+dt);changed=true;
    }
    if(changed)apply(last,true);
  }
  const ready=library.then(({scene})=>{
    scene.updateMatrixWorld(true);
    for(const [name,tip] of [['Frame',false],['Tip',true]]){
      scene.getObjectByName(name).traverse(o=>{
        if(!o.isMesh)return;
        const mesh=new T.InstancedMesh(o.geometry,o.material,count);
        mesh.castShadow=mesh.receiveShadow=true;mesh.frustumCulled=false;mesh.count=0;
        parent.add(mesh);draw.push({mesh,tip,offset:o.matrixWorld.clone()});
      });
    }
    paint(last);
  });
  return {paint,ready,spin,get meshes(){return draw.map(part=>part.mesh);}};
}
