import {ridgePlantClearance} from './ridge_layout.mjs';
import * as T from 'three';


const hash=n=>{const v=Math.sin(n)*43758.5453;return v-Math.floor(v);};
const forms=[];
export async function loadWoodland(loader){
 const [{scene},yard]=await Promise.all([loader.loadAsync('/models/shared-woodland.glb'),loader.loadAsync('/models/yard-canopies.glb')]);
 forms[3]=yard.scene.getObjectByName('YardZelkova').geometry;
 forms[4]=yard.scene.getObjectByName('YardHornbeam').geometry;
 for(const [kind,name] of ['Cedar','Oak','Birch'].entries()){
  forms[kind]=scene.getObjectByName('Shared'+name).geometry;
 }
}

// Recover the planted footprint of each connected baked crown, after road and lot clearances.
export function rebuildWoodland(scene,g){
 const p=g.attributes.position,parent=new Int32Array(p.count/3),seen=new Map();
 function root(i){while(parent[i]!==i){parent[i]=parent[parent[i]];i=parent[i];}return i;}
 for(let i=0;i<p.count;i+=3){
  const n=i/3;parent[n]=n;
  for(let j=i;j<i+3;j++){
   const key=p.getX(j)+','+p.getY(j)+','+p.getZ(j),old=seen.get(key);
   if(old===undefined)seen.set(key,n);else parent[root(n)]=root(old);
  }
 }
 const bounds=new Map(),v=new T.Vector3();
 for(let i=0;i<p.count;i+=3){
  const key=root(i/3);if(!bounds.has(key))bounds.set(key,new T.Box3());
  const b=bounds.get(key);for(let j=i;j<i+3;j++)b.expandByPoint(v.fromBufferAttribute(p,j));
 }
 plantBounds(scene,bounds.values());
}
export function plantBakedWoodland(scene,data){
 const boxes=[];
 for(let i=0;i<data.length;i+=6){
  boxes.push(new T.Box3(new T.Vector3().fromArray(data,i),new T.Vector3().fromArray(data,i+3)));
 }
 plantBounds(scene,boxes);
}
export function woodlandForm(kind){return forms[kind];}
export function miniatureTrees(kind,count){return new T.InstancedMesh(forms[kind],parkLeafMaterial,count);}
function plantBounds(scene,boxes){
 const bins=new Map(),pose=new T.Object3D();
 for(const b of boxes){
  const x=(b.min.x+b.max.x)/2,z=(b.min.z+b.max.z)/2,h=b.max.y-b.min.y;
  if(h<1)continue;
  const patch=Math.sin(x/33+z/48)+.76*Math.cos(z/29-x/58);
  const seed=x*.51+z*.87,t=hash(seed),edge=patch<-.83;

  let kind=patch+.9*(t-.5)>.76?0:t>.48?1:2;
  const scale=edge?.68+.22*t:.9+.22*t;
  pose.position.set(x,b.min.y,z);pose.rotation.y=6.28*hash(seed+8);
  const school=x>780&&x<1500&&z> -1650&&z< -980;
  if(school&&Math.abs(x-960)<32&&z> -1425&&z< -1300)continue;
  const inPark=school||(x>1750&&x<2770&&z> -212&&z<960)||(x>1090&&x<1610&&z> -315&&z<215);
  if(inPark&&kind===0&&t>.18)kind=1;
  const width=(b.max.x-b.min.x)*1.45,depth=(b.max.z-b.min.z)*1.45;
  const height=inPark?Math.min(11,h):h;
  pose.scale.set((inPark?height:width)*scale,height*scale,(inPark?height:depth)*scale);pose.updateMatrix();
  if(x>515&&x<965&&z>530&&z<955){
   kind=t>.53?3:4;
   const size=Math.min(12,Math.max(4.5,h))*scale;
   pose.scale.setScalar(size);pose.updateMatrix();
  }
  const key=[Math.floor(x/320),Math.floor(z/320),kind,inPark].join(',');
  if(!bins.has(key))bins.set(key,{kind,park:inPark,poses:[]});bins.get(key).poses.push(pose.matrix.clone());
 }
 mountWoodland(scene,bins);
}
// Seat each planting against the triangles after all district transforms.
export function seatWoodland(scene,makeSurface){
 scene.updateMatrixWorld(true);
 const soils=[],trees=[],models=new Set(forms);
 scene.traverse(o=>{
  if(o.userData.plantSoil)soils.push(o.geometry.clone().applyMatrix4(o.matrixWorld));
  if(o.isInstancedMesh&&(models.has(o.geometry)||o.userData.groundPlanting))trees.push(o);
 });
 const height=makeSurface(soils,null),matrix=new T.Matrix4(),point=new T.Vector3();
 // Other districts also scatter shared trees in world space. Partition those
 // batches once so all plantings in the construction shot use the same kit.
 const local=[[],[]],world=new T.Matrix4();
 for(const tree of trees){
  if(!forms.slice(0,3).includes(tree.geometry))continue;
  let kept=0;
  for(let i=0;i<tree.count;i++){
   tree.getMatrixAt(i,matrix);world.multiplyMatrices(tree.matrixWorld,matrix);
   const e=world.elements,x=e[12],z=e[14];
   if(x>515&&x<965&&z>530&&z<955){
    const h=Math.min(12,Math.hypot(e[4],e[5],e[6]));
    const pose=new T.Object3D();pose.position.set(x,e[13],z);
    pose.scale.setScalar(h);pose.rotation.y=Math.atan2(e[8],e[10]);pose.updateMatrix();
    local[hash(x*.51+z*.87)>.53?0:1].push(pose.matrix);
   }else{
    if(i!==kept)tree.setMatrixAt(kept,matrix);
    kept++;
   }
  }
  if(kept!==tree.count){tree.count=kept;tree.instanceMatrix.needsUpdate=true;}
 }
 for(const [variant,poses] of local.entries()){
  if(!poses.length)continue;
  const mesh=miniatureTrees(variant+3,poses.length);
  poses.forEach((m,i)=>mesh.setMatrixAt(i,m));
  mesh.receiveShadow=true;scene.add(mesh);trees.push(mesh);
 }
 const handled=new Set();
 for(const tree of trees){
  if(!handled.has(tree.instanceMatrix)){
   handled.add(tree.instanceMatrix);
   const inverse=tree.matrixWorld.clone().invert();
   for(let i=0;i<tree.count;i++){
    tree.getMatrixAt(i,matrix);
    point.setFromMatrixPosition(matrix).applyMatrix4(tree.matrixWorld);
    const y=tree.userData.planterHeight??height(point.x,point.z);
    if(y===undefined)continue;
    // Bury the downhill side of the root flare on steep ground.
    const radius=.13*Math.max(Math.hypot(matrix.elements[0],matrix.elements[2]),Math.hypot(matrix.elements[8],matrix.elements[10]));
    let foot=y;
    if(tree.userData.planterHeight===undefined)for(const [dx,dz] of [[radius,0],[-radius,0],[0,radius],[0,-radius]]){
     foot=Math.min(foot,height(point.x+dx,point.z+dz)??y);
    }
    point.y=Math.max(y-radius*1.5,foot)-.09;
    matrix.setPosition(point.applyMatrix4(inverse));
    tree.setMatrixAt(i,matrix);
   }
   tree.instanceMatrix.needsUpdate=true;
  }
  tree.computeBoundingSphere();
 }
 soils.forEach(g=>g.dispose());
 return height;
}

export function mountWoodland(scene,bins){
 for(const {kind,poses:planted} of bins.values()){
  const poses=planted.filter(({elements:e})=>{
   const radius=.65*Math.max(Math.hypot(e[0],e[2]),Math.hypot(e[8],e[10]));
   return ridgePlantClearance(e[12],e[14])>radius+1;
  });
  if(!poses.length)continue;
  const mesh=miniatureTrees(kind,poses.length);
  poses.forEach((m,i)=>mesh.setMatrixAt(i,m));mesh.name='Mixed hillside woodland';
  mesh.receiveShadow=true;mesh.computeBoundingSphere();scene.add(mesh);
 }
}
const parkLeafMaterial=new T.MeshStandardMaterial({vertexColors:true,roughness:1,side:T.DoubleSide});
