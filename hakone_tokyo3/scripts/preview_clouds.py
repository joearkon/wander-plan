"""Actual model views for independent source comparison (no generated imagery)."""
from pathlib import Path
import json,shutil
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'qa';errors=[]
with sync_playwright() as p:
 browser=p.chromium.launch(channel='chrome',headless=True,args=['--use-angle=d3d11'])
 page=browser.new_page(viewport={'width':960,'height':600})
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
 page.on('response',lambda r:errors.append(f'HTTP {r.status}: {r.url}') if r.status>=400 else None)
 page.goto('http://127.0.0.1:8780/tokyo3?scene=1&preset=oldstreet',wait_until='domcontentloaded')
 page.wait_for_function('window.Tokyo3?.state.ready',timeout=60000)
 page.evaluate('document.body.classList.add("clean-ui")');page.wait_for_timeout(400)
 import subprocess
 page.evaluate("Tokyo3.shot('park',false);cloudMode.value='.54';cloudSpeed.value='5'")
 t=page.evaluate('Tokyo3.cloudSky.time')
 page.wait_for_timeout(400)
 assert page.evaluate('Tokyo3.cloudSky.time')>t
 for t in (0,6,11,18,27,32):
  page.evaluate('(t)=>Tokyo3.seekDawn(t)',t);page.wait_for_timeout(120)
 page.evaluate("Tokyo3.setLift(0);Tokyo3.mood('sunset');cloudMode.value='.65';cloudSpeed.value='0'")
 proc=subprocess.Popen(['ffmpeg','-loglevel','error','-y','-f','image2pipe','-framerate','15','-i','-','-c:v','libx264','-crf','18','-pix_fmt','yuv420p','-movflags','+faststart',str(OUT/'park-cloud025.mp4')],stdin=subprocess.PIPE)
 for i in range(120):
  page.evaluate('(t)=>Tokyo3.cloudSky.time=t',i/3)
  page.wait_for_timeout(90)
  proc.stdin.write(page.screenshot(type='jpeg',quality=97))
 assert page.evaluate('Tokyo3.cloudSky.time')==119/3
 proc.stdin.close();assert proc.wait()==0
 assert not errors,errors
 browser.close()
