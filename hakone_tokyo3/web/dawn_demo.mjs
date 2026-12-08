const clamp=x=>Math.min(1,Math.max(0,x));
const smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
// Seek-safe 32-second night -> dawn -> city deployment -> daylight choreography.
export function dawnSample(t){
 const keys=[{t:0,mood:'night'},{t:6,mood:'blue'},{t:13,mood:'dawn'},{t:28,mood:'day'},{t:32,mood:'day'}];
 t=Math.max(0,Math.min(32,t));let a=keys[0],b=keys[1];
 for(let i=0;i<keys.length-1;i++)if(t>=keys[i].t){a=keys[i];b=keys[i+1];}
 return {from:a.mood,to:b.mood,blend:smooth((t-a.t)/Math.max(.001,b.t-a.t)),stored:1-smooth((t-5)/17),daylight:t>=8,complete:t>=32};
}
