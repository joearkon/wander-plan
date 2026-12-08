export const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
const smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
// p=0 deployed, p=1 stored. Hatches cannot close until the last roof clears them.
// Pure sampling makes interrupted/reversed travel and slider scrubbing deterministic.
export function sealPose(p){
 return {wire:smooth((p-.824)/.042),alloy:smooth((p-.877)/.044),armor:smooth((p-.933)/.067)};
}
export function liftSample(progress,index,count,height){
 const p=clamp(progress),stagger=.12*index/Math.max(1,count-1);
 const lower=smooth((p-.08-stagger)/.62);
 return {offset:lower===0?0:-(height+8)*lower,doorOpen:1-sealPose(p).armor,lower,
  phase:p<.08?'warning':p<.824?'lowering':p<1?'sealing':'stored'};
}
export function groundAt(dem,x,z){
 const n=dem.values.length,m=dem.values[0].length;
 const u=clamp((x-dem.x0)/dem.step,0,m-1),v=clamp((-z-dem.y0)/dem.step,0,n-1);
 const i=Math.min(Math.floor(u),m-2),j=Math.min(Math.floor(v),n-2),a=u-i,b=v-j;
 return (1-b)*((1-a)*dem.values[j][i]+a*dem.values[j][i+1])+b*((1-a)*dem.values[j+1][i]+a*dem.values[j+1][i+1]);
}
export function constrainCamera(position,target,dem,south=false){
 const p=[...position],t=[...target];
 const limit=(v,r)=>{if(south){v[0]=clamp(v[0],-5500,5500);v[2]=clamp(v[2],-5500,8980);return;}const h=Math.hypot(v[0],v[2]);if(h>r){v[0]*=r/h;v[2]*=r/h;}};
 limit(t,4100);t[1]=clamp(t[1],groundAt(dem,t[0],t[2])+2,1600);
 limit(p,5600);p[1]=clamp(p[1],groundAt(dem,p[0],p[2])+3,2900);
 const d=Math.hypot(...p.map((v,i)=>v-t[i]));
 if(d>5200)for(let i=0;i<3;i++)p[i]=t[i]+(p[i]-t[i])*5200/d;
 p[1]=Math.max(p[1],groundAt(dem,p[0],p[2])+3);
 return {position:p,target:t};
}

// Stage lift: take the load, hold, run the main stroke, hold, then seat.
export function stagedRise(clock,start=0,end=1){
 const t=clamp((clock-start)/(end-start));
 return .14*smooth(t/.19)+.71*smooth((t-.26)/.39)+.15*smooth((t-.74)/.26);
}

export function perimeterPose(q,phase){
 const start=[.055,.43,.69][phase],duration=[.36,.30,.31][phase];
 return phase===0?smooth((q-start)/duration):stagedRise(q,start,start+duration);
}
