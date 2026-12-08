import os,json,pathlib,sys,time
from playwright.sync_api import sync_playwright
base=os.environ.get('WANDER_BASE_URL','http://127.0.0.1:8786').rstrip('/')
ROOT=pathlib.Path(__file__).resolve().parents[1];OUT=ROOT/'qa';OUT.mkdir(exist_ok=True)
errors=[];requests=[];results={}
with sync_playwright() as p:
 browser=p.chromium.launch(channel='chrome',headless=True,args=['--use-angle=d3d11','--autoplay-policy=no-user-gesture-required'])
 page=browser.new_page(viewport={'width':1600,'height':1000},device_scale_factor=1)
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
 page.on('response',lambda r:requests.append({'url':r.url,'status':r.status}) if r.status>=400 else None)
 page.goto(f'{base}/tokyo3?scene=1',wait_until='domcontentloaded')
 page.wait_for_function('window.Tokyo3?.state.ready',timeout=60000)
 page.wait_for_timeout(1500)
 results['initial']=page.evaluate('Tokyo3.debug');assert results['initial']['revision']=='subject-027'
 page.screenshot(path=str(OUT/'desktop_hillside.png'))
 page.locator('#btn-hide').click();page.screenshot(path=str(OUT/'desktop_clean.png'));page.locator('#btn-restore-ui').click()
 for shot in ['boulevard','mechanism','plan','reverse','facade','roof','park','misato','residential','school','newcity','watercity','oldtown','collectors']:
  page.evaluate('(s)=>Tokyo3.shot(s,false)',shot);page.wait_for_timeout(400);page.screenshot(path=str(OUT/f'desktop_{shot}.png'));results[shot]=page.evaluate('Tokyo3.debug')
 page.evaluate('Tokyo3.shot("mechanism",false);Tokyo3.setLift(.6)');page.wait_for_timeout(400);page.screenshot(path=str(OUT/'mechanism_mid.png'))
 for value in [0,.5,.9,1,0]:
  page.evaluate('(p)=>Tokyo3.setLift(p)',value);r=page.evaluate('Tokyo3.debug');assert len(r['towers'])==9 and r['hatches']==18 and r['buildingCount']==57 and r['movingBatchCount']==2
  assert all(t['visible'] and t['scale']==[1,1,1] for t in r['towers'])
  if value==1:assert all(t['y']<550 for t in r['towers'])
  results[f'lift_{value}']=r
 page.evaluate('Tokyo3.shot("hillside",false);Tokyo3.setLift(1)');page.wait_for_timeout(400);page.screenshot(path=str(OUT/'desktop_retracted.png'))
 # Exercise real UI reverse while mid-descent, then pause/seek and reset.
 page.locator('#btn-reset').click();page.locator('#btn-store').click();page.wait_for_timeout(1600)
 a=page.evaluate('Tokyo3.state.p');page.locator('#btn-deploy').click();page.wait_for_timeout(700);b=page.evaluate('Tokyo3.state.p');assert b<a
 page.locator('#btn-pause').click();a=page.evaluate('Tokyo3.state.p');page.wait_for_timeout(500);assert page.evaluate('Tokyo3.state.p')==a
 page.locator('#btn-reset').click();page.wait_for_timeout(1800)
 for dims,tag in [({'width':390,'height':844},'mobile_portrait'),({'width':844,'height':390},'mobile_landscape')]:
  page.set_viewport_size(dims);page.wait_for_timeout(800);page.screenshot(path=str(OUT/f'{tag}.png'))
  page.evaluate('document.body.classList.add("clean-ui")');page.screenshot(path=str(OUT/f'{tag}_clean.png'));page.evaluate('document.body.classList.remove("clean-ui")')
  if tag=='mobile_portrait':
   page.locator('.hud-top [data-splang=en]').click();assert page.evaluate('Tokyo3.state.lang')=='en';page.locator('.hud-top [data-splang=zh]').click()
   page.locator('[data-panel="lift-panel"]').click();page.screenshot(path=str(OUT/'mobile_controls.png'));page.locator('[data-panel="lift-panel"]').click()
 page.set_viewport_size({'width':1600,'height':1000});page.evaluate('Tokyo3.shot("hillside",false);Tokyo3.mood("sunset")');page.wait_for_timeout(500);page.screenshot(path=str(OUT/'desktop_sunset.png'))
 page.evaluate('Tokyo3.seekDawn(0)');assert page.evaluate('Tokyo3.state.p')==1
 page.evaluate('Tokyo3.seekDawn(32)');assert page.evaluate('Tokyo3.state.p')==0
 results['final']=page.evaluate('Tokyo3.debug');results['errors']=errors;results['http_errors']=requests
 # Enter through the current city poster in the shared dock.
 page.goto(f'{base}/tokyo3',wait_until='domcontentloaded');page.wait_for_function('window.Tokyo3?.state.ready');page.locator('.sp-wp-card.current').click();assert page.locator('#intro').evaluate('(e)=>e.classList.contains("hidden")')
 results['intro_entry']=True
 browser.close()
(OUT/'browser_report.json').write_text(json.dumps(results,indent=2),encoding='utf8')
print(json.dumps(results,indent=2));assert not errors and not requests
