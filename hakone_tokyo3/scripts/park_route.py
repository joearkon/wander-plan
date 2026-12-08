import math
from urban_edge import nearest
TUNNELS=[(217,245),(300,321),(696,728),(765,785),(1072,1094)]
def route(h):
 pts=[]
 def bez(a,b,c,d,n):
  for i in range(n):
   t=i/n;s=1-t
   pts.append(tuple(s**3*A+3*s*s*t*B+3*s*t*t*C+t**3*D for A,B,C,D in zip(a,b,c,d)))
 x,y=nearest(-240)
 bez((x,y,h(x,y)+.72),(1480,-240,687),(1710,-80,711),(1730,-350,735),150)
 length=[0]
 for a,b in zip(pts,pts[1:]+[(1730,-350,723)]):length.append(length[-1]+math.dist(a[:2],b[:2]))
 start=pts[0][2]
 pts=[(x,y,start+(723-start)*length[i]/length[-1]) for i,(x,y,z) in enumerate(pts)]
 # Contour traverses connected by elliptical half-turns. Radial velocity
 # eases to zero at each tangent so the two lanes never form a cusp.
 angles=[180,305,157,317,144,310,128,270]
 radii=[(520,440),(404,342),(308,265),(233,208),(178,154),(126,112),(86,67)]
 counts=[230,210,180,145,115,105,85]
 def point(u,v):
  pts.append((2250+u,-350+v/.78,0))
 for k,((r0,r1),n) in enumerate(zip(radii,counts)):
  A,B=map(math.radians,angles[k:k+2])
  for i in range(n):
   t=i/n;a=A+(B-A)*t
   r=r0+(r1-r0)*(t-math.sin(math.tau*t)/math.tau)
   r+=min(9,r0*.027)*math.sin(math.pi*t)**2*math.sin(3*math.pi*t+.7*k)
   point(r*math.cos(a),r*math.sin(a))
  if k==6:break
  turn=(r1-radii[k+1][0])/2
  for i in range(30):
   t=i*math.pi/30;r=r1-turn+turn*math.cos(t)
   side=math.copysign(turn*math.sin(t),B-A)
   point(r*math.cos(B)-side*math.sin(B),r*math.sin(B)+side*math.cos(B))
 bez((2250,-350-67/.78,1116.16),(2289,-431,1116.16),(2287,-414,1116.16),(2287,-381,1116.16),30)
 pts.extend((2287,y,1116.16) for y in range(-381,-349,2))
 # Solve a monotone vertical profile above the actual triangulated hillside.
 for i in range(150,1424):
  x,y,_=pts[i]
  terrain=max(h(x+5*math.cos(j*math.pi/4),y+5*math.sin(j*math.pi/4)) for j in range(8))
  pts[i]=(x,y,max(pts[i-1][2],min(1116.16,terrain+3)))
 for i in range(1423,-1,-1):
  x,y,z=pts[i];d=math.dist(pts[i][:2],pts[i+1][:2])
  pts[i]=(x,y,max(z,pts[i+1][2]-.098*d))
 # Smooth vertical grade changes using a distance-weighted moving average.
 import bisect
 ds=[0]
 for a,b in zip(pts,pts[1:]):ds.append(ds[-1]+math.dist(a[:2],b[:2]))
 old=pts[:]
 def elevation(d):
  k=max(1,min(len(ds)-1,bisect.bisect_left(ds,d)))
  return old[k-1][2]+(old[k][2]-old[k-1][2])*(d-ds[k-1])/(ds[k]-ds[k-1])
 pts=[(x,y,sum(elevation(ds[i]+j*2) for j in range(-7,8))/15) for i,(x,y,z) in enumerate(old)]
 return pts

