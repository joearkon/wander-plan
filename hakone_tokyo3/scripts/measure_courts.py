"""Full outer rim projection, including occluded corners, at QA aspect 1.6."""
import math,json,numpy as np
from pathlib import Path
root=Path(__file__).resolve().parents[1]
def unit(a):return a/np.linalg.norm(a)
for version,path in [(13,root/'archive/subject-013'),(14,root)]:
 courts=json.loads((path/'web/models/city.json').read_text())['square']['basins']
 for name,eye,target,mm in [('film',[1940,998,245],[-95,756 if version==13 else 650,66],44),('park',[2202,1121.34,350],[-80,722,164],36.5)]:
  f=unit(np.subtract(target,eye));r=unit(np.cross(f,[0,1,0]));up=np.cross(r,f)
  a=math.radians(-8);allx=[]
  for q in courts:
   half=q['top']/2+q.get('rim',12);pts=[]
   for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]:
    x,_,z=q['position']
    p=np.subtract([x+half*(i*math.cos(a)-j*math.sin(a)),650.8,z-half*(i*math.sin(a)+j*math.cos(a))],eye)
    pts.append([mm*np.dot(p,d)/(24*1.6*np.dot(p,f)) for d in (r,up)])
   allx.extend(t[0] for t in pts)
   print(version,name,q['id'],np.ptp(pts,axis=0).round(3))
  print('combined',round(np.ptp(allx),3))
