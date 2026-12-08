"""Parallel gallery apartments on a graded hillside."""
import math
from urban_edge import HOUSING,paths
def housing(Batch,body,stone,h,reserved,cells):
 leaves=Batch();patina=Batch();glass=Batch();roof=Batch()
 for i,(x,y,w,d,angle,floors) in enumerate(HOUSING):
  c=math.cos(math.radians(angle));s=math.sin(math.radians(angle))
  def xy(a,b):return x+c*a-s*b,y+s*a+c*b
  def box(batch,a,b,z,w,d,H):
   start=len(batch.v);batch.box(a,b,z,w,d,H)
   batch.v[start:]=[(*xy(u,v),k) for u,v,k in batch.v[start:]]
  for j in (-1,0,1):
   a=0;b=j*d/3;L=d/3-.25
   levels=floors
   heights=[]
   for dx in (-w/2-3,0,w/2+3):
    for dy in (-L/2,0,L/2):
     p=xy(a+dx,b+dy);heights.append(h(*p));reserved.update(cells(*p,13))
   bottom=min(heights)-1;z=max(heights)+.25;top=z+levels*3.15
   box(stone,a,b,bottom,w+6,L+.12,z-bottom)
   box(body,a,b,z-.05,w,L,top-z+.05)
   for side in (-1,1):
    edge=a+side*w/2
    for k in range(levels):
     zz=z+k*3.15
     box(glass,edge,b,zz+.42,.21,L-2,2.08)
     box(body,edge+side*.7,b,zz+.12,1.62,L-.7,.26)
     box(stone,edge+side*1.37,b,zz+.34,.18,L-.9,.87)
     for n in range(6):
      q=b+(n-2.5)*(L-1)/6
      box(roof,edge+side*.21,q-1,zz+.34,.19,1.01,2.23)
      box(patina,edge+side*.33,q-1.35,zz+1.31,.12,.16,.11)
      if (n+2*k+i)%4==0:
       box(body,edge+side*.41,q+.92,zz+.37,.68,.91,.65)
       for r in range(4):box(roof,edge+side*.76,q+.92,zz+.46+r*.12,.04,.75,.048)
      if (k+n)%3:
       box(patina,edge+side*1.465,q+.6,zz+.59,.04,.14,.58)
      if i==1 and j==-1 and k==3 and n==1 and side==-1:
       X,Y=xy(edge-.322,q-1);door=[X,zz+2.12,-Y,math.radians(angle)-math.pi/2]
    for n in (-1,1):
     box(patina,edge+side*1.57,b+n*L*.45,z,.15,.15,top-z+.8)
    for k in range(7):
     box(body,edge+side*.64,b+(k-3)*(L-1)/6,z+.1,1.42,.27,top-z-.2)
   if j==0:
    ex=a-w/2-3;start=xy(ex,b);land=h(*start)
    box(glass,ex,b,land-.1,.35,3,2.65)
    box(body,ex-1,b,land+2.5,2.5,5,.26)
    path=paths[i+2]
    samples=[(p[0]+(q[0]-p[0])*t/20,p[1]+(q[1]-p[1])*t/20) for p,q in zip(path,path[1:]) for t in range(21)]
    end=min(samples,key=lambda p:math.dist(start,p))
    dx,dy=end[0]-start[0],end[1]-start[1];length=math.hypot(dx,dy)
    # Terrain-sampled pedestrian steps between lower entrance and lane.
    for k in range(24):
     p=(start[0]+dx*k/24,start[1]+dy*k/24)
     reserved.update(cells(*p,4))
     ring=[(p[0]+dx*t/24-dy*r/length,p[1]+dy*t/24+dx*r/length) for t,r in [(0,-1.6),(1,-1.6),(1,1.6),(0,1.6)]]
     from foundation_layout import prism
     zs=[h(*q) for q in ring]
     prism(stone,ring,min(zs)-.3,max(zs)-min(zs)+.46)
   if j==-1:
    box(stone,0,b-L/2-.4,z,4,1,top-z+1)
    for k in range(levels):
     box(glass,0,b-L/2-.93,z+k*3.15+1,2.4,.1,1.27)
   box(roof,a,b,top-.04,w+2.9,L,.48)
   box(body,a+w*.23,b,top+.4,5,8,3)
   box(stone,a-w*.23,b+4,top+.4,3,5,1.5)
   if j==1:
    for u in (-1,1):
     for v in (-1,1):box(roof,-3+u,b-5+v,top+.4,.12,.12,1.65)
    box(body,-3,b-5,top+2,2.75,2.75,2.5)
    box(stone,-3,b-5,top+4.5,2.85,2.85,.12)
    box(patina,-4.5,b-5,top+.4,.14,.14,3.2)
    box(roof,3,b,top+3.4,.08,.08,3.4)
    box(roof,3,b,top+6.2,.06,2,.06)
    for q in range(6):box(roof,3,b-.85+q*.32,top+6.235,1-q*.06,.045,.045)
  for k in range(9):
   if (i+k)%5==0:continue
   X,Y=x+12.4,y-34+k*8
   Z=h(X,Y);patina.box(X,Y,Z-.16,.35,.35,3.6)
   H=4.6+1.4*math.sin(k*3+i)
   rows=[[(X+r*math.cos(a*.785+k),Y+r*math.sin(a*.785+k),Z+2+t*H) for a in range(8)] for t,r in [(0,.3),(.31,2.2),(.73,1.94),(1,.16)]]
   for a,b in zip(rows,rows[1:]):
    for n in range(8):leaves.face([a[n-1],a[n],b[n],b[n-1]])
   leaves.face(rows[-1]);leaves.face(rows[0][::-1])
 leaves.mesh('SM_Housing_Garden',13,'02')
 patina.mesh('SM_Housing_Patina',15,'02')
 glass.mesh('SM_Housing_Windows',5,'02')
 roof.mesh('SM_Housing_Roofs',6,'02')
 return door
