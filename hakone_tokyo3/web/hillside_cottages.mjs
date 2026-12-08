import {kit} from './city_life.mjs?v=043';

// The mapped footprint remains the parcel boundary. Fit a compact dwelling inside
// it and carry the downhill rooms on stepped concrete footings.
export function hillsideCottages(scene,ground) {
  const k=kit();let count=0;
  function add(lot,corners,x,z){
    const edge=lot.edges.reduce((best,e)=>{
      const length=([a,b])=>Math.hypot(b.x-a.x,b.z-a.z);
      return length(e)>length(best)?e:best;
    });
    const angle=Math.atan2(edge[1].z-edge[0].z,edge[1].x-edge[0].x);
    const c=Math.cos(angle),s=Math.sin(angle);
    const local=corners.map(p=>[(p.x-x)*c+(p.z-z)*s,-(p.x-x)*s+(p.z-z)*c]);
    const xs=local.map(p=>p[0]),zs=local.map(p=>p[1]);
    const w=Math.min(11,Math.max(...xs)-Math.min(...xs)),d=Math.min(8,Math.max(...zs)-Math.min(...zs));
    if(w<3||d<3)return;
    const pt=(u,v)=>[x+u*c-v*s,z+u*s+v*c];
    const level=(u,v)=>ground(...pt(u,v));
    function box(u,v,y,W,H,D,col,pitch=0){
      const [X,Z]=pt(u,v);k.box(X,y,Z,W,H,D,col,pitch,-angle);
    }
    const levels=[];
    for(const u of [-w/2,0,w/2])for(const v of [-d/2,0,d/2])levels.push(level(u,v));
    levels.sort((a,b)=>a-b);
    const low=levels[0],high=levels.at(-1);
    const top=high-low>2.2?levels[4]+.22:high+.12;
    const floors=w*d<34&&high-low<2.2?1:2,H=floors*2.75;
    const seed=Math.abs(Math.round(x+3*z)),wall=[0xbeb8a6,0xb6a68e,0xc0bdb4,0x9daba6][seed%4],tile=[0x424d54,0x576169,0x65594e][seed%3];
    for(let i=0;i<3;i++)for(let j=0;j<2;j++){
      const u=w*((i+.5)/3-.5),v=d*((j+.5)/2-.5);
      const bottom=Math.min(...[-1,1].flatMap(a=>[-1,1].map(b=>level(u+a*w/6,v+b*d/4))))-.18;
      if(bottom>=top)continue;
      box(u,v,(top+bottom)/2,w/3,top-bottom,d/2,0x85817a);
    }
    box(0,0,top+H/2,w,H,d,wall);
    const pitch=.21+.045*(seed%4),span=(d/2+.38)/Math.cos(pitch),eave=top+H+.14;
    for(const side of [-1,1]){
      box(0,side*(d/4+.19),eave+span*.5*Math.sin(pitch),w+.66,.23,span,tile,side*pitch);
      for(let floor=0;floor<floors;floor++){
        const y=top+floor*2.75+1.56;
        for(let n=0;n<2;n++)box((n-.5)*w*.48,side*(d/2+.06),y,w*.31,1.35,.12,0x435564);
        box(side*(w/2+.06),0,y,.12,1.2,d*.36,0x435564);
      }
    }
    // Close gable ends beneath the pitched roof.
    for(let j=0;j<5;j++){
      const D=d*(1-j/5),height=d/2*Math.tan(pitch)/5;
      box(0,0,eave+(j+.5)*height,w,height,D,wall);
    }
    box(w*.14,-d/2-.08,top+1,.91,2,.16,0x594e46);
    box(w*.14,-d/2-.44,top+2.21,2.05,.18,.98,tile);
    if(floors===2&&w>6&&seed%3!==0){
      const u=-w*.23,v=-d/2-.43;
      box(u,v,top+2.73,w*.42,.16,.88,tile);
      box(u,v-.38,top+3.64,w*.42,.09,.08,0x626967);
      for(let i=0;i<5;i++)box(u+(i/4-.5)*w*.41,v-.38,top+3.16,.06,.88,.06,0x626967);
    }
    count++;
  }
  function finish(){
    if(count){const mesh=k.mesh(scene);mesh.name='Misato_Mapped_Hillside_Dwellings';}
  }
  return {add,finish};
}
