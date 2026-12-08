"""Heightfield contact AO, parcel palette index, and skyline occlusion.
Run bake_city_geometry.py in Blender first. One texel per 1.25 m."""
import numpy as np,cv2
from pathlib import Path
root=Path(__file__).resolve().parents[1]
layers={}
for name in ('lift','fixed'):
 t=np.load(root/'qa'/('roof_'+name+'.npy'))
 h=np.zeros((2048,2048),np.float32)
 z=t[:,:,2].mean(1)-650
 pix=np.rint(t[:,:,:2]*[.8,-.8]+1023.5).astype('int32')
 for i in z.argsort():cv2.fillConvexPoly(h,pix[i],float(z[i]))
 assert (h>0).sum()>20000
 layers[name]=h
 mask=(h>0).astype('uint8')
 dist,ids=cv2.distanceTransformWithLabels(1-mask,cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_CCOMP)
 shade=.48*np.exp(-dist/2.6)+.32*cv2.GaussianBlur(mask.astype('float32'),(0,0),12)
 tint=np.random.default_rng(30).random(ids.max()+1)[ids]
 # Horizon visibility estimate in eight directions at four scales.
 occ=np.zeros_like(h)
 for a in np.arange(8)*np.pi/4:
  high=np.zeros_like(h)
  for r in (3,8,20,42):
   dh=np.roll(h,(round(r*np.sin(a)),round(r*np.cos(a))),(0,1))-h
   high=np.maximum(high,dh/(r*1.25))
  occ+=high/np.sqrt(1+high*high)/8
 rgb=np.stack([1-shade,tint,1-occ*.73],axis=-1)
 cv2.imwrite(str(root/'web/models'/('city_'+name+'.png')),np.uint8(np.clip(rgb[:,:,::-1],0,1)*255))

import json
idx=np.zeros_like(h)
for t in json.loads((root/'web/models/city.json').read_text('utf8'))['towers']:
 c,s=np.cos(t['angle']),np.sin(t['angle'])
 ring=[]
 for x,y in [(-1,-1),(1,-1),(1,1),(-1,1)]:
  x*=t['openingW']/2;y*=t['openingD']/2
  ring.append([1023.5+.8*(t['x']+c*x-s*y),1023.5-.8*(t['y']+s*x+c*y)])
 cv2.fillConvexPoly(idx,np.rint(ring).astype('int32'),t['id']*25)
cv2.imwrite(str(root/'web/models/reflect.png'),np.uint8(np.clip(np.stack([idx,layers['lift']*.5,layers['fixed']],axis=-1),0,255)))
from bake_west_parcel import bake
bake(root/'web/models')
