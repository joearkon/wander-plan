"""Fit scenic facades into free ground sampled from static geometry."""
import json, numpy as np
from PIL import Image
from pathlib import Path
mask=np.asarray(Image.open('qa/mask043.png'))[:,:,0]<250
def area(x,z,w,d):
 return mask[1000+z-d:1001+z+d,1000+x-w:1001+x+w]
for t in json.loads(Path('web/models/city.json').read_text('utf8'))['towers']:
 x,z=t['x']+100,80-t['y']
 area(round(.85446*x-.51952*z),round(.51952*x+.85446*z),int(t['openingW']/2)+2,int(t['openingD']/2)+2)[:]=True
area(-208,-211,38,38)[:]=True
area(152,345,15,180)[:]=True
out=[]
for axis in (0,1):
 for side,end in [(-1,780 if not axis else 815),(1,861 if not axis else 826)]:
  for along in (False,True):
   for s in ([-1,1] if along else [side]):
    for layer in range(2):
     for a in (range(190,end-3,14) if along else range(-126,127,14)):
      for depth in [5,4,3]:
       for off in range(depth+1,47):
        long=side*a if along else a
        short=s*((164 if along else end+2)+off)
        turn=axis if along else 1-axis
        x,z=(long,short) if not turn else (short,long)
        w,d=(6,depth) if not turn else (depth,6)
        lot=area(x,z,w,d)
        if lot.any():continue
        lot[:]=True
        out.append([x,z,(-s if turn else (2 if s>0 else 0)),depth,layer])
        break
       else:continue
       break
print(len(out),sum(z>826 for x,z,*_ in out))
Path('web/verges.mjs').write_text('export const lots='+json.dumps(out)+';\n')
