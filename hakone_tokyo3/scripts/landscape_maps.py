"""Local OSM closed ways, plus seamless synthetic canopy detail."""
import math,json
from pathlib import Path
import xml.etree.ElementTree as ET
import numpy as np
from scipy.ndimage import gaussian_filter as blur, maximum_filter
from PIL import Image,ImageDraw
root=Path(__file__).resolve().parents[1]
out=root/'web/models'
lat,lon=json.loads((root/'data/terrain.json').read_text())['origin']
nodes,areas={},{}
for file in sorted((root/'data').glob('*.xml')):
 for e in ET.parse(file).getroot():
  if e.tag=='node':
   nodes[e.get('id')]=((float(e.get('lon'))-lon)*111320*math.cos(math.radians(lat))/8+1024,(lat-float(e.get('lat')))*110540/8+512)
  if e.tag=='way':
   tags={t.get('v') for t in e.findall('tag') if t.get('k') in ('landuse','natural','leisure')}
   group=next((i for i,v in enumerate([{'wood','forest'},{'grassland','grass','meadow','golf_course','heath','farmland'},{'bare_rock','scree','quarry'}]) if tags&v),None)
   refs=[n.get('ref') for n in e.findall('nd')]
   if group!=None and len(refs)>3 and refs[0]==refs[-1]:areas[e.get('id')]=(group,refs)
mask=Image.new('RGB',(2048,2048))
draw=ImageDraw.Draw(mask)
counts=[0,0,0]
for i,refs in sorted(areas.values()):
 if all(n in nodes for n in refs):
  draw.polygon([nodes[n] for n in refs],fill=['red','lime','blue'][i]);counts[i]+=1
print('complete ways',counts)
mask.save(out/'cover.png')
rng=np.random.default_rng(28)
def noise(s):
 a=blur(rng.normal(size=(512,512)),s,mode='wrap')
 return a/a.std()
height=noise(4)+.42*noise(1.7)+.17*noise(.65)
shade=height*.10+(np.roll(height,(2,-2),(0,1))-height)*.17
pattern=np.stack([shade,noise(22)*.17,noise(.7)*.16],axis=-1)
Image.fromarray(np.uint8(255*np.clip(.5+pattern,0,1))).save(out/'canopy.png')
