import * as T from 'three';

const bays=[0,1,4,5,7,9,12,14].map(i=>371.5-3*i);
export function trimParkCars(g){
 const p=g.attributes.position,keep=[];
 for(let i=0;i<p.count;i+=3){
  const x=(p.getX(i)+p.getX(i+1)+p.getX(i+2))/3;
  const y=(p.getY(i)+p.getY(i+1)+p.getY(i+2))/3;
  const z=(p.getZ(i)+p.getZ(i+1)+p.getZ(i+2))/3;
  if(Math.abs(x-2267)<2.23&&y>=1116.14&&y<1118&&bays.some(b=>Math.abs(z-b)<.98))continue;
  keep.push(i,i+1,i+2);
 }
 if(keep.length===p.count)return;
 // Callers operate on flat triangle streams after this step.
 g.setIndex(keep);const copy=g.toNonIndexed();g.copy(copy);copy.dispose();
}
export function parkFleet(scene,traffic){
 const paint=new T.MeshStandardMaterial({vertexColors:true,roughness:.52});
 bays.forEach((z,i)=>{
  const car=new T.Mesh(traffic.getObjectByName('Traffic'+(i%7)).geometry,paint);
  car.rotation.y=(i%3===1?-1:1)*Math.PI/2;car.position.set(2267,1116.16,z);scene.add(car);
 });
}
