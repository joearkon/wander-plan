from pathlib import Path
from playwright.sync_api import sync_playwright
import sys
root=Path(__file__).resolve().parents[1]
with sync_playwright() as p:
 b=p.chromium.launch(channel='msedge',args=['--use-angle=d3d11','--no-proxy-server'])
 pg=b.new_page(viewport={'width':960,'height':660})
 errors=[]
 pg.on('pageerror',lambda e:errors.append(str(e)))
 pg.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
 def inject(route):
  res=route.fetch()
  body=res.text().replace("window.Tokyo3={","window.reviewPins=()=>Object.entries(meta.districts).filter(([id])=>['misato','park','rei'].includes(id)).map(([id,xyz])=>{let p=new THREE.Vector3(...xyz).project(camera);return [id,(p.x+1)*innerWidth/2,(1-p.y)*innerHeight/2]});window.Tokyo3={")
  route.fulfill(response=res,body=body.replace('const GROUPS=',"Object.assign(SHOTS.edge,{p:[1420,1940,-143],t:[1420,707,-210],mm:38});const GROUPS="))
 pg.route('**/tokyo3.mjs*',inject)
 pg.goto('http://127.0.0.1:8780/tokyo3?scene=1&preset=edge',wait_until='domcontentloaded')
 pg.wait_for_function('window.Tokyo3?.state.ready',timeout=90000)
 pg.evaluate('document.body.classList.add("clean-ui")')
 for shot in ['edge','park','misato','residential']:
  pg.evaluate('s=>Tokyo3.shot(s,false)',shot)
  pg.wait_for_timeout(350)
  if shot=='edge':
   pg.evaluate("""()=>{for(const [id,x,y] of reviewPins()){const el=document.createElement('div');el.className='qa-pin';el.textContent={park:'04 公园展望台',misato:'05 美里公寓',rei:'06 凌波公寓'}[id];el.style.cssText='position:fixed;z-index:9999;padding:3px 7px;color:white;background:#16242bde;border-left:3px solid #e7aa54;font:14px sans-serif;left:'+x+'px;top:'+y+'px';document.body.append(el)}}""")
  else:pg.evaluate("document.querySelectorAll('.qa-pin').forEach(e=>e.remove())")
  pg.screenshot(path=str(root/'qa'/('districts051_'+shot+'.jpg')))
 pg.goto('http://127.0.0.1:8780/tokyo3?scene=1&preset=misato&station=1',wait_until='domcontentloaded')
 pg.wait_for_function('window.Tokyo3?.state.ready',timeout=90000)
 pg.evaluate('document.body.classList.add("clean-ui")');pg.wait_for_timeout(350)
 pg.screenshot(path=str(root/'qa/districts051_station.jpg'))
 assert not errors,errors
