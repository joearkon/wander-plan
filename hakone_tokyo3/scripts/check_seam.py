"""Actual model views for independent source comparison (no generated imagery)."""
from pathlib import Path
import json,shutil
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'qa';errors=[]
with sync_playwright() as p:
 browser=p.chromium.launch(channel='chrome',headless=True,args=['--use-angle=d3d11'])
 page=browser.new_page(viewport={'width':1600,'height':1000})
 page.on('pageerror',lambda e:(print(e.stack,flush=True),errors.append(str(e))))
 page.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
 page.on('response',lambda r:errors.append(f'HTTP {r.status}: {r.url}') if r.status>=400 else None)
 def probe(route):
  response=route.fetch()
  body=response.text().replace('const GROUPS=',"window.civicQA=(p,t,f)=>{shot('school',false);camera.position.fromArray(p);controls.target.fromArray(t);camera.fov=f;camera.updateProjectionMatrix();controls.update()};window.reviewEstate=()=>{shot('misato',false);camera.position.set(1740,1300,-320);controls.target.set(1020,801,-1090);camera.fov=35;camera.updateProjectionMatrix();controls.update()}; const GROUPS=")
  body=body.replace('stitchGround(g,o.name);', '''stitchGround(g,o.name);
   if(/^SM_(GSI_Hakone_Terrain|Engineered_Ground_With_Actual_Vault_Openings)/.test(o.name)){
    const pos=g.attributes.position, edges=[[],[],[],[]];
    if(o.name.startsWith('SM_Engineered_Ground')){
      window.maxFoundationError=0;
      for(let j=0;j<pos.count;j++)
        window.maxFoundationError=Math.max(window.maxFoundationError,Math.abs(pos.getY(j)-650));
    }
    for(let j=0;j<pos.count;j++){
     const x=pos.getX(j),y=pos.getY(j),z=pos.getZ(j);
     if(Math.abs(x)===1080&&Math.abs(z)<=840)edges[x>0?0:1].push([z,y]);
     if(Math.abs(z)===840&&Math.abs(x)<=1080)edges[z>0?2:3].push([x,y]);
    }
    (window.edges??=[]).push(edges);
   }''')
  route.fulfill(response=response,body=body)
 page.route("**/tokyo3.mjs?*",probe)
 page.goto('http://127.0.0.1:8780/tokyo3?scene=1&preset=uphill&km=1.91',wait_until='domcontentloaded')
 page.wait_for_function('window.Tokyo3?.state.ready',timeout=60000)
 page.evaluate('document.body.classList.add("clean-ui")');page.wait_for_timeout(400)
 assert .28<float(page.locator('#drive-progress').input_value())<.33
 meshes=page.evaluate('window.edges')
 assert page.evaluate("window.maxFoundationError")<.05, "Neighbouring terrain grading warped the vault foundation"
 assert len(meshes)==2
 for edges in meshes:
  for pts,bound in zip(edges,[840,840,1080,1080]):
   assert min(t for t,y in pts)==-bound and max(t for t,y in pts)==bound
   assert all(y==650 for t,y in pts)
 for name,x,z in [('east',1080,-480),('west',-1080,-200),('north',650,-840),('south',350,840)]:
  p=[x*.74,890,z] if abs(x)==1080 else [x,890,z*.67]
  page.evaluate("([p,t])=>civicQA(p,t,46)",[p,[x,650,z]])
  page.wait_for_timeout(380)
  page.screenshot(path=str(OUT/f'match033_{name}.png'))
 assert not errors,errors
 browser.close()