def build_road(Batch,pts,h):
 deck,steel,paint,line,road=[Batch() for _ in range(5)]
 normals=[];dist=0
 for i,(x,y,z) in enumerate(pts):
  a=pts[max(i-1,0)];b=pts[min(i+1,len(pts)-1)]
  length=math.dist(a[:2],b[:2]);nx=(a[1]-b[1])/length;ny=(b[0]-a[0])/length
  normals.append((nx,ny))
  dist+=math.dist(a,(x,y,z))
  if dist>=38 and z-h(x,y)>4:
   dist=0
   land=min(h(x+u,y+v) for u in (-3,3) for v in (-3,3))-1
   deck.box(x,y,land,3.1,3.1,z-land-1.45)
   deck.box(x,y,z-3,5.8,5.8,1.6)
  if i%2==0 and 1<i<1427:
   for s in (-4.58,4.58):steel.box(x+nx*s,y+ny*s,z+.24,.12,.12,.94)
 def strip(batch,o,w,lo,hi,start=0,end=None):
  first=len(batch.v)
  for (x,y,z),(nx,ny) in zip(pts[start:end],normals[start:end]):
   n=len(batch.v)
   batch.v.extend((x+nx*k,y+ny*k,z+a) for k,a in [(o-w/2,lo),(o+w/2,lo),(o+w/2,hi),(o-w/2,hi)])
   if n>first:
    for j in range(4):batch.f.append((n-4+j,n-4+(j+1)%4,n+(j+1)%4,n+j))
  batch.f.extend([tuple(range(first+3,first-1,-1)),tuple(range(n,n+4))])
 strip(deck,0,9.6,-1.9,-.13)
 strip(road,0,9.1,-.14,0)
 strip(line,0,.16,-.01,.023,2,1430)
 for s in (-1,1):
  strip(paint,s*3.64,.14,-.012,.026,2,1430)
  strip(deck,s*4.58,.39,-.16,.38,2,1428)
  strip(paint,s*4.51,.135,.64,.95,2,1428)
  strip(steel,s*4.58,.115,1.09,1.2,2,1428)
 # Amber reflectors and approach markings at the six switchbacks.
 for index,start in enumerate((380,620,830,1005,1150,1285)):
  for i in range(start,start+31,3):
   x,y,z=pts[i];nx,ny=normals[i];off=4.58*(-1 if index%2==0 else 1)
   line.box(x+off*nx,y+off*ny,z+1.17,.24,.24,.26)
  for i in [start-6,start-4,start-2,start+32,start+34,start+36]:
   x,y,z=pts[i];nx,ny=normals[i];side=1 if i<start else -1
   line.face([(x+nx*u*side+ny*v,y+ny*u*side-nx*v,z+.035) for u,v in [(.32,-.13),(3.35,-.13),(3.35,.13),(.32,.13)]])
 # Short covered sections: concrete arched portals inside planted cut-and-cover berms.
 turf=Batch();forest=[Batch(),Batch()]
 import random
 rng=random.Random(27)
 def tree(x,y,z,r):
  b=rng.choice(forest);n=len(b.v);H=r*rng.uniform(2.2,3.8)
  phase=x*.73+y*.27
  rings=[(0,.065),(.24,.07),(.31,.92),(.46,.64),(.49,.81),(.65,.44),(.69,.56),(1,.015)] if b==forest[0] else [(0,.06),(.31,.08),(.39,.69),(.53,1),(.69,.91),(.84,.78),(.95,.42),(1,.08)]
  for k,rad in rings:
   for j in range(7):
    a=j*math.tau/7+phase+.24*k
    w=r*rad*(.9+.15*math.sin(phase+3*a+9*k))
    b.v.append((x+w*math.cos(a)+r*.15*k*math.cos(phase),y+w*math.sin(a),z+H*(k+.045*rad*math.cos(2*a+phase))))
  for k in range(7):
   for j in range(7):
    a=n+k*7+j;c=n+k*7+(j+1)%7;b.f.append((a,c,c+7,a+7))
  b.f.extend([tuple(range(n+6,n-1,-1)),tuple(range(n+49,n+56))])
 from mathutils.kdtree import KDTree
 kd=KDTree(len(pts))
 for i,(x,y,z) in enumerate(pts):kd.insert((x,y,0),i)
 kd.balance()
 for start,end in TUNNELS:
  prev=None
  for i in range(start,end+1):
   x,y,z=pts[i];nx,ny=normals[i]
   def p(k,a):return (x+k*nx,y+k*ny,z+a)
   arch=[p(-5.25,-2)]+[p(-5.25*math.cos(j*math.pi/16),2.2+4.7*math.sin(j*math.pi/16)) for j in range(17)]+[p(5.25,-2)]
   outer=[p(31,-62),p(31,11),p(7,11),p(-8,8.6),p(-9,-62)]
   ring=arch+outer
   if prev:
    for j in range(len(ring)):
     batch=turf if j in (21,22) else deck
     batch.face([prev[j-1],prev[j],ring[j],ring[j-1]])
   if i in (start,end):deck.face(ring)
   if i%3==0:
    for lateral in (-3,6,15,26):
     X,Y,Z=p(lateral+rng.uniform(-2,2),8 if lateral<6 else 10)
     tree(X,Y,max(Z,h(X,Y)-.6),rng.uniform(3,6))
   if i%4==0:paint.box(x-8.75*nx,y-8.75*ny,z-40,1.25,1.25,48)
   if i%6==0:paint.box(x,y,z+6.72,.66,.65,.16)
   prev=ring
  for zz in range(-32,8,5):strip(paint,-8.65,1.15,zz,zz+.34,start,end+1)
 for i in range(170,1210,2):
  x,y,z=pts[i];nx,ny=normals[i]
  for k in (-19,-34,18,29,39):
   a=k+rng.uniform(-4,4);X=x+a*nx;Y=y+a*ny
   if any(s-2<i<e+2 for s,e in TUNNELS) and k>0:continue
   if kd.find((X,Y,0))[2]>12:tree(X,Y,h(X,Y)-1,rng.uniform(3,6))
 # Keep trees outside the carriageway and preserve the park sightline.
 for i in range(5300):
  X=rng.uniform(1750,2770);Y=rng.uniform(-960,212)
  r=math.hypot(X-2250,(Y+350)*.78)
  if not 100<r<480:continue
  _,idx,distance=kd.find((X,Y,0))
  if distance<16 or (distance<44 and any(s<idx<e for s,e in TUNNELS)):continue
  tree(X,Y,h(X,Y)-1,rng.uniform(4,9))
 turf.mesh('SM_Tunnel_Berm',0,'02')
 for i,b in enumerate(forest):
  obj=b.mesh('SM_Route_Cedars_'+str(i),12+i,'02')
  for face in obj.data.polygons:face.use_smooth=True
 # Rear arrival court and parking bays, separated from pedestrian deck.
 road.box(2283,-350,1115.98,39,65,.16)
 for i in range(16):paint.box(2267,-373+i*3,1116.13,5.4,.1,.04)
 for y in range(-378,-318,4):steel.box(2262,y,1116,.18,.18,.78)
 for b,m in [(deck,2),(steel,5),(paint,1),(line,7),(road,3)]:b.mesh('SM_ParkDrive_'+str(m),m,'02')
