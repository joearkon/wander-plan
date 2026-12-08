# Generate fictional parcels, keeping mapped streets, land uses and lake clear.
from pathlib import Path
import json,math,random,xml.etree.ElementTree as ET
from shapely.geometry import Polygon,LineString
from shapely import STRtree
R=Path(__file__).resolve().parents[1]/'data'
dem=json.loads((R/'terrain.json').read_text())
lat,lon=dem['origin']
def pt(p):return ((float(p['lon'])-lon)*111320*math.cos(math.radians(lat)),(float(p['lat'])-lat)*110540)
lake=next(e for e in json.loads((R/'osm.json').read_text(encoding='utf8'))['elements'] if e['tags'].get('name')=='芦ノ湖')
avoid=[Polygon(list(map(pt,lake['geometry']))).buffer(9)]
root=ET.parse(R/'oldshore.xml')
nodes={p.get('id'):pt(p.attrib) for p in root.findall('node')}
streets=[]
for w in root.findall('way'):
 t={e.get('k'):e.get('v') for e in w.findall('tag')}
 p=[nodes[n.get('ref')] for n in w.findall('nd')]
 if len(p)<2:continue
 if 'highway' in t or 'waterway' in t:
  l=LineString(p);kind=t.get('highway')
  width={'primary':13,'secondary':10,'tertiary':8,'trunk':13}.get(kind,5)
  avoid.append(l.buffer(width/2+1.3))
  if kind in ('primary','secondary','tertiary','residential','unclassified','service','trunk'):streets.append((l,width))
 if len(p)>3 and p[0]==p[-1] and (set(t)&{'building','amenity','leisure','natural','tourism'} or t.get('landuse') in ['forest','cemetery']):avoid.append(Polygon(p).buffer(1.4))
tree=STRtree(avoid);placed=[];out=[];rng=random.Random(22)
for l,w in streets:
 for i in range(3,int(l.length),5):
  a=l.interpolate(i);b=l.interpolate(i+2);ang=math.atan2(b.y-a.y,b.x-a.x)
  c,s=math.cos(ang),math.sin(ang)
  for side in (-1,1):
   u,v=rng.uniform(3,5),rng.uniform(3.5,6)
   off=side*(w/2+v+rng.uniform(2,7))
   x,y=a.x-s*off,a.y+c*off
   if not(1050<x<1830 and -8750<y<-7860):continue
   ring=[(x+c*j-s*k,y+s*j+c*k) for j,k in [(-u,-v),(u,-v),(u,v),(-u,v)]]
   p=Polygon(ring)
   if len(tree.query(p,predicate='intersects')) or any(abs(x-X)+abs(y-Y)<25 and p.distance(q)<1.35 for X,Y,q in placed):continue
   placed.append((x,y,p));out.append([ring,rng.choice([4.2,6.3,7.2,9.4])])
(R/'infill02.json').write_text(json.dumps(out))
print(len(out))
