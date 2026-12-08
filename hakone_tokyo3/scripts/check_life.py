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
 avatars=set()
 page.on('response',lambda r:avatars.add(r.url) if '/avatars/' in r.url else None)
 page.on('console',lambda m:errors.append(m.text) if 'Pedestrian fallback' in m.text else None)
 def probe(route):
  response=route.fetch()
  body=response.text().replace('const GROUPS=',"window.advanceLife=()=>updateLife(44);window.civicQA=(p,t,f)=>{shot('boulevard',false);camera.position.fromArray(p);controls.target.fromArray(t);camera.fov=f;camera.updateProjectionMatrix();controls.update()};window.reviewEstate=()=>{shot('misato',false);camera.position.set(1740,1300,-320);controls.target.set(1020,801,-1090);camera.fov=35;camera.updateProjectionMatrix();controls.update()}; const GROUPS=")
  route.fulfill(response=response,body=body)
 page.route("**/tokyo3.mjs?*",probe)
 page.goto('http://127.0.0.1:8780/tokyo3?scene=1&preset=boulevard&street=1',wait_until='domcontentloaded')
 page.wait_for_function('window.Tokyo3?.state.ready',timeout=60000)
 page.evaluate('document.body.classList.add("clean-ui")');page.wait_for_timeout(400)
 for name,js in [('bridge',"Tokyo3.shot('boulevard',false)"),('street',"Tokyo3.shot('oldstreet',false)"),('station',"civicQA([-252,673,-790],[-287,669,-819],42)"),('night',"Tokyo3.shot('boulevard',false);Tokyo3.mood('night')"),('raised','advanceLife()')]:
  page.evaluate(js)
  page.wait_for_timeout(2400 if name=='bridge' else 650)
  page.screenshot(path=str(OUT/f'match037_{name}.png'))
 print(avatars,errors)
 assert len(avatars)>=4 and not errors
 browser.close()
