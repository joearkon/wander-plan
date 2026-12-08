"""Actual model views for independent source comparison (no generated imagery)."""
from pathlib import Path
import json,shutil
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'qa';errors=[]
with sync_playwright() as p:
 browser=p.chromium.launch(channel='chrome',headless=True,args=['--use-angle=d3d11'])
 page=browser.new_page(viewport={'width':1600,'height':1000})
 page.on('pageerror',lambda e:(print(e.stack,flush=True),errors.append(str(e))))
 page.on('console',lambda m:errors.append(m.text) if m.type=='error' or 'Lake material unavailable' in m.text else None)
 page.on('response',lambda r:errors.append(f'HTTP {r.status}: {r.url}') if r.status>=400 else None)
 page.goto('http://127.0.0.1:8780/tokyo3?scene=1&preset=mechanism&vault=1&lift=.72',wait_until='domcontentloaded')
 try: page.wait_for_function('window.Tokyo3?.state.ready',timeout=25000)
 except: print(errors,page.locator('#loader').inner_text());raise
 page.evaluate('document.body.classList.add("clean-ui")')
 for name,v in [('shaft',.72),('spin',.72),('net',.87),('half',.90),('alloy',.925),('armor',.966),('closed',1),('reverse',.72)]:
  page.evaluate('p=>Tokyo3.setLift(p)',v)
  page.wait_for_timeout(450)
  page.screenshot(path=str(OUT/f'match041_{name}.png'))
 assert not errors,errors
 browser.close()
