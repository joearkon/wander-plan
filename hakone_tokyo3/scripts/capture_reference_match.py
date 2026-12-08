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
 page.goto('http://127.0.0.1:8780/tokyo3?scene=1&preset=park',wait_until='domcontentloaded')
 page.wait_for_function('window.Tokyo3?.state.ready',timeout=60000)
 page.evaluate('document.body.classList.add("clean-ui")');page.wait_for_timeout(400)
 for value,name in [(0,'deployed'),(.5,'mid'),(1,'stored')]:
  page.evaluate('(p)=>Tokyo3.setLift(p)',value);page.wait_for_timeout(200)
  page.screenshot(path=str(OUT/f'match027_{name}.png'))
  total,above=page.evaluate('Tokyo3.debug.signals')
  assert total>0 and (value!=1 or above==0) and (value!=0 or above==total)
 page.evaluate('Tokyo3.shot("plan",false)');page.wait_for_timeout(200);page.screenshot(path=str(OUT/'match027_plan_stored.png'))
 page.evaluate('Tokyo3.setLift(0)');page.wait_for_timeout(200);page.screenshot(path=str(OUT/'match027_plan_deployed.png'))
 for view,tod in [('annex','day'),('oldtown','day'),('oldstreet','day'),('park_lake','day'),('newcity','dawn'),('watercity','day'),('collector_base','dawn'),('westcrowns','day'),('crowns','day'),('residential','day'),('edge','day'),('film','day'),('evening','sunset'),('miniature','day'),('collectors','dawn'),('collector_detail','dawn'),('park','night'),('neighborhood','day')]:
  page.evaluate(f'Tokyo3.shot("{view}",false);Tokyo3.mood("{tod}")');page.wait_for_timeout(3200 if view.startswith("collector") else 350)
  page.screenshot(path=str(OUT/f'match027_{view}.png'))
 page.evaluate('Tokyo3.shot("film",false)')
 for v in [.42,.63,.84,1]:
  page.evaluate('(v)=>Tokyo3.setLift(v)',v);page.wait_for_timeout(250)
  if v>=.84:assert page.evaluate('Tokyo3.debug.signals[1]')==0
  page.screenshot(path=str(OUT/f'match027_film_{int(v*100)}.png'))
 page.evaluate('Tokyo3.setLift(0)')
 page.evaluate('Tokyo3.shot("roof",false)');page.wait_for_timeout(300);page.screenshot(path=str(OUT/'match027_roof.png'))
 page.evaluate('Tokyo3.shot("reverse",false)');page.wait_for_timeout(200);page.screenshot(path=str(OUT/'match027_reverse.png'))
 page.evaluate('Tokyo3.shot("park",false);document.body.classList.remove("clean-ui")')
 state=page.evaluate('Tokyo3.debug');assert state['revision']=='subject-027'
 (OUT/'reference_match027.json').write_text(json.dumps({'state':state,'errors':errors},indent=2),encoding='utf8')
 browser.close()
assert not errors,errors
print('REFERENCE_MATCH_ERRORS',errors,flush=True)
