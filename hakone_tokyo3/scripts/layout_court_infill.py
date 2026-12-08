"""Fill former court reservations with neighboring, already-modeled house types."""
import json
import math
import random
from pathlib import Path
from fixed_city_blocks import build_low_city
from urban_edge import fringe, near_road
from streets import blocked
from foundation_layout import ANGLE, world, rotated

class LayoutOnly:
    def __init__(self): self.v=[]
    def face(self,*args): pass
    def box(self,*args): pass

root=Path(__file__).resolve().parents[1]
city=json.loads((root/'web/models/city.json').read_text())
lots=build_low_city(LayoutOnly(),LayoutOnly(),LayoutOnly(),city['towers'],lambda x,y:650,650)[2]
used=[(p['u'],p['v'],p['w'],p['d']) for p in lots]
rng=random.Random(174)
donors=[p for p in lots if 220<p['u']<860 and 220<p['v']<850 and 7<=p['height']<=31]
small=rng.sample([p for p in donors if 13<p['w']<21 and 13<p['d']<23],14)
large=rng.sample([p for p in donors if 28<p['w']<42 and 28<p['d']<46],8)
types=large+small
placements=[]
for q in city['square']['basins']:
    cu,cv=q['u'],q['v']
    count=0
    for pitch,templates in [(44,large),(21,small),(10,small)]:
        for u in range(189,865,pitch):
            for v in range(190,865,pitch):
                a,b=rotated(u-cu,-(v-cv),ANGLE+math.radians(8))
                if max(abs(a),abs(b))>q['top']/2+18: continue
                for p in rng.sample(templates,len(templates)):
                    w,d=p['w'],p['d']
                    if blocked(u,v,w,d,margin=3): continue
                    if any(abs(u-i)<(w+k)/2+2 and abs(v-j)<(d+l)/2+2 for i,j,k,l in used): continue
                    x,y=world(u,v)
                    def near(t):
                        a,b=rotated(x-t['x'],y-t['y'],-ANGLE)
                        return abs(a)<(t['openingW']+w)/2+10 and abs(b)<(t['openingD']+d)/2+10
                    if any(near(t) for t in city['towers']):continue
                    used.append((u,v,w,d));placements.append([u,v,types.index(p)]);count+=1;break
    print(q['id'],count)
# The north straight of the monorail runs along world y=813.
# Continue the existing avenue grid across the buildable flats on its city side.
edge_count=0
for u in range(-600,1300,22):
    for v in range(-1100,700,23):
        x,y=world(u,v)
        if not (-310<x<940 and (675<y<790 or 834<y<852)):continue
        p=rng.choice(small)
        w,d=p['w'],p['d']
        if blocked(u,v,w,d,margin=3) or near_road(x,y,math.hypot(w,d)/2):continue
        if any(abs(u-i)<(w+k)/2+3 and abs(v-j)<(d+l)/2+3 for i,j,k,l in used):continue
        if any(abs(rotated(x-t['x'],y-t['y'],-ANGLE)[0])<(t['openingW']+w)/2+18 and
               abs(rotated(x-t['x'],y-t['y'],-ANGLE)[1])<(t['openingD']+d)/2+18 for t in city['towers']):continue
        used.append((u,v,w,d));placements.append([u,v,types.index(p)]);edge_count+=1
print('North frontage',edge_count)
turns=[]
for p in lots:
    x,y=world(p['u'],p['v'])
    if x>150 and y>265 and fringe(x,y)>.57:
        angle=17*math.sin(y/93+x/122)+7*math.sin(p['u']/38)
        turns.append([round(p[k],4) for k in ('u','v','w','d')]+[round(angle,5)])
print('Aligned houses',len(turns))
data={'types':[[round(p[k],4) for k in ('u','v','w','d')] for p in types],'placements':placements,'turns':turns}
(root/'web/court_parcels.mjs').write_text('export const courtParcels='+json.dumps(data,separators=(',',':'))+';\n')
