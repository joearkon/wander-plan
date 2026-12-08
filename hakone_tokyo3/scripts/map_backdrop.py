"""North-up terrain contours and OSM water using the scene projection."""
import math,json,cv2,numpy as np
from pathlib import Path
root=Path(__file__).resolve().parents[1]
def read(f):return json.loads((root/f).read_text(encoding="utf8"))
dem=read("web/models/terrain.json")
lat,lon=dem["origin"]
Y,X=np.indices((570,720),dtype=np.float32)
z=cv2.remap(np.array(dem["values"],np.float32),150+(X/3-112)/.78,150-(Y/3-59)/.78,cv2.INTER_LINEAR)
dy,dx=np.gradient(z)
shade=np.clip((dx+dy)*1.8,-10,10)
a=np.clip(np.array([55,49,29])+shade[:,:,None],0,255).astype(np.uint8)
for h in range(400,1600,100):
 contours,_=cv2.findContours((z>h).astype("uint8"),cv2.RETR_LIST,cv2.CHAIN_APPROX_SIMPLE)
 cv2.drawContours(a,contours,-1,(73,71,47),1,cv2.LINE_AA)
for e in read("data/osm.json")["elements"]:
 if e.get("tags",{}).get("natural")!="water":continue
 pts=np.array([(336+(p["lon"]-lon)*111320*math.cos(math.radians(lat))*.039,177-(p["lat"]-lat)*110540*.039) for p in e.get("geometry",[])],np.int32)
 if len(pts)>2:cv2.fillPoly(a,[pts],(127,102,44),cv2.LINE_AA)
cv2.imwrite(str(root/"web/models/area-map.png"),a)
