// NOAA fractional-year solar equations. DEM axes: east +X, up +Y, north -Z.
const rad=Math.PI/180, latitude=35.2665*rad, longitude=139.0100;
export function hakoneSunDay(date=new Date()){
 const local=new Date(date.getTime()+9*3600000);
 const year=local.getUTCFullYear();
 const ordinal=1+(Date.UTC(year,local.getUTCMonth(),local.getUTCDate())-Date.UTC(year,0,1))/86400000;
 const days=(Date.UTC(year+1,0,1)-Date.UTC(year,0,1))/86400000;
 const g=2*Math.PI*(ordinal-1)/days;
 const eq=229.18*(.000075+.001868*Math.cos(g)-.032077*Math.sin(g)-.014615*Math.cos(2*g)-.040849*Math.sin(2*g));
 const dec=.006918-.399912*Math.cos(g)+.070257*Math.sin(g)-.006758*Math.cos(2*g)+.000907*Math.sin(2*g)-.002697*Math.cos(3*g)+.00148*Math.sin(3*g);
 const noon=720-4*(longitude-135)-eq;
 const arc=4*Math.acos(-Math.tan(latitude)*Math.tan(dec))/rad;
 function direction(minutes){
  const hour=(minutes-noon)*.25*rad;
  const north=Math.cos(latitude)*Math.sin(dec)-Math.sin(latitude)*Math.cos(dec)*Math.cos(hour);
  return [-Math.cos(dec)*Math.sin(hour),Math.sin(latitude)*Math.sin(dec)+Math.cos(latitude)*Math.cos(dec)*Math.cos(hour),-north];
 }
 const rise=noon-arc;
 return {rise,noon,dawn:rise+65,sunset:noon+arc-85,direction,minutesAt(t){
  // Continuous compressed solar time, aligned to the existing dawn lighting cues.
  const f=Math.min(1,Math.max(0,(t-8)/20));
  return t<8?rise+(t-8)*6:rise+(noon-rise)*f*(.42+.58*f);
 }};
}
