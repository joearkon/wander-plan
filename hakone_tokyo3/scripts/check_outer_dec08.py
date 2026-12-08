from pathlib import Path
from io import BytesIO
import json, math, sys
from playwright.sync_api import sync_playwright
from PIL import Image,ImageDraw
Q=Path('qa'); report={}
with sync_playwright() as p:
 b=p.chromium.launch(channel='msedge',args=['--use-angle=d3d11','--autoplay-policy=no-user-gesture-required'])
 pg=b.new_page(viewport={'width':960,'height':600},reduced_motion='reduce')
 errors=[];pg.on('pageerror',lambda e:(errors.append(str(e)),print('Page:',e,flush=True)))
 def instrument(r):
  name=r.request.url.split('/')[-1].split('?')[0];s=(Path('web')/name).read_text(encoding='utf8')
  if name=='commuter_district.mjs':
   s=s.replace('  const firstStop=', '''  window.trackSweep=()=>{
    let corridor=Infinity,where=null,platform=Infinity,bore=Infinity;
    for(let sign of [-1,1])for(let m=0;m<length;m+=.5){
     const [p,dir]=carPose(m,sign),d=dir.multiplyScalar(sign),unit=new V(d.z,0,-d.x).normalize();
     for(const f of [-6.36,0,6.36]){
      const [cc,tt]=pose(m+f),[center,tangent]=section(cc,tt),heading=schoolVector(center.clone().add(tangent)).sub(schoolVector(center)).normalize();
      const edge=p.clone().addScaledVector(d,f).addScaledVector(unit,-sign*1.42);
      const clearance=sign*edge.sub(center).dot(new V(heading.z,0,-heading.x).normalize());
      const outer=p.clone().addScaledVector(d,f).addScaledVector(unit,sign*1.42);
      const radius=outer.sub(center).dot(new V(heading.z,0,-heading.x).normalize());
      if(cc===rail && tt>=stations[0] && tt<=stations[1])platform=Math.min(platform,6.15-1.75-radius);
      if(cc===firstRail||cc===returnRail)bore=Math.min(bore,5.5-.425-Math.abs(radius));
      if(clearance<corridor){corridor=clearance;where={m,sign,f,x:p.x,z:p.z,center:center.toArray(),initial,frontLength};}
     }
    }return {length,minimumToDivider:corridor,platform,bore,where};
   };const firstStop=''')
  if name=='central_subway.mjs':
   s=s.replace(' let time=0;', ''' window.subwaySweep=()=>services.map(({rise},index)=>{
    let headroom=Infinity,lateral=Infinity;
    for(let s=-1570;s<=1570;s++)for(let j of [-1,1]){
     const d=s+j*6.45,tilt=Math.atan((rise(d+1)-rise(d-1))/2);
     for(const f of [-6.36,0,6.36]){
      const k=d+f*Math.cos(tilt),h=rise(d)+f*Math.sin(tilt)+3.10;
      if(Math.abs(k)<1525)headroom=Math.min(headroom,rise(k)+(Math.abs(k)<1030?5.045:4.785)-h);
      const side=Math.abs(k)>1540?1.525:[-980,0,980].some(s=>Math.abs(s-k)<24.5)?1.52:2.725;
      lateral=Math.min(lateral,side-1.42);
     }
    }return {index,headroom,lateral};
   });let time=0;''')
  if name=='city_rail.mjs':
   s=s.replace('root.userData.clearance=', '''window.loopSweep=()=>{let bad=0,first=null;for(let m=0;m<length;m+=1){
     const p=sample(m);for(const dx of [-9.5,0,9.5])for(const dz of [-1.48,1.48]){
      const x=p.x+dx*Math.cos(p.angle)-dz*Math.sin(p.angle),z=p.z+dx*Math.sin(p.angle)+dz*Math.cos(p.angle);
      if(buildings.roof(x,z,0)>p.y-1){bad++;first??={m,x,z};}
     }}return {length,bad,first};};root.userData.clearance=''')
  if name=='tokyo3.mjs':
   s=s.replace('window.Tokyo3={','''window.shoreEye=(x,z,X,Z)=>shot('oldtown',false,{p:[x,groundAt(dem,x,z)+5,z],t:[X,groundAt(dem,X,Z)+4,Z],mm:28,zh:'湖岸',en:'Shore',n:['','']});
   window.filmProbe=()=>({filmTime,filmPaused,p:state.p});window.jumpFilm=t=>{filmTime=t;filmFrame(.01)};window.Tokyo3={''')
  r.fulfill(body=s,content_type='text/javascript')
 for name in ('commuter_district','city_rail','central_subway','tokyo3'):pg.route('**/'+name+'.mjs*',instrument)
 pg.add_init_script("""window.beeps=[];for(const k of ['start','stop']){const fn=AudioBufferSourceNode.prototype[k];AudioBufferSourceNode.prototype[k]=function(...a){if(this.loop&&this.buffer&&Math.abs(this.buffer.duration-2)>.01)beeps.push([k,this.buffer.duration,window.Tokyo3?.state.p]);return fn.apply(this,a)}}""")
 pg.goto('http://127.0.0.1:8780/tokyo3?scene=1&preset=watercity&tod=day',wait_until='domcontentloaded')
 pg.on('console',lambda m:print(m.text[:400],flush=True) if m.type=='error' else None);pg.wait_for_function('window.Tokyo3?.state.ready',timeout=110000);E=pg.evaluate;pg.keyboard.press('h')
 def shot():return Image.open(BytesIO(pg.screenshot(type='jpeg',quality=83))).convert('RGB')
 def grid(rows,cols,name,thumb=(280,175)):
  out=Image.new('RGB',(cols*thumb[0],math.ceil(len(rows)/cols)*(thumb[1]+18)));d=ImageDraw.Draw(out)
  for i,(label,img) in enumerate(rows):
   img.thumbnail(thumb);x=i%cols*thumb[0];y=i//cols*(thumb[1]+18);out.paste(img,(x,y));d.text((x+4,y+thumb[1]),label)
  out.save(Q/name,quality=88)
 if '--rail-only' in sys.argv:
  print(E('trackSweep()'),flush=True);b.close();sys.exit()
 only_flights='--flight-only' in sys.argv
 for mode in ([] if only_flights else ['day','night']):
  E('s=>Tokyo3.mood(s)',mode)
  report[mode]=E("""async()=>{let a=[];for(let i=0;i<70;i++){await new Promise(requestAnimationFrame);a.push([performance.now(),Tokyo3.debug.triangles,Tokyo3.debug.calls])}return a}""");shot().save(Q/f'lake-dec08-final-{mode}.jpg')
 if not only_flights:
  report['rail']=[E('loopSweep()'),E('trackSweep()'),E('subwaySweep()')];print(report['rail'],flush=True)
  def click(i):E('s=>document.querySelector(s).click()',i)
  click('#btn-midnight-film');pg.wait_for_timeout(1200);E('jumpFilm(2.90)');pg.wait_for_timeout(90);E('jumpFilm(3.10)');pg.wait_for_timeout(100);E('jumpFilm(7)');pg.wait_for_timeout(350);click('#btn-pause');first=E('filmProbe()');click('#btn-hide');pg.wait_for_timeout(320);second=E('filmProbe()');click('#btn-hide');click('#btn-pause');pg.wait_for_timeout(250);third=E('filmProbe()');E('jumpFilm(19.9)');pg.wait_for_timeout(120);E('jumpFilm(20.5)');pg.wait_for_timeout(120);E('jumpFilm(22)');pg.wait_for_timeout(200);report['audio']=[first,second,third,E('beeps')];click('#btn-midnight-film');click('#btn-reset')
  E("Tokyo3.mood('day')");shore=[]
  for name,coords in [('South lane',[1415,8615,1450,8595]),('Waterside',[1470,8450,1515,8388]),('North lane',[1480,8200,1525,8250])]:
   E('a=>shoreEye(...a)',coords);pg.wait_for_timeout(120);shore.append((name,shot()))
  grid(shore,3,'shore-dec08-rear.jpg',(400,250))
 items=[];counts={}
 for tab in ([2] if only_flights else range(3)):
  E("i=>document.querySelectorAll('.battle-tabs button')[i].click()",tab)
  ids=E("[...document.querySelector('#equipment-family').options].map(x=>x.value)")
  for id in ids:
   E("""id=>{let f=document.querySelector('#equipment-family');f.value=id;f.onchange();let e=document.querySelector('#equipment-inspect');e.selectedIndex=1;e.onchange()}""",id)
   counts[id]=E("document.querySelector('#equipment-inspect').options.length-1")
   for state in ('default','deployed','stored'):
    if state!='default':
     E("""([id,want])=>{let button=document.querySelector('[data-equipment="'+id+'"]');if(button.hasAttribute('aria-pressed')&&(button.getAttribute('aria-pressed')==='true')!==want)button.click()}""",[id,state=='deployed'])
    pg.wait_for_timeout(1350 if state!='default' else 160);items.append((id+' '+state,shot()))
   E("()=>{let b=document.querySelector('#equipment-console header').nextElementSibling;if(b.getAttribute('aria-pressed')==='false')b.click()}")
  grid(items,3,'outer-dec08-facilities-'+str(tab+1)+'.jpg');items=[]
 report['tracking']=E("""()=>{const tab=document.querySelectorAll('.battle-tabs button')[2];tab.click();let f=document.querySelector('#equipment-family'),i=document.querySelector('#equipment-inspect'),t=document.querySelector('#equipment-track');f.value='air';f.onchange();i.selectedIndex=1;i.onchange();let on=t.textContent;t.click();let off=t.textContent;t.click();return [on,off,t.textContent]}""")
 report['facilities']=counts;report['errors']=errors;(Q/('outer-dec08-flight.json' if only_flights else 'outer-dec08-results.json')).write_text(json.dumps(report,indent=1));b.close()

