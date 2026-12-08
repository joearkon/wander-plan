export const ridgeCenter=[30,1390];

// Distance from a planting centre to the nearest piece of above-ground scenery.
export function ridgePlantClearance(x,z){
 const dx=x-ridgeCenter[0],dz=z-ridgeCenter[1];
 function rectangle(cx,cz,halfWidth,halfDepth){
  return Math.hypot(Math.max(0,Math.abs(dx-cx)-halfWidth),Math.max(0,Math.abs(dz-cz)-halfDepth));
 }
 let gap=rectangle(1.5,-3,61.5,39);
 for(const side of [-90,90]){
  gap=Math.min(gap,rectangle(side,3,21.5,15),rectangle(side,-31,3.5,21));
 }
 return gap;
}
