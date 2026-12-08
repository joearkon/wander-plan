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
 for name,p,t,f in [
  ('shops',[1034,903,-1327],[1061,902,-1343],37),
  ('station',[958,683,-767],[1004,670,-814],42),
  ('gate',[1148,905,-1326],[1156,904,-1381],37)]:
  page.evaluate("([p,t,f])=>civicQA(p,t,f)",[p,t,f])
  page.wait_for_timeout(330)
  page.screenshot(path=str(OUT/f'match031_{name}.png'))
 assert page.evaluate("""async()=>{const {progress:p}=await import('/civic.mjs?v=031c');
 return [91,94].every(d=>p(4,d)===0&&p(d+12,d)===1&&Math.abs(p(8+d/2,d)-.5)<1e-6&&p(2*d+16,d)===0)}""")
 assert not errors,errors
 browser.close()
