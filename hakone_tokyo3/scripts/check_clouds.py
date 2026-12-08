"""Actual model views for independent source comparison (no generated imagery)."""
from pathlib import Path
import json,shutil
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'qa';errors=[]
with sync_playwright() as p:
 browser=p.chromium.launch(channel='chrome',headless=True,args=['--use-angle=d3d11'])
 page=browser.new_page(viewport={'width':1600,'height':1000})
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
 page.on('response',lambda r:errors.append(f'HTTP {r.status}: {r.url}') if r.status>=400 else None)
 page.goto('http://127.0.0.1:8780/tokyo3?scene=1&preset=oldstreet',wait_until='domcontentloaded')
 page.wait_for_function('window.Tokyo3?.state.ready',timeout=60000)
 page.evaluate('document.body.classList.add("clean-ui")');page.wait_for_timeout(400)
 page.evaluate("cloudSpeed.value='0'")
 for shot,tod,t in [('oldstreet','day',0),('oldstreet','day',35),('park','day',0),('park','sunset',0),('park','blue',0),('park','night',0)]:
  page.evaluate('([s,m,t])=>{Tokyo3.shot(s,false);Tokyo3.mood(m);Tokyo3.cloudSky.time=t}',[shot,tod,t])
  page.wait_for_timeout(360)
  page.screenshot(path=str(OUT/f'match025_{shot}{tod}{t}.png'))
 assert not errors,errors
 page.evaluate("Tokyo3.shot('oldstreet',false);Tokyo3.mood('day');cloudSpeed.value='1'")
 for mode in ['off','.65','.65','off']:
  page.evaluate('(m)=>cloudMode.value=m',mode)
  page.wait_for_timeout(650)
  values=page.evaluate('''async()=>{let a=[];for(let i=0;i<91;i++)a.push(await new Promise(requestAnimationFrame));return a.slice(1).map((v,i)=>v-a[i]);}''')
  print(mode, sum(values)/len(values),sorted(values)[85],flush=True)
 assert not errors,errors
 browser.close()
