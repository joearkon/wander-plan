// Independent Draco grids can round the two sides of the same edge differently.
// Apply after world transforms, before static batching. Never touch the wells.
export function stitchGround(g,name){
 const terrain=name.startsWith('SM_GSI_Hakone_Terrain');
 if(!terrain&&!name.startsWith('SM_Engineered_Ground_With_Actual_Vault_Openings'))return;
 const p=g.attributes.position,n=g.attributes.normal,eps=terrain?.30:.035;
 for(let i=0;i<p.count;i++){
  let x=p.getX(i),z=p.getZ(i);
  const dx=Math.abs(x)-1080,dz=Math.abs(z)-840;
  if(dx>eps||dz>eps||(dx < -eps && dz < -eps))continue;
  if(Math.abs(dx)<=eps)x=Math.sign(x)*1080;
  if(Math.abs(dz)<=eps)z=Math.sign(z)*840;
  p.setXYZ(i,x,650,z);
  if(n)n.setXYZ(i,0,n.getY(i)<0?-1:1,0);
 }
}
