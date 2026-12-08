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
 page.wait_for_timeout(350)
 buttons=page.locator('[data-map-shot]')
 assert buttons.count()==8
 for button in buttons.all():
  key=button.get_attribute('data-map-shot')
  button.click()
  page.wait_for_function('(id)=>document.querySelector("[data-map-shot="+id+"]").getAttribute("aria-pressed")==="true" && document.querySelector("#camera-select").value===id',arg=key)
 page.locator('#camera-select').select_option('park');page.wait_for_timeout(1700)
 page.locator('#area-map').screenshot(path=str(OUT/'map021.png'))
 page.locator('#area-map summary').click()
 assert not page.locator('#area-map svg').is_visible()
 page.locator('#btn-store').click()
 assert page.evaluate('Tokyo3.state.goal')==1
 assert not errors,errors
 print('MAP_OK',flush=True)
 browser.close()
