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
  body=response.text().replace('const GROUPS=',"window.civicQA=(p,t,f)=>{shot('school',false);camera.position.fromArray(p);controls.target.fromArray(t);camera.fov=f;camera.updateProjectionMatrix();controls.update()};window.reviewEstate=()=>{shot('misato',false);camera.position.set(1740,1300,-320);controls.target.set(1020,801,-1090);camera.fov=35;camera.updateProjectionMatrix();controls.update()}; const GROUPS=")
  route.fulfill(response=response,body=body)
 page.route("**/tokyo3.mjs?*",probe)
 page.goto('http://127.0.0.1:8780/tokyo3?scene=1&preset=uphill&km=1.91',wait_until='domcontentloaded')
 page.wait_for_function('window.Tokyo3?.state.ready',timeout=60000)
 page.evaluate('document.body.classList.add("clean-ui")');page.wait_for_timeout(400)
 assert .28<float(page.locator('#drive-progress').input_value())<.33
 for p in json.loads((ROOT/'web/models/city.json').read_text('utf8'))['evaSites']:
  x,y,z=p['x'],p['y'],p['z']
  page.evaluate('([a,b])=>{Tokyo3.setLift(1);civicQA(a,b,48)}',[[x+32,y+158,z+68],[x,y,z]])
  page.wait_for_timeout(400)
  page.screenshot(path=str(OUT/('match034_'+p['id']+'.png')))
 assert not errors,errors
 browser.close()
