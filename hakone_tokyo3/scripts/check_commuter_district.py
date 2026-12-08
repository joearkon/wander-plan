from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image,ImageDraw
root=Path(__file__).resolve().parents[1]
views=[('rear','misato&rear=1'),('rail','residential&line=1'),('shops','residential&shops=1'),('campus','school&campus=1'),('park','park'),('school','school'),('rei','residential'),('misato','misato'),('old','misato')]
errors=[]
with sync_playwright() as p:
 b=p.chromium.launch(channel='msedge',args=['--use-angle=d3d11','--no-proxy-server'])
 for id,preset in views:
  pg=b.new_page(viewport={'width':900,'height':600})
  pg.on('pageerror',lambda e:errors.append(str(e)));pg.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
  pg.on('response',lambda r:errors.append(str(r.status)+' '+r.url) if r.status>=400 else None)
  url='/edition051/tokyo3.html' if id=='old' else '/tokyo3'
  pg.goto('http://127.0.0.1:8780'+url+'?scene=1&preset='+preset,wait_until='domcontentloaded')
  pg.wait_for_function('window.Tokyo3?.state.ready',timeout=90000);pg.evaluate('document.body.classList.add("clean-ui")');pg.wait_for_timeout(420)
  pg.screenshot(path=str(root/'qa'/('commute052_'+id+'.jpg')))
  pg.close()
 assert not errors,errors
out=Image.new('RGB',(1000,564));d=ImageDraw.Draw(out)
for i,(name,_) in enumerate(views):
 x=i%4*250;y=i//4*188;out.paste(Image.open(root/'qa'/('commute052_'+name+'.jpg')).resize((250,167)),(x,y));d.text((x,y+169),name)
out.save(root/'qa/commute052_sheet.jpg')
