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
 page.goto('http://127.0.0.1:8780/tokyo3?scene=1&preset=mechanism&perimeter=1&lift=.99',wait_until='domcontentloaded')
 try: page.wait_for_function('window.Tokyo3?.state.ready',timeout=25000)
 except: print(errors,page.locator('#loader').inner_text());raise
 page.evaluate('document.body.classList.add("clean-ui")')
 assert page.evaluate('Tokyo3.state.perimeter===0')
 page.evaluate("document.querySelector('#btn-store').click()")
 def snap(n):
  page.screenshot(path=str(OUT/f'match042_{n}.png'))
 for n,v in [('rig',.39),('first',.66),('full',1)]:
  page.wait_for_function(f'Tokyo3.state.perimeter>={v}',timeout=60000)
  snap(n)
 page.evaluate("Tokyo3.shot('plan',false)")
 page.wait_for_timeout(400);snap('plan')
 page.evaluate("document.querySelector('#btn-deploy').click();Tokyo3.state.speed=4")
 page.wait_for_function('Tokyo3.state.perimeter<.65')
 assert page.evaluate('Tokyo3.state.p===1')
 page.evaluate("document.querySelector('#btn-pause').click()")
 q=page.evaluate('Tokyo3.state.perimeter')
 page.wait_for_timeout(300)
 assert q==page.evaluate('Tokyo3.state.perimeter')
 page.evaluate("document.querySelector('#btn-pause').click()")
 page.wait_for_function('Tokyo3.state.p<.95')
 assert page.evaluate('Tokyo3.state.perimeter===0')
 assert not errors,errors
 browser.close()
