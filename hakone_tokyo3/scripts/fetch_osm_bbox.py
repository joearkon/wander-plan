"""Read-only OSM map API fallback when Overpass is unavailable. Cached small requests."""
from pathlib import Path
import requests,xml.etree.ElementTree as ET,json,time
ROOT=Path(__file__).resolve().parents[1];DATA=ROOT/'data'
S=requests.Session();S.headers['User-Agent']='WanderPlan/1.0 (https://github.com/joearkon/wander-plan; local Hakone geographic study)'
nodes={};ways={};relations={}
def fetch(bbox,depth=0):
 key='_'.join(str(x) for x in bbox);path=DATA/f'osm_{key}.xml'
 if not path.exists():
  r=S.get('https://api.openstreetmap.org/api/0.6/map',params={'bbox':','.join(map(str,bbox))},timeout=40)
  if r.status_code==400 and 'too many nodes' in r.text and depth<3:
   a,b,c,d=bbox;m=(b+d)/2
   fetch((a,b,c,m),depth+1);fetch((a,m,c,d),depth+1);return
  r.raise_for_status();path.write_bytes(r.content)
 root=ET.fromstring(path.read_bytes())
 for n in root.findall('node'): nodes[int(n.attrib['id'])]=n
 for w in root.findall('way'): ways[int(w.attrib['id'])]=w
 for r in root.findall('relation'): relations[int(r.attrib['id'])]=r
 print(key,len(root),flush=True)
for box in [(138.985,35.254,139.035,35.276),(138.985,35.276,139.035,35.295),(138.980,35.225,139.025,35.254),(138.980,35.207,139.025,35.225)]:fetch(box)
def tags(e):return {t.attrib['k']:t.attrib['v'] for t in e.findall('tag')}
out=[]
for i,r in relations.items():
 t=tags(r)
 if t.get('natural')!='water' or t.get('name')!='芦ノ湖':continue
 rings=[]
 for member in r.findall('member'):
  if member.attrib.get('role')!='outer':continue
  way=ways.get(int(member.attrib['ref']))
  if way is not None:rings.append([int(n.attrib['ref']) for n in way.findall('nd')])
 while len(rings)>1:
  a=rings.pop(0);found=False
  for j,b in enumerate(rings):
   if a[-1]==b[0]:a+=b[1:]
   elif a[-1]==b[-1]:a+=b[-2::-1]
   elif a[0]==b[-1]:a=b[:-1]+a
   elif a[0]==b[0]:a=b[:0:-1]+a
   else:continue
   rings.pop(j);rings.insert(0,a);found=True;break
  if not found:raise RuntimeError('Incomplete Lake Ashi outer ring; fetch missing member ways')
 if rings and rings[0][0]==rings[0][-1]:
  out.append(dict(type='way',id=-i,tags=t,geometry=[dict(lat=float(nodes[n].attrib['lat']),lon=float(nodes[n].attrib['lon'])) for n in rings[0]]))
 else:raise RuntimeError('Lake Ashi boundary not closed')
for i,n in nodes.items():
 t=tags(n)
 if t.get('natural')=='peak':out.append(dict(type='node',id=i,lat=float(n.attrib['lat']),lon=float(n.attrib['lon']),tags=t))
for i,w in ways.items():
 t=tags(w)
 if 'highway' not in t and 'building' not in t and t.get('natural')!='water':continue
 geom=[]
 for n in w.findall('nd'):
  nn=nodes.get(int(n.attrib['ref']))
  if nn is not None:geom.append(dict(lat=float(nn.attrib['lat']),lon=float(nn.attrib['lon'])))
 if len(geom)>1:out.append(dict(type='way',id=i,tags=t,geometry=geom))
(DATA/'osm.json').write_text(json.dumps(dict(source='OpenStreetMap v0.6 map API; cached XML bbox requests',elements=out),ensure_ascii=False),encoding='utf8')
print('Saved',len(out),'features; peaks:',[(e['tags'].get('name'),e.get('lat'),e.get('lon')) for e in out if e['type']=='node'],flush=True)
