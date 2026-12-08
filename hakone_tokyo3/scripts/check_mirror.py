"""Actual model views for independent source comparison (no generated imagery)."""
from pathlib import Path
import json,shutil
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'qa';errors=[]
with sync_playwright() as p:
 browser=p.chromium.launch(channel='chrome',headless=True,args=['--use-angle=d3d11'])
 page=browser.new_page(viewport={'width':1600,'height':1000})
 page.on('pageerror',lambda e:(print(e.stack,flush=True),errors.append(str(e))))
 page.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
 page.on('response',lambda r:errors.append(f'HTTP {r.status}: {r.url}') if r.status>=400 else None)
 def probe(route):
  response=route.fetch()
  body=response.text().replace('const GROUPS=',"window.reviewEstate=()=>{shot('misato',false);camera.position.set(1740,1300,-320);controls.target.set(1020,801,-1090);camera.fov=35;camera.updateProjectionMatrix();controls.update()}; const GROUPS=")
  route.fulfill(response=response,body=body)
 page.route("**/tokyo3.mjs?*",probe)
 page.goto('http://127.0.0.1:8780/tokyo3?scene=1&preset=uphill&km=1.91',wait_until='domcontentloaded')
 page.wait_for_function('window.Tokyo3?.state.ready',timeout=60000)
 page.evaluate('document.body.classList.add("clean-ui")');page.wait_for_timeout(400)
 assert .28<float(page.locator('#drive-progress').input_value())<.33
 for view in ['school','park','oldstreet']:
  page.evaluate("v=>Tokyo3.shot(v,false)",view)
  for mood in (['day'] if view=='school' else ['dawn','day','sunset','night']):
   page.evaluate("s=>Tokyo3.mood(s)",mood)
   page.wait_for_timeout(500)
   page.screenshot(path=str(OUT/f'match036_{view}_{mood}.png'))
 page.evaluate("Tokyo3.mood('day');Tokyo3.cloudSky.time+=100")
 page.wait_for_timeout(480)
 page.screenshot(path=str(OUT/'match036_clouds.png'))
 assert not errors,errors
 browser.close()
