"""Area 04 silhouettes inferred from miniature. Compressed scenic peak, not DEM."""
import math as m,random

def landscape(Batch,mats,mat,h,reserved,cells,roadcells):
 rng=random.Random(412)
 def loft(b,rings):
  b.face(rings[0][::-1]);b.face(rings[-1])
  for a,c in zip(rings,rings[1:]):
   for i in range(len(a)):b.face([a[i-1],a[i],c[i],c[i-1]])
 def ring(x,y,z,r,n):
  return [(x+r*m.cos(i*m.tau/n),y+r*m.sin(i*m.tau/n),z) for i in range(n)]
 dome=Batch();x,y=-965,-992;z=h(x,y)
 loft(dome,[ring(x,y,z-4,42,48),ring(x,y,z+13,42,48)]+[ring(x,y,z+14+22*m.sin(i*.13),44*m.cos(i*.13),48) for i in range(12)])
 dome.mesh('SM_Collector_District_Dome',1,'02')
 mats.append(mat('M_Distant_Basalt',(.115,.153,.225)))
 peak=Batch();snow=Batch();rings=[]
 for j,(r,z) in enumerate([(3200,200),(2100,920),(1350,1280),(800,1610),(440,1840),(145,2040),(100,2030)]):
  row=[]
  for i in range(96):
   a=i*m.tau/96;rr=.92*r*(1+.044*m.sin(i*2.7)+.032*m.cos(i*.84+j*.5))
   row.append((-6500+rr*m.cos(a),3500+rr*m.sin(a),(z*.63+90)+(48 if j==4 else 10)*m.sin(i*1.49)))
  rings.append(row)
 for j,(a,c) in enumerate(zip(rings,rings[1:])):
  for i in range(96):(snow if j>=4 else peak).face([a[i-1],a[i],c[i],c[i-1]])
 snow.face(rings[-1]);mount=peak.mesh('SM_Scenic_Distant_Peak',len(mats)-1,'01');cap=snow.mesh('SM_Scenic_Summit',2,'01')
 for obj in (mount,cap):
  for face in obj.data.polygons:face.use_smooth=True
 foliage=[Batch(),Batch()]
 def tree(x,y,H,r,near=False):
  if near and cells(x,y,r)&roadcells:return
  b=foliage[rng.randrange(2)];z=h(x,y)-1
  if abs(x+355)<42 and -945<y<-760:H*=.28;r*=.32
  profiles=[(0,.09),(.24,.12),(.36,.92),(.54,1),(.8,.78),(.94,.38),(1,.04)]
  if near:
   span=min(.74,3.8*r/H)
   profiles=[(0,.085),(1-span,.10),(1-span*.81,.63),(1-span*.57,1),
             (1-span*.32,.93),(1-span*.13,.65),(1-span*.04,.38),(1,.09)]
  for dx,dy,s in ([(0,0,1),(.42,.24,.81),(-.32,-.46,.9)] if near else [(0,0,1)]):
   loft(b,[ring(x+dx*r,y+dy*r,z+t*H*s,r*width*s,7) for t,width in profiles])
 for ix in range(-1780,1640,20):
  for iy in range(-1600,1540,20):
   x=ix+rng.uniform(-6,6);y=iy+rng.uniform(-6,6)
   from urban_edge import fringe
   if abs(x)<1080 and -844<y<845:continue
   if -1090<x<-610 and -930<y<-520 or m.hypot(x+965,y+992)<58:continue
   if abs(x-1180)<145 and abs(y+600)<120 or abs(x-1270)<90 and abs(y+80)<65:continue
   if x<-980 and y<-700 and x>-1110 and y>-920:continue
   edge=fringe(x,y)
   patch=m.sin(x/101+y/76)+m.sin(x/63-y/128)
   if rng.random()>1.05-abs(edge-1.14)*2.8+patch*.29:continue
   if cells(x,y,9)&reserved:continue
   tree(x,y,rng.uniform(17,32),rng.uniform(7,12))
 rng.seed(413)
 # Foreground trees below the terrace, leave a clear central viewing corridor.
 for i in range(240):
  d=rng.uniform(34,115);x=2202-d
  y=-350+d*rng.choice([-1,1])*rng.uniform(.28,.68)
  H=min(rng.uniform(19,32),1122-h(x,y)-d*rng.uniform(.36,.48))
  if H>6:tree(x,y,H,min(4,H*.19),True)
 # A stand of cedars below the south end screens the school retaining wall.
 for i in range(320):
  d=rng.uniform(54,84);x=2202-d;y=rng.uniform(-407,-269)
  q=(y+350)/d
  slope=.403 if -.12<q<.98 else .315
  height=1122-h(x,y)-d*(slope+rng.uniform(-.014,.053))
  if height>5:tree(x,y,height,rng.uniform(2.1,3.7),True)
 # Two scale silhouettes at the north end of the railing.
 people=Batch()
 for x,y,s in [(2192.9,-320,1),(2193.25,-321.15,.86)]:
  def part(dx,dy,profile):
   loft(people,[ring(x+s*dx,y+s*dy,1116.02+s*z,s*r,9) for z,r in profile])
  for side in (-1,1):
   part(0,side*.095,[(0,.075),(.48,.063),(.91,.094)])
   part(0,side*.19,[(.77,.04),(1.1,.06),(1.35,.078)])
  part(0,0,[(.79,.18),(1.04,.143),(1.32,.204),(1.45,.068)])
  part(-.02,0,[(1.43,.068),(1.52,.11),(1.65,.112),(1.72,.045)])
 people.mesh('SM_Terrace_Visitors',5,'02')
 for _ in range(5400):
  x=rng.uniform(731,1482);y=rng.uniform(858,1740)
  if cells(x,y,4)&reserved or (955<x<1050 and 1175<y<1325):continue
  if not (abs(x-1020)<120 or m.hypot(x-1120,y-1450)<257):continue
  tree(x,y,rng.uniform(7,16),rng.uniform(2.4,5))
 for i,b in enumerate(foliage):
  obj=b.mesh('SM_Park_Woodland_'+str(i),12+i,'02')
  for face in obj.data.polygons:face.use_smooth=True
