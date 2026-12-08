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
 page.evaluate('Tokyo3.shot("collector_base",false)');page.wait_for_timeout(3000)
 page.screenshot(path=str(OUT/'match020_base.png'))
 page.evaluate('document.querySelector("#btn-dawn").click()');page.wait_for_timeout(300)
 page.evaluate('document.querySelector("#btn-pause").click()');page.wait_for_timeout(150)
 frozen=page.evaluate('Tokyo3.debug.collectorState');page.wait_for_timeout(350)
 assert page.evaluate('Tokyo3.state.demoPaused') and frozen==page.evaluate('Tokyo3.debug.collectorState')
 samples={}
 for t in [0,10,13,18,22,24,32,13]:
  page.evaluate('(t)=>Tokyo3.seekDawn(t)',t);page.wait_for_timeout(220)
  data=page.evaluate('Tokyo3.debug.collectorState')
  if t in samples:assert data[0]['actualNormal']==samples[t][0]['actualNormal']
  samples[t]=data
  page.screenshot(path=str(OUT/f'match020_time{t}.png'))
 for i in range(6):
  assert samples[13][i]['lensPower']==0 and samples[24][i]['lensPower']>3
  assert samples[0][i]['actualNormal'][2]<0<samples[13][i]['actualNormal'][2]
  assert samples[32][i]['actualNormal'][0]<0
 (OUT/'tracking020.json').write_text(json.dumps(dict(samples=samples,errors=errors)))
 assert not errors,errors
 browser.close()
