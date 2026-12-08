import {mountainSets} from './hill_scene.mjs';
// Labels are offset from the camera pins, especially the two lakefront shots.
const pins=[
 ['hillside','金时山','Kintoki',36,18],
 ['residential','06 绫波','06 Rei',206,41],
 ['park','04 公园','04 Park',206,70],
 ['misato','05 美里','05 Home',206,99],
 ['school','03 学校','03 School',206,14],
 ['newcity','07 集光','07 Solar',36,85],
 ['watercity','08 水上','08 Water',36,118],
 ['oldtown','02 旧街','02 Old',202,172]
];
const project=(x,z)=>[112+x*.013,59+z*.013];
export function areaMap(panel,shots,select,meta,equipment){
 const box=document.createElement('details');
 box.id='area-map';box.open=true;
 const svg=(tag,attrs={},parent)=>{
  const el=document.createElementNS('http://www.w3.org/2000/svg',tag);
  for(const [key,value] of Object.entries(attrs))el.setAttribute(key,value);
  parent.append(el);return el;
 };
 const heading=document.createElement('summary');box.append(heading);
 const map=svg('svg',{viewBox:'0 0 240 190'},box);
 svg('image',{href:'/models/area-map.png',width:240,height:190},map);
 if(meta.inletOutline?.length)svg('polygon',{
  points:meta.inletOutline.map(([x,z])=>project(x,z).join(',')).join(' '),
  fill:'#2c667f','pointer-events':'none','data-map-feature':'lake-inlet'
 },map);
 svg('text',{x:219,y:16,fill:'#c7e1df','font-size':11},map).textContent='↑ N';
 for(const b of meta.towers){
  const [x,y]=project(b.x,-b.y);
  svg('rect',{x:-3,y:-3,width:6,height:6,rx:.8,fill:'#adc4ce',
   transform:'translate('+x+' '+y+') rotate('+(-b.angle*180/Math.PI)+')'},map);
 }
 const batteries=svg('g',{'pointer-events':'none'},map);
 for(const {x,z} of mountainSets){
  const [cx,cy]=project(x,z);
  svg('path',{d:'M0 -4 L4 0 0 4 -4 0Z',transform:'translate('+cx+' '+cy+')',fill:'#ffc576',stroke:'#273936'},batteries);
 }
 const cue=svg('path',{fill:'#ff7958','pointer-events':'none','data-cue':'approach'},map);
 const lines=svg('g',{},map);
 const cursor=svg('g',{'pointer-events':'none'},map);
 const cone=svg('path',{fill:'#ffcb76','fill-opacity':.35,stroke:'#ffcb76','stroke-width':.6},cursor);
 svg('path',{d:'M0 -7 L5 5 L0 3 L-5 5 Z',fill:'#ffcd7d',stroke:'#18242b','stroke-width':1.3},cursor);
 const buttons=pins.map(([id,zh,en,x,y])=>{
  const pin=id==="residential"?meta.districts.rei:id==="misato"||id==="park"?meta.districts[id]:id==="school"?meta.districts.school:id==='newcity'?meta.districts.newtown:id==='watercity'?meta.districts.watercity:id==="oldtown"?shots[id].t:shots[id].p;
  const [a,b]=project(pin[0],pin[2]);
  const group=svg('g',{},lines);
  svg('line',{x1:a,y1:b,x2:x+(x<a?29:-29),y2:y,stroke:'currentColor','stroke-width':1.25},group);
  svg('circle',{cx:a,cy:b,r:2.7,fill:'currentColor',stroke:'#162632'},group);
  const button=svg('g',{role:'button',tabindex:0,'data-map-shot':id},map);
  svg('rect',{x:x-31,y:y-12,width:62,height:24,rx:6},button);
  const label=svg('text',{x,y:y+4.5,'text-anchor':'middle'},button);
  const title=svg('title',{},button);
  button.onclick=group.onclick=()=>select(id);
  button.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();select(id);}};
  return {id,group,button,label,title,zh,en};
 });
 panel.prepend(box);
 let previous='',pose='';
 return (state,camera,target)=>{
  const key=state.lang+state.preset;
  if(previous!==key){
   previous=key;
   heading.textContent=state.lang==='zh'?'箱根 · 八个机位':'Hakone · 8 views';
   for(const b of buttons){
    const active=state.preset===b.id||(b.id==='newcity'&&state.preset.startsWith('collector'));
    b.group.style.color=active?'#ffca76':'#a6cbce';
    b.button.setAttribute('aria-pressed',active);
    b.title.textContent=shots[b.id][state.lang];
    b.label.textContent=b[state.lang];
   }
  }
  batteries.style.display=box.open&&state.perimeter>.15&&equipment?.group.mountain.on?'':'none';
  if(!box.open)return;
  const shape=equipment?.approach==='south'?'M105 112 L110 75 L106 78 L114 64 L118 80 L114 76 Z':
   equipment?.approach==='southeast'?'M146 109 L120 76 L120 82 L115 65 L130 74 L124 74 Z':'';
  if(cue.getAttribute('d')!==shape)cue.setAttribute('d',shape);
  const p=camera.position,[x,y]=project(p.x,p.z);
  const angle=Math.atan2(target.x-p.x,p.z-target.z)*180/Math.PI;
  const half=Math.atan(Math.tan(camera.fov*Math.PI/360)*camera.aspect);
  const transform='translate('+Math.max(6,Math.min(234,x))+' '+Math.max(6,Math.min(184,y))+') rotate('+angle+')';
  if(pose===transform+half)return;
  pose=transform+half;
  cursor.setAttribute('transform',transform);
  const w=26*Math.sin(half),d=-26*Math.cos(half);
  cone.setAttribute('d','M0 0 L'+(-w)+' '+d+' A26 26 0 0 1 '+w+' '+d+' Z');
 };
}
