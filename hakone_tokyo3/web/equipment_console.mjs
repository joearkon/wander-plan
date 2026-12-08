const families=[
 ['gatling','加特林机炮','Gatling exhibit'],['roofMount','台地三联装炮塔','Terrace turrets'],['parkRail','公园轨道炮','Park rail exhibit'],['cruiser','湖上巡洋舰','Lake cruisers'],['fixedMount','山脊固定炮台','Ridge emplacements'],['fixedArray','山脊机炮阵列','Ridge array'],['parked','停机坪飞机','Apron aircraft'],['shore','湖岸工事','Shore shelters'],
 ['gantry','红色吊架','Gantries'],['tower','外圈塔列','Tower rows'],
 ['pod','立式装备舱','Vertical pods'],['naval','舰炮式炮塔','Naval turrets'],['slope','山腹阵列','Hillside arrays'],['mountain','山体炮台','Mountain batteries'],['ridge','山地车辆','Ridge vehicles'],['air','飞行编队','Air wing'],['carrier','大型飞行艇','Air carrier']
];

export function equipmentConsole(panel,observe){
 const city=document.createElement('section'), box=document.createElement('section');
 city.id='city-controls';box.id='equipment-console';
 const tabBar=document.createElement('div');tabBar.className='magi-tabs';tabBar.setAttribute('role','tablist');
 city.append(...panel.children);panel.append(tabBar,city,box);
 const follow=document.createElement('button');
 function activate(tactical){
  city.hidden=tactical;box.hidden=!tactical;panel.classList.toggle('tactical',tactical);
  for(const [i,b] of [...tabBar.children].entries()){
   b.setAttribute('aria-selected',String(Boolean(i)===tactical));b.tabIndex=Boolean(i)===tactical?0:-1;
  }
 }
 for(const [i,section] of [city,box].entries()){
  const b=document.createElement('button');b.id=i?'battle-open':'city-tab';
  b.dataset.zh=i?'演习战术台':'都市演示';b.dataset.en=i?'Tactical drill':'City demonstrations';b.textContent=b.dataset.zh;
  b.setAttribute('role','tab');b.setAttribute('aria-controls',section.id);
  section.setAttribute('role','tabpanel');section.setAttribute('aria-labelledby',b.id);
  b.onclick=()=>activate(Boolean(i));b.onkeydown=e=>{
   if(['ArrowLeft','ArrowRight','Home','End'].includes(e.key)){
    e.preventDefault();const n=e.key==='Home'?0:e.key==='End'?1:1-i;activate(Boolean(n));tabBar.children[n].focus();
   }
  };tabBar.append(b);
 }
 activate(false);
 const map=document.createElement('canvas');map.width=420;map.height=188;
 const list=document.createElement('div');list.className='equipment-groups';
 box.append(follow,map,list);
 const defaultOn=id=>id!=='gantry'&&id!=='naval';
 const group=Object.fromEntries(families.map(([id])=>[id,{value:Number(defaultOn(id)),on:defaultOn(id),pins:[]}]));
 const permanent=new Set(['fixedMount','fixedArray','parked','roofMount','parkRail','cruiser']);
 const categories=[
  ['炮塔','Turrets',['gatling','roofMount','parkRail','naval']],
  ['装备舱','Equipment',['pod','gantry','tower']],
  ['山体','Hillside',['fixedMount','fixedArray','slope','mountain','ridge','shore']],
  ['舰队','Fleet',['cruiser','parked','air','carrier']]
 ];
 let category=0,filter='gatling',tracking=false;
 const tabs=document.createElement('nav');tabs.className='battle-tabs';box.insertBefore(tabs,list);
 const family=document.createElement('select');family.id='equipment-family';family.setAttribute('aria-label','设施类别');
 const tabButtons=categories.map((g,i)=>{const b=document.createElement('button');tabs.append(b);b.onclick=()=>{category=i;filter=g[2][0];refresh();};return b;});
 const track=document.createElement('button');track.id='equipment-track';
 const enabledUnits=new Set();
 const buttons=families.map(([id])=>{
  const b=document.createElement('button');b.type='button';b.dataset.equipment=id;
  b.onclick=()=>{if(permanent.has(id)){filter=id;selectSite(id,0);return;}takeControl();group[id].on=!group[id].on;
   if(id==='gatling'&&group[id].on){selectSite(id,selected.startsWith('gatling/')?Number(selected.split('/')[1]):0);}
   if(id==='naval'){enabledUnits.clear();if(group.naval.on)group.naval.pins.forEach((_,i)=>enabledUnits.add(i))}
   refresh()};list.append(b);return b;
 });
 const inspect=document.createElement('select');inspect.id='equipment-inspect';box.append(family,inspect,track);
 const unitButton=document.createElement('button');unitButton.type='button';unitButton.id='naval-unit-toggle';box.append(unitButton);
 unitButton.onclick=()=>{
  if(!selected.startsWith('naval/'))return;takeControl();
  const i=Number(selected.split('/')[1]);if(enabledUnits.has(i))enabledUnits.delete(i);else enabledUnits.add(i);
  group.naval.on=enabledUnits.size>0;refresh();
 };
 let selected='';
 function selectSite(id,index){
  const pin=group[id].pins[index];if(!pin)return;
  tracking=false;category=categories.findIndex(g=>g[2].includes(id));filter=id;selected=id+'/'+index;inspect.value=selected;
  if(['air','carrier','ridge','gatling'].includes(id)&&(!(manual||unlocked)||!group[id].on)){takeControl();group[id].on=true;}
  const f=families.find(f=>f[0]===id);observe(pin,id,index,lang==='zh'?f[1]:f[2]);tracking=id==='air'||id==='carrier';refresh();
 }
 inspect.onchange=()=>{if(inspect.value){const [id,n]=inspect.value.split('/');selectSite(id,Number(n))}};
 family.onchange=()=>{filter=family.value;selectSite(filter,0);refresh();};
 track.onclick=()=>{if(tracking){tracking=false;refresh();return;}const [id,n]=selected.split('/');if(!id)return;selectSite(id,Number(n));tracking=true;refresh();};
 map.onclick=e=>{

  const r=map.getBoundingClientRect(),px=(e.clientX-r.left)*map.width/r.width,py=(e.clientY-r.top)*map.height/r.height;
  let best=null,distance=12;
  for(const id of categories[category][2])group[id].pins.forEach(([x,z],i)=>{
   const d=Math.hypot(px-210-x*.059,py-47-z*.03);if(d<distance){best=[id,i];distance=d}
  });
  if(best)selectSite(...best);
 };
 let menuKey='';
 let approach='';
 const directions=document.createElement('div');directions.className='equipment-groups';box.append(directions);
 const cues=['south','southeast'].map(id=>{
  const b=document.createElement('button');b.type='button';b.dataset.approach=id;directions.append(b);
  b.onclick=()=>{approach=approach===id?'':id;revision++;refresh()};return b;
 });
 let terrainLayer;
 let unlocked=false,manual=false,lang='zh',revision=0;
 function takeControl(){
  if(manual)return;
  manual=true;revision++;
  if(!unlocked)for(const [id,g] of Object.entries(group)){if(!permanent.has(id)){g.on=false;g.value=0;}}
 }
 function automatic(){
  manual=false;revision++;enabledUnits.clear();
  for(const [id,g] of Object.entries(group)){g.on=defaultOn(id);g.value=Number(g.on);}
  refresh();
 }
 follow.onclick=()=>{if(manual)automatic();else{takeControl();refresh();}};

 function draw(){
  const c=map.getContext('2d');c.fillStyle='#092520';c.fillRect(0,0,420,188);if(terrainLayer)c.drawImage(terrainLayer,0,0);
  c.strokeStyle='#204b40';c.beginPath();
  for(let x=0;x<=420;x+=21){c.moveTo(x,0);c.lineTo(x,188)}
  for(let y=0;y<=188;y+=21){c.moveTo(0,y);c.lineTo(420,y)}c.stroke();
  if(approach){
   const sx=approach==='south'?192:303,sy=150,ex=211,ey=63;
   c.strokeStyle='#ff7958';c.lineWidth=3;c.beginPath();c.moveTo(sx,sy);c.lineTo(ex,ey);c.stroke();
   const a=Math.atan2(ey-sy,ex-sx);c.fillStyle=c.strokeStyle;c.beginPath();c.moveTo(ex,ey);
   for(const sign of [-1,1])c.lineTo(ex-11*Math.cos(a+sign*.52),ey-11*Math.sin(a+sign*.52));
   c.fill();c.lineWidth=1;
  }
  for(const id of categories[category][2]){
   c.fillStyle=permanent.has(id)||(manual||unlocked)&&group[id].on?(id==='air'?'#9be6dc':'#ffc577'):'#59716b';
   for(const [x,z] of group[id].pins){
    const px=210+x*.059,py=47+z*.03;
    if(id==='air'||id==='carrier'){c.beginPath();c.moveTo(px,py-4);c.lineTo(px+4,py+3);c.lineTo(px-4,py+3);c.fill()}
    else c.fillRect(px-2,py-2,4,4);
   }
  }
  if(selected){const [id,n]=selected.split('/'),p=group[id].pins[n];if(p){
   c.strokeStyle='#fff6c7';c.beginPath();c.arc(210+p[0]*.059,47+p[1]*.03,5,0,2*Math.PI);c.stroke();
  }}
 }
 function refresh(){
  const ids=[filter],key=lang+category+filter+group[filter].pins.length;
  tabButtons.forEach((b,i)=>{b.textContent=categories[i][lang==='zh'?0:1];b.setAttribute('aria-pressed',String(category===i));});
  buttons.forEach((b,i)=>b.hidden=!categories[category][2].includes(families[i][0]));
  if(key!==menuKey){
   menuKey=key;family.replaceChildren(...categories[category][2].map(id=>{const f=families.find(f=>f[0]===id);return new Option(f[lang==='zh'?1:2],id);}));family.value=filter;
   inspect.replaceChildren(new Option(lang==='zh'?'观察外围点位…':'Inspect perimeter site…',''));
   for(const id of ids){const f=families.find(f=>f[0]===id),list=document.createElement('optgroup');
    list.label=lang==='zh'?f[1]:f[2];group[id].pins.forEach((_,i)=>list.append(new Option(list.label+' '+(group[id].pins[i][4]??String(i+1).padStart(2,'0')),id+'/'+i)));inspect.append(list);
   }
  }
  inspect.value=selected.startsWith(filter+'/')?selected:'';
  track.hidden=!tracking&&(!inspect.value||!['air','carrier','ridge'].includes(filter));
  track.textContent=tracking?(lang==='zh'?'退出跟拍':'End tracking'):(lang==='zh'?'跟随观察':'Track subject');
  unitButton.hidden=!inspect.value||!selected.startsWith('naval/');
  const active=enabledUnits.has(Number(selected.split('/')[1]));
  unitButton.textContent=lang==='zh'?(active?'收回此座炮塔':'展开此座炮塔'):(active?'Retract this turret':'Raise this turret');
  unitButton.setAttribute('aria-pressed',String(active));
  inspect.setAttribute('aria-label',lang==='zh'?'观察外围点位':'Inspect perimeter site');
  follow.textContent=lang==='zh'?'随都市收纳联动':'Follow city retraction';
  follow.setAttribute('aria-pressed',String(!manual));
  map.setAttribute('aria-label',lang==='zh'?'沙盘设施点位':'Model sites');
  cues.forEach((b,i)=>{
   b.textContent=(lang==='zh'?['南侧来袭','东南侧来袭']:['Southern approach','Southeast approach'])[i];
   b.setAttribute('aria-pressed',String(approach===b.dataset.approach));
  });
  families.forEach(([id,zh,en],i)=>{
   buttons[i].textContent=(lang==='zh'?zh:en)+' · '+group[id].pins.length;
   if(permanent.has(id))buttons[i].removeAttribute('aria-pressed');else buttons[i].setAttribute('aria-pressed',String((manual||unlocked)&&group[id].on));
  });draw();
 }
 refresh();
 return {
  group,automatic,resetSequence(){tracking=false;selected='';approach='';automatic();},
  stopTracking(){if(tracking){tracking=false;refresh();}},
  get tracked(){if(!tracking)return null;const [id,n]=selected.split('/');return group[id].on?group[id].pins[n]:null;},

  get revision(){return revision},
  progress:q=>manual?1:q,
  unitEnabled:i=>enabledUnits.has(i),
  get approach(){return approach},
  terrain(dem){
   terrainLayer=document.createElement('canvas');terrainLayer.width=420;terrainLayer.height=188;
   const c=terrainLayer.getContext('2d'),pixels=c.createImageData(420,188);
   function elevation(x,z){
    const u=(x-dem.x0)/dem.step,v=(-z-dem.y0)/dem.step;
    const i=Math.max(0,Math.min(dem.values[0].length-2,Math.floor(u))),j=Math.max(0,Math.min(dem.values.length-2,Math.floor(v)));
    const a=Math.max(0,Math.min(1,u-i)),b=Math.max(0,Math.min(1,v-j)),row=dem.values[j],next=dem.values[j+1];
    return (row[i]*(1-a)+row[i+1]*a)*(1-b)+(next[i]*(1-a)+next[i+1]*a)*b;
   }
   for(let j=0;j<188;j++)for(let i=0;i<420;i++){
    const h=elevation((i-210)/.059,(j-47)/.03),v=Math.min(42,Math.max(0,(h-650)/16))+(h%50<3?17:0);
    pixels.data.set([7+v*.34,32+v,27+v*.46,255],(420*j+i)*4);
   }
   c.putImageData(pixels,0,0);draw();
  },
  pins(id,points){const moved=group[id].pins===points;group[id].pins=points;if(moved)draw();else refresh()},
  sync(p,goal,demo,language){
   const next=p===1&&goal!==0&&!demo;
   if(next===unlocked&&language===lang)return;
   // The selected diorama pose also applies to exhibits revealed later.
   if(!next&&!manual){
    enabledUnits.clear();
    for(const [id,g] of Object.entries(group)){g.on=defaultOn(id);g.value=Number(g.on)}
   }
   unlocked=next;lang=language;refresh();
  },
  tick(dt){
   let changed=false;
   for(const [id,g] of Object.entries(group)){const v=g.value;
    const step=dt*(id==='pod'||id==='tower'?.28:.8);
    g.value=g.on?Math.min(1,v+step):Math.max(0,v-step);changed||=g.value!==v;
   }return changed;
  }
 };
}
