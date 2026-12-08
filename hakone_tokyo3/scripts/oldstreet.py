import math,xml.etree.ElementTree as ET
def shore_ways(path):
 root=ET.parse(path);nodes={n.get("id"):dict(lat=float(n.get("lat")),lon=float(n.get("lon"))) for n in root.findall("node")}
 out=[]
 for w in root.findall("way"):
  tags={t.get("k"):t.get("v") for t in w.findall("tag")}
  if not ("building" in tags or "highway" in tags):continue
  pts=[nodes[p.get("ref")] for p in w.findall("nd")]
  if not pts or min(p["lat"] for p in pts)<35.1852 or max(p["lat"] for p in pts)>35.207:continue
  out.append(dict(tags=tags,geometry=pts,id=int(w.get("id")),south=True))
 return out

def roof(white,dark,ring,z,i):
 if len(ring)!=4:return
 if math.dist(*ring[:2])>math.dist(*ring[1:3]):ring=ring[1:]+ring[:1]
 a,b,c,d=[(*p,z+.4) for p in ring]
 rise=min(3.3,math.dist(a,b)*.25)
 if i%4==0:
  white.box(sum(p[0] for p in ring)/4,sum(p[1] for p in ring)/4,z+.4,rise,rise,1.4)
  return
 def mid(a,b):return ((a[0]+b[0])/2,(a[1]+b[1])/2,z+.45+rise)
 u,v=mid(a,b),mid(c,d)
 for poly in [[a,b,u],[d,v,c],[a,u,v,d],[b,c,v,u],[a,d,c,b]]:dark.face(poly)

