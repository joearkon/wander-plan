"""Rebake contact shading and reflection heights for the three H infill roofs."""
import json
from pathlib import Path
import cv2
import numpy as np
from central_layout import annexes
from bake_west_parcel import write_parcel_maps

models=Path(__file__).resolve().parents[1]/'web/models'
tower=next(t for t in json.loads((models/'city.json').read_text())['towers'] if t['label']=='H')
c,s=np.cos(tower['angle']),np.sin(tower['angle'])
def pixels(local):
    xy=local @ np.array([[c,s],[-s,c]])+[tower['x'],tower['y']]
    return np.rint(xy*[.8,-.8]+1023.5).astype(np.int32)

reflection=cv2.imread(str(models/'reflect.png'))
contact=cv2.imread(str(models/'city_lift.png'))
height=reflection[:,:,1].astype(np.float32)*2
def roof(x,y,w,d,h):
    poly=[x,y]+np.array([[-1,-1],[1,-1],[1,1],[-1,1]])*[w/2,d/2]
    cv2.fillConvexPoly(height,pixels(poly),h)

lots=annexes(tower)
for i in (5,11,14,18,29):
    x,y,w,d,_=lots[i-1]
    roof(x,y,w+2,d+2,0)
for x,y,w,d,h,step in [(35,-117,45,30,96,False),(103,3,32,30,118,False),(-99,-28,42,27,139,True)]:
    roof(x,y,w,d,h*.64 if step else h-9)
    if step:
        x-=w*.13
        w*=.74
        roof(x,y,w,d,h-9)
    roof(x-w*.06,y+d*.03,w*.63,d*.63,h-1)
write_parcel_maps(models,tower,pixels,height,contact,reflection)
