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
 version=page.evaluate('Tokyo3.debug.revision')[-3:]
 page.evaluate('Tokyo3.shot("plan",false)')
 for n in [0,55,84,92,100,55]:
  page.evaluate('(n)=>Tokyo3.setLift(n/100)',n);page.wait_for_timeout(300)
  page.screenshot(path=str(OUT/f'gate{version}_{n}.png'))
 assert not errors,errors
 browser.close()
