"""Render the miniature's reference frames beside the corresponding local views."""
import argparse
import io
import subprocess
from pathlib import Path
from PIL import Image, ImageDraw, ImageOps
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
VIDEO = Path.home() / 'Desktop' / '屏幕录制 2026-12-05 212901.mp4'
VIEWS = [(0,'Balcony'),(6,'Apartment and hall'),(12,'Station street'),(14,'Slope fortifications'),(17,'Terraced works'),
         (20,'Apron'),(29,'Viaduct and skyline'),(35,'Collectors, skyline and depot'),(36,'Depot detail'),(40,'Depot and road'),(46,'Stepped mounts above parked trains'),
         (53,'Estate'),(60,'Apartment windows'),(61,'Estate and railway'),(72,'Estate facade'),(80,'Market and ridge'),(83,'Field approach'),(85,'Shopping street to school'),(88,'Pool and classroom wing'),(125,'Shopping street')]
def reference(second):
    png = subprocess.check_output(['ffmpeg','-loglevel','error','-ss',str(second),'-i',str(VIDEO),
                                   '-frames:v','1','-f','image2pipe','-vcodec','png','-'])
    return Image.open(io.BytesIO(png)).convert('RGB')
def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('frames',type=int,nargs='*')
    args=parser.parse_args()
    chosen=[v for v in VIEWS if not args.frames or v[0] in args.frames]
    errors=[]
    with sync_playwright() as pw:
        browser=pw.chromium.launch(channel='msedge',args=['--no-proxy-server'])
        for sec,name in chosen:
            page=browser.new_page(viewport={'width':808,'height':452},device_scale_factor=1)
            page.on('pageerror',lambda exc:errors.append(str(exc)))
            page.on('console',lambda msg:errors.append(msg.text) if msg.type=='error' else None)
            params='preset=misato&sweep=1&frame='+str(sec)
            if sec==60: params='preset=residential&window=1'
            if sec==125: params='preset=residential&shops=1'
            page.goto('http://127.0.0.1:8780/tokyo3?scene=1&'+params,wait_until='domcontentloaded')
            page.wait_for_function('window.Tokyo3?.state.ready',timeout=90000)
            page.evaluate('document.body.classList.add("clean-ui")')
            page.wait_for_timeout(450)
            actual=Image.open(io.BytesIO(page.screenshot())).convert('RGB')
            page.close()
            panel=Image.new('RGB',(1212,370),'#202830')
            panel.paste(ImageOps.fit(reference(sec),(606,339)),(0,27))
            panel.paste(ImageOps.fit(actual,(606,339)),(606,27))
            title=f'{sec//60:02}:{sec%60:02}    {name}'
            d=ImageDraw.Draw(panel);d.text((10,7),title+'  /  MINIATURE',fill='white');d.text((616,7),title+'  /  LOCAL',fill='white')
            panel.save(ROOT/'qa'/f'district054_{sec:03}.jpg',quality=93)
        browser.close()
    if errors:raise RuntimeError(errors)
    panels={s:ROOT/'qa'/f'district054_{s:03}.jpg' for s,_ in VIEWS}
    if all(p.exists() for p in panels.values()):
        for group,indices in [('residential',[0,6,12,53,61,72,85,125]),('rail',[14,17,20,29,35,36,40])]:
            sheet=Image.new('RGB',(900,len(indices)*275))
            for row,i in enumerate(indices):sheet.paste(Image.open(panels[i]).resize((900,275)),(0,row*275))
            sheet.save(ROOT/'qa'/f'district054_{group}.jpg',quality=92)
if __name__=='__main__':main()
