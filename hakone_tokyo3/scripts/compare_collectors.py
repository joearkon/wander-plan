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
 for old in [True,False]:
  for resource in ['models/city.json','models/tokyo3.glb','solar.mjs']:
   pattern='**/'+resource+'*'
   if old:
    def serve(route,request,path=ROOT/'archive/subject-009/web'/resource):route.fulfill(path=str(path),content_type='text/javascript' if path.suffix=='.mjs' else 'application/octet-stream')
    page.route(pattern,serve)
   else:page.unroute(pattern)
  page.goto('http://127.0.0.1:8780/tokyo3?scene=1&preset=collectors&tod=dawn',wait_until='domcontentloaded')
  page.wait_for_function('Tokyo3.state.ready',timeout=60000)
  page.evaluate('document.body.classList.add("clean-ui")')
  page.wait_for_timeout(1200)
  assert len(page.evaluate('Tokyo3.debug.collectorState'))==(4 if old else 6)
  page.screenshot(path=str(OUT/('before010.png' if old else 'match010_collectors.png')))
 for t in [0,13,20,32]:
  page.evaluate('(t)=>Tokyo3.seekDawn(t)',t);page.wait_for_timeout(1500)
  page.screenshot(path=str(OUT/f'dawn010_{t}.png'))
 print(errors,flush=True)
 assert not errors
 browser.close()
