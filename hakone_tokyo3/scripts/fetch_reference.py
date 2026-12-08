"""Fetch public references and actual Hakone geography. No synthetic DEM fallback."""
import concurrent.futures, io, json, math, pathlib, time, urllib.parse
import requests
import numpy as np
from PIL import Image
from bs4 import BeautifulSoup
ROOT=pathlib.Path(__file__).resolve().parents[1]
REF=ROOT/'references'; DATA=ROOT/'data'
for p in [REF,DATA,DATA/'dem_tiles']: p.mkdir(parents=True,exist_ok=True)
LAT,LON=35.2665,139.0100
MX=111320*math.cos(math.radians(LAT)); MY=110540
S=requests.Session(); S.headers['User-Agent']='WanderPlan local geographic study / public reference archive'
sources=[
 ('baidu_tokyo3','https://baike.baidu.com/item/第三新东京市/863330','用户指定二级参考，需区分TV与新剧场版'),
 ('jo_official','https://www.evangelion.jp/news/zenkirokusoft0415/','《序》官方设定集出版说明，非全书内容'),
 ('ha_official','https://www.evastore.jp/shop/g/gZ0000101/','《破》全记录全集官方出版资料，非全书内容'),
 ('hakone_map','https://www.eva-info.jp/7649','官方箱根补完地图活动公告（2019年历史资料）'),
 ('hakone_tourism','https://www.hakone.or.jp/6476','箱根官方旅游资料'),
 ('smallworlds','https://smallworlds.jp/area/eva_tokyo/','官方主题微缩展：金时山视角与城市收纳，非电影精确图纸'),
 ('owakudani','https://owakudani.com/spot/','大涌谷官方巡礼地点资料'),
 ('gsi','https://maps.gsi.go.jp/development/ichiran.html','国土地理院瓦片规范'),
]
def archive(item):
 key,url,role=item; entry=dict(id=key,url=url,role=role,accessed='2026-12-05')
 try:
  r=S.get(url,timeout=25); entry['status']=r.status_code
  if r.status_code==200:
   r.encoding=r.apparent_encoding if key=='baidu_tokyo3' else 'utf-8'
   (REF/f'{key}.html').write_text(r.text,encoding='utf8')
   soup=BeautifulSoup(r.text,'html.parser')
   for tag in soup(['script','style','nav','footer']): tag.decompose()
   txt=soup.get_text('\n',strip=True)
   (REF/f'{key}.txt').write_text(txt,encoding='utf8')
   entry['title']=soup.title.get_text() if soup.title else ''
   entry['text_chars']=len(txt)
   if key=='baidu_tokyo3' and ('百度安全验证' in txt or len(txt)<500): entry['status']='blocked-or-incomplete'
   entry['images']=[urllib.parse.urljoin(url,i.get('src','')) for i in soup.select('img[src]')][:80]
  print(key,entry['status'],entry.get('text_chars',0),flush=True)
 except Exception as e: entry['status']='unavailable';entry['error']=str(e);print(key,e,flush=True)
 return entry
def refs():
 with concurrent.futures.ThreadPoolExecutor(max_workers=5) as ex: result=list(ex.map(archive,sources))
 (REF/'sources.json').write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding='utf8')
def tilexy(lat,lon): return ((lon+180)/360*8192,(1-math.asinh(math.tan(math.radians(lat)))/math.pi)/2*8192)
def geo():
 extent=9000; step=60; n=301
 xys=[tilexy(LAT+y/MY,LON+x/MX) for y in [-extent,extent] for x in [-extent,extent]]
 needed=[(x,y) for x in range(int(min(t[0] for t in xys)),int(max(t[0] for t in xys))+1) for y in range(int(min(t[1] for t in xys)),int(max(t[1] for t in xys))+1)]
 def gettile(t):
  x,y=t;p=DATA/'dem_tiles'/f'{x}_{y}.png'
  if not p.exists():
   r=S.get(f'https://cyberjapandata.gsi.go.jp/xyz/dem_png/13/{x}/{y}.png',timeout=30);r.raise_for_status();p.write_bytes(r.content)
  a=np.asarray(Image.open(p).convert('RGB'),dtype=np.int32);v=a[:,:,0]*65536+a[:,:,1]*256+a[:,:,2]
  return t,np.where(v==8388608,np.nan,np.where(v>8388608,v-16777216,v)*.01)
 with concurrent.futures.ThreadPoolExecutor(max_workers=6) as ex: tiles=dict(ex.map(gettile,needed))
 rows=[]
 for j in range(n):
  row=[]
  for i in range(n):
   tx,ty=tilexy(LAT+(-extent+j*step)/MY,LON+(-extent+i*step)/MX)
   h=float(tiles[int(tx),int(ty)][min(255,int((ty%1)*256)),min(255,int((tx%1)*256))])
   if not np.isfinite(h): raise ValueError('DEM missing: do not invent terrain')
   row.append(round(h,2))
  rows.append(row)
 (DATA/'terrain.json').write_text(json.dumps(dict(origin=[LAT,LON],x0=-extent,y0=-extent,step=step,values=rows,vertical_scale=1,source='GSI DEM10B dem_png z13, signed centimeters; unexaggerated')),encoding='utf8')
 print('DEM',n*n,'samples',len(tiles),'tiles',min(map(min,rows)),max(map(max,rows)),flush=True)
 bbox=f'{LAT-.043},{LON-.054},{LAT+.043},{LON+.054}'
 query=f'[out:json][timeout:45];(way[highway~"primary|secondary|tertiary|residential"]({bbox});way[building]({LAT-.014},{LON-.021},{LAT+.014},{LON+.021});way[natural=water]({bbox});relation[natural=water]({bbox});node[natural=peak]({bbox}););out geom;'
 out=DATA/'osm.json'
 if not out.exists():
  for host in ['https://overpass.kumi.systems/api/interpreter','https://overpass-api.de/api/interpreter','https://overpass.private.coffee/api/interpreter']:
   try:
    r=S.get(host,params={'data':query},timeout=60);r.raise_for_status();data=r.json()
    if not data.get('elements'): raise ValueError('empty OSM')
    out.write_text(json.dumps(data,ensure_ascii=False),encoding='utf8');break
   except Exception as e: print('OSM retry',str(e)[:150],flush=True)
  else: raise RuntimeError('All real OSM endpoints failed')
 data=json.loads(out.read_text(encoding='utf8'))
 print('OSM',len(data['elements']),'features',flush=True)
 print([(e.get('tags',{}).get('name'),e.get('lat'),e.get('lon')) for e in data['elements'] if e.get('tags',{}).get('natural')=='peak'],flush=True)
if __name__=='__main__':
 import sys
 if '--refs' in sys.argv: refs()
 else: geo()
