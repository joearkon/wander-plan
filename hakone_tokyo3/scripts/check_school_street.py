from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 b=p.chromium.launch(channel='msedge',args=['--use-angle=d3d11','--no-proxy-server'])
 page=b.new_page(viewport={'width':960,'height':600});errors=[]
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
 page.goto('http://127.0.0.1:8780/tokyo3?scene=1&preset=school',wait_until='domcontentloaded')
 page.wait_for_function('window.Tokyo3?.state.ready',timeout=90000)
 page.evaluate('document.body.classList.add("clean-ui")')
 page.wait_for_timeout(500)
 page.screenshot(path=str(Path(__file__).resolve().parents[1]/'qa/school_street050.jpg'));print(page.evaluate('Tokyo3.debug.camera'))
 assert not errors,errors
