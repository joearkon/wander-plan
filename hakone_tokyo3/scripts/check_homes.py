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
 page.goto('http://127.0.0.1:8780/tokyo3?scene=1&preset=park&tod=night',wait_until='domcontentloaded')
 page.wait_for_function('window.Tokyo3?.state.ready',timeout=60000)
 page.evaluate('document.body.classList.add("clean-ui")');page.wait_for_timeout(400)
 page.evaluate('''async()=>{cloudSpeed.value='0';window.level=(await import('/home_lights.mjs?v=027')).homeLight;}''')
 for shot in ['park','neighborhood','residential','oldstreet','newcity','oldtown']:
  page.evaluate('s=>Tokyo3.shot(s,false)',shot)
  page.wait_for_timeout(350)
  page.screenshot(path=str(OUT/f'match026_{shot}.png'))
 page.evaluate("Tokyo3.shot('park',false);Tokyo3.setLift(1)")
 page.wait_for_timeout(350)
 page.screenshot(path=str(OUT/'match026_stored.png'))
 assert page.evaluate('level.value')==1
 page.evaluate('Tokyo3.seekDawn(32)')
 page.wait_for_timeout(300)
 assert page.evaluate('level.value')==0
 assert not errors,errors
 browser.close()
