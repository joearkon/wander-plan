const unit=v=>{const n=Math.hypot(...v);return v.map(x=>x/(n||1));};
export function collectorNormal(sun,center,receiver){
 const toSun=unit(sun.map((v,i)=>v-center[i])),toReceiver=unit(receiver.map((v,i)=>v-center[i]));
 return {normal:unit(toSun.map((v,i)=>v+toReceiver[i])),toSun,toReceiver};
}
export function reflect(incident,normal){const d=incident.reduce((s,x,i)=>s+x*normal[i],0);return incident.map((x,i)=>x-2*d*normal[i]);}