def street(Batch):
 from mathutils import Vector
 wall,tile,metal,wood,road=[Batch() for _ in range(5)]
 def pipe(a,b,r,m=metal):
  a,b=Vector(a),Vector(b);q=(b-a).to_track_quat('Z','Y')
  rings=[[tuple(p+q@Vector((r*math.cos(k*math.tau/8),r*math.sin(k*math.tau/8),0))) for k in range(8)] for p in [a,b]]
  A,B=rings;m.face(A[::-1]);m.face(B)
  for k in range(8):m.face([A[k-1],A[k],B[k],B[k-1]])
 road.box(0,0,-.26,13,136,.52)
 for s in [-1,1]:
  wall.box(s*7,0,-.12,2,134,.52)
  for i in range(8):
   x=s*14;y=-49+i*14;h=([6,7,6,10,8,13,9,7] if s<0 else [8,12,9,6,11,8,14,6])[i]
   wall.box(x,y,-.4,12,12,h+.4)
   tile.box(x,y,h-.06,12.6,12.6,.53)
   if h<=8:
    roof(wall,tile,[(x+a,y+b) for a,b in [(-6.3,-6.3),(6.3,-6.3),(6.3,6.3),(-6.3,6.3)]],h,1)
    pipe((x,y-6.41,h+3.61),(x,y+6.41,h+3.61),.18,tile)
    for side in (-1,1):
     pipe((x,y-6.38,h+3.55),(x+6.37*side,y-6.38,h+.38),.14,wood)
     pipe((x+6.3*side,y-6.3,h+.34),(x+6.3*side,y+6.3,h+.34),.11)
    for k in range(19):
     for side in (-1,1):pipe((x,y-6+k*.66,h+3.62),(x+6.3*side,y-6+k*.66,h+.46),.066)
   else:
    pipe((x,y,h+.43),(x,y,h+2.84),1.18)
    a=x-s*4.85
    pipe((a,y-4,h+.43),(a,y-4,h+3.91),.053)
    pipe((a,y-5,h+3.58),(a,y-3,h+3.58),.036)
    for k in range(7):pipe((a-.43,y-5+k*.29,h+3.59),(a+.43,y-5+k*.29,h+3.59),.026)
    for k in range(2):
     metal.box(a,y+k*2.2,h+.4,1.24,1.61,1.23)
     pipe((a,y+k*2.2,h+1.59),(a,y+k*2.2,h+1.75),.51,tile)
    for k in range(17):metal.box(x-5.6+k*.7,y-5.9,h+.42,.075,.08,1.15)
    metal.box(x,y-5.9,h+1.5,11.5,.12,.11)
   for level in range(1,h-1,3):
    for u in [-3.8,0,3.8]:
     tile.box(x+u,y-6,level,2.9,.16,1.61)
     tile.box(s*8,y+u,level,.16,2.9,1.61)
     wood.box(s*7.88,y+u,level,.17,.09,1.65)
     wood.box(x+u,y-6.13,level,.1,.16,1.65)
   wood.box(s*7.52,y,2.82,1.18,11,.33)
 for i in range(5):
  x=-6.5;y=-51+i*26
  pipe((x,y,.2),(x,y,13.5),.18)
  metal.box(x,y,12.7,2.5,.16,.13)
  for u in [-.45,.45]:pipe((x+u,y,10.1),(x+u,y,11.25),.31)
  for u in [-1,0,1]:
   pipe((x+u,y,12.79),(x+u,y,13.21),.09,wall)
   if i<4:
    def point(k):return (x+u,y+26*k/12,13.2-.68*math.sin(math.pi*k/12))
    for k in range(12):pipe(point(k),point(k+1),.039)
  if i==0:
   for u in [0,.32]:
    def feed(k):return (x+14.5*k/16,y+60*k/16,11.8+u-.6*k/16-.63*math.sin(math.pi*k/16))
    for k in range(16):pipe(feed(k),feed(k+1),.031)
 # Pair of tiled gables across the far end of the shopping lane.
 for x,h in [(-8,12.4),(3,11.2)]:
  y=77
  wall.box(x,y,-.3,10,12,h+.3)
  tile.box(x,y,h-.1,10.6,12.6,.54)
  roof(wall,tile,[(x+a,y+b) for a,b in [(-5.3,-6.3),(5.3,-6.3),(5.3,6.3),(-5.3,6.3)]],h,1)
  for side in (-1,1):
   pipe((x,y-6.38,h+3.1),(x+5.34*side,y-6.38,h+.41),.18,wood)
   for k in range(17):pipe((x,y-6+k*.75,h+3.12),(x+5.3*side,y-6+k*.75,h+.47),.09)
  for z in [1,4,7]:
   tile.box(x,y-6,z,8,.2,1.9)
   for k in range(7):wood.box(x+k-3,y-6.12,z,.11,.13,1.9)
 metal.box(8.04,-13,0,.24,.38,14.5)
 tile.box(7.04,-13,8.05,1.84,.58,6.64)
 tile.box(7.04,-13,4.35,1.45,.48,3.54)
 for zz in (6.3,8.5,13.85):pipe((7.84,-13,zz),(8.25,-13,zz),.1)
 for i in range(5):
  y=-51+26*i
  for zz in [8.5,9.2,10.1,11.2,12.15]:
   pipe((-6.5,y,zz),(-6.5,y,zz+.09),.224)
  for s in [-1,1]:
   for u in [0,.12,.24]:pipe((-6.5+s,y,12.84+u),(-6.5+s,y,12.91+u),.125,wall)
   pipe((-6.5,y,12),(-6.5+s,y,12.7),.045)
   for k in range(12):
    def lead(j):return (-6.5+s*(.46+.54*j/12),y-.38*math.sin(math.pi*j/12),11.2+2*j/12)
    pipe(lead(k),lead(k+1),.024)
  if i in (0,2,3):
   for m in range(2):
    for k in range(18):
     def drop(j):return (-6.5+14.6*j/18,y+14*j/18,8.7+.18*m-1.9*j/18-.65*math.sin(math.pi*j/18))
     pipe(drop(k),drop(k+1),.024)
 for b,m in [(wall,1),(tile,6),(metal,5),(wood,15),(road,3)]:
  b.mesh('SM_Approach_'+str(m),m,'02',(-360,-980,650))
