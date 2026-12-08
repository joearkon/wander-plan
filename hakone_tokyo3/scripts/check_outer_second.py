from playwright.sync_api import sync_playwright
from PIL import Image,ImageDraw
from io import BytesIO
from pathlib import Path
import json,time
out=Path('qa')
with sync_playwright() as p:
 b=p.chromium.launch(channel='msedge',args=['--enable-unsafe-swiftshader']);pg=b.new_page(viewport={'width':800,'height':500});errs=[]
 pg.on('pageerror',lambda e:(errs.append(str(e)),print(e,flush=True)))
 pg.on('console',lambda m:(errs.append(m.text[:220]),print(m.text[:700],flush=True)) if m.type=='error' else None)
 def inject(route):
  path=Path('web')/route.request.url.split('/')[-1].split('?')[0]
  source=path.read_text(encoding='utf8')
  if path.name=='civic.mjs':
   source=source.replace('loop=cityRail(scene,ground,buildings);','loop=cityRail(scene,ground,buildings);window.reviewStation=t=>{elapsed=loop.centralArrival+t;};')
  else:
   source=source.replace('  const firstStop=',"""  window.reviewLine=()=>{
    let separation=Infinity,jump=0;
    for(let l=0;l<length;l+=1){
     const [curve,t]=pose(l),[next,u]=pose(l+1);
     const left=section(curve,t,-trackOffset)[0],right=section(curve,t,trackOffset)[0];
     separation=Math.min(separation,left.distanceTo(right));
     jump=Math.max(jump,left.distanceTo(section(next,u,-trackOffset)[0]));
    }
    return {length,minTrackCenters:separation,maxStepAtOneMetre:jump};
   };const firstStop=""")
  route.fulfill(body=source,content_type='text/javascript')
 pg.route('**/commuter_district.mjs*',inject);pg.route('**/civic.mjs*',inject)
 pg.goto('http://127.0.0.1:8780/tokyo3?scene=1&preset=plan',wait_until='domcontentloaded');pg.wait_for_function('window.Tokyo3?.state.ready',timeout=220000);E=pg.evaluate;pg.keyboard.press('h')
 results={'readyMs':round(E('performance.now()')),'rail':E('Tokyo3.debug.railClearance'),'timing':{},'ui':{}}
 for shot in ('schoolLaunch','hairpins','misatoDepot','collector_detail','watercity'):
  E('s=>Tokyo3.shot(s,false)',shot)
  results['timing'][shot]=E('''async()=>{let t=[];for(let i=0;i<13;i++)t.push(await new Promise(requestAnimationFrame));let a=t.slice(1).map((v,i)=>v-t[i]).sort((a,b)=>a-b);let d=Tokyo3.debug;return {medianMs:a[6],p95Ms:a[11],calls:d.calls,triangles:d.triangles}}''')
 sheet=Image.new('RGB',(1200,4*271));draw=ImageDraw.Draw(sheet)
 def frame(i,title):
  E('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
  im=Image.open(BytesIO(pg.screenshot(type='jpeg',quality=87)));im.thumbnail((400,250));x=i%3*400;y=i//3*271;sheet.paste(im,(x,y));draw.text((x+4,y+251),title,fill='white')
 E("Tokyo3.shot('schoolLaunch',false)")
 for i,v in enumerate((0,500,1000)):
  E("n=>{let e=document.querySelector('#eva-seek');e.value=n;e.dispatchEvent(new Event('input'))}",v);frame(i,'School lift '+str(v/10)+'%')
 for i,v in enumerate(('dawn','day','sunset')):
  E("m=>{Tokyo3.shot('collector_detail',false);Tokyo3.mood(m)}",v);frame(3+i,'Mirror '+v)
 for i,v in enumerate((.15,.55,.92)):
  E("n=>{Tokyo3.shot('uphill',false);let e=document.querySelector('#drive-progress');e.value=n;e.oninput()}",v);frame(6+i,'Ascending '+str(v))
 for i,v in enumerate((.92,.55,.15)):
  E("n=>{Tokyo3.shot('downhill',false);let e=document.querySelector('#drive-progress');e.value=n;e.oninput()}",v);frame(9+i,'Descending '+str(v))
 sheet.save(out/'outer-second-motion.jpg',quality=90)
 results['ui']['dawn']=E("""()=>{const click=s=>document.querySelector(s).click();click('#btn-dawn');click('#btn-pause');click('#btn-hide');let ok=Tokyo3.state.demo&&Tokyo3.state.demoPaused;click('#btn-pause');click('#btn-hide');ok=ok&&Tokyo3.state.demo&&!Tokyo3.state.demoPaused;click('#btn-dawn');return ok&&!Tokyo3.state.demo}""")
 results['ui']['track']=E("""()=>{let e=document.querySelector('#equipment-inspect');e.selectedIndex=e.options.length-1;e.dispatchEvent(new Event('change'));let t=document.querySelector('#equipment-track'),before=t.textContent;t.click();let active=t.textContent;t.click();return {before,active,after:t.textContent}}""")
 results['commuter']=E('reviewLine()')
 results['ui']['store']=E("""()=>{const click=s=>document.querySelector(s).click();click('#btn-store');click('#btn-hide');let a=Tokyo3.state.goal===1;click('#btn-pause');let paused=Tokyo3.state.goal===null;click('#btn-pause');click('#btn-hide');let resume=Tokyo3.state.goal===1;click('#btn-reset');return a&&paused&&resume&&Tokyo3.state.p===0}""")
 E("Tokyo3.shot('cityRail',false);Tokyo3.mood('night')")
 sheet=Image.new('RGB',(1200,271));draw=ImageDraw.Draw(sheet)
 for i,v in enumerate((0,8,16)):
  E('t=>reviewStation(t)',v);frame(i,('Approach','Stop','Depart')[i])
 sheet.save(out/'outer-second-station.jpg',quality=90)
 from PIL import ImageFont
 views=[('hillside','oldtown','school','park','misato','residential','newcity','watercity'),('schoolStreet','schoolRoof','schoolLaunch','arrival','misatoDepot','misatoPortal','reiDoor','collector_detail'),('oldtown','school','misato','watercity','hairpins','cityRail','collector_base','terrace')]
 for j,shots in enumerate(views):
  grid=Image.new('RGB',(1200,1588));pen=ImageDraw.Draw(grid)
  for i,shot in enumerate(shots):
   E("([s,t])=>{Tokyo3.shot(s,false);Tokyo3.mood(t)}",[shot,'night' if j==2 and i<6 else 'sunset' if j==2 else 'day'])
   E('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
   im=Image.open(BytesIO(pg.screenshot(type='jpeg',quality=88)));im.thumbnail((600,375))
   x=i%2*600;y=i//2*397;grid.paste(im,(x,y));pen.text((x+7,y+377),f'{j+1}.{i+1}  {shot}',fill='white')
  grid.save(out/f'outer-second-{j+1}.jpg',quality=90)
 E("Tokyo3.shot('cityRail',false);Tokyo3.mood('day')")
 clip=[]
 for k in range(14):
  E('t=>reviewStation(t)',k*1.65-7);E('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
  im=Image.open(BytesIO(pg.screenshot(type='jpeg',quality=85)));im.thumbnail((480,300));clip.append(im.copy())
 clip[0].save(out/'outer-second-arrival.webp',save_all=True,append_images=clip[1:],duration=170,loop=0)
 pg.set_viewport_size({'width':420,'height':720});E("Tokyo3.shot('park',false)");pg.screenshot(path=str(out/'outer-second-mobile.jpg'));pg.wait_for_timeout(200);results['errors']=errs
 (out/'outer-second-metrics.json').write_text(json.dumps(results,indent=2,ensure_ascii=False),encoding='utf8');print(results,flush=True);b.close()

