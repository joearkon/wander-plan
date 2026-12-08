import * as T from 'three';
// These are closed scenic placeholders. Keep both leaves independent of city lift batching.
export function markPlots(city,sites){
 for(const p of sites){
  const c=document.createElement('canvas');c.width=512;c.height=512;
  const a=c.getContext('2d');a.fillStyle='#243547';a.textAlign='center';
  a.font='bold 108px Arial';a.fillText('EVA',256,242);
  a.font='bold 46px Arial';a.fillText(p.id==='S'?'SCHOOL':'CENTRAL',256,316);
  a.fillStyle='#923b2e';for(const y of [103,366])a.fillRect(97,y,318,11);
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  const paint=new T.MeshStandardMaterial({map:tex,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
  for(const side of [-1,1]){
   const lid=city.getObjectByName('SM_Eva_'+p.id+'_Cover_'+(side<0?'L':'R'));
   if(!lid)throw Error('Missing EVA plot cover '+p.id);
   lid.material=lid.material.clone();lid.material.color.set('#b0bab8');
   const g=new T.PlaneGeometry(19.89,40);
   for(let i=0;i<g.attributes.uv.count;i++)g.attributes.uv.setX(i,g.attributes.uv.getX(i)*.5+(side>0?.5:0));
   g.rotateX(-Math.PI/2);g.rotateY(p.angle);
   const mark=new T.Mesh(g,paint);
   mark.position.set(p.x+side*10*Math.cos(p.angle),p.y+.274,p.z-side*10*Math.sin(p.angle));
   if(p.id==='S'){
    g.rotateX(Math.PI/2);g.scale(.95,1,1);
    mark.position.set(p.x+side*9.5,p.y+36,-1416.67);
    lid.material.color.set('#828b85');
   }
   lid.attach(mark);
  }
 }
}
