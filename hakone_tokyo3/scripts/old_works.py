"""Inferred renewal site and workshops on the southern edge of Area 06."""
import math,random
PIT=[(1220,348),(1320,348),(1320,390),(1220,390)]
def works(Batch,h,mat,mats,cells,reserved):
 B=[Batch() for _ in range(7)]
 earth,stone,steel,rust,ochre,glass,white=B
 def box(b,x,y,z,w,d,H):b.box(x,y,z,w,d,H)
 def pole(b,x,y,z,r,H):
  from foundation_layout import prism
  prism(b,[(x+r*math.cos(i*math.pi/8),y+r*math.sin(i*math.pi/8)) for i in range(16)],z,H)
 for x in range(1216,1535,6):
  for y in range(341,396,6):reserved.update(cells(x,y,4))
 floor=min(h(*p) for p in PIT)-4
 box(earth,1270,369,floor-1,100,42,1)
 for a,b in zip(PIT,PIT[1:]+PIT[:1]):
  n=round(math.dist(a,b)/2)
  def edge(j):return tuple(u+(v-u)*j/n for u,v in zip(a,b))
  for j in range(n):
   x,y=edge(j+.5);z=h(x,y)
   horizontal=a[1]==b[1]
   w,d=(2,.48) if horizontal else (.48,2)
   box(rust,x,y,floor,w,d,z-floor+.34)
   if j%2==0:box(steel,x,y,floor,.65,.65,z-floor+1.6)
   box(ochre if j%2 else steel,x,y,z+.7,w,d,.49)
 rng=random.Random(30)
 for j in range(32):
  x=rng.uniform(1227,1258);y=rng.uniform(356,381);r=rng.uniform(2,6)
  vs=[(x+r*math.cos(k*.785),y+r*math.sin(k*.785),floor-.05) for k in range(8)]
  for k in range(8):earth.face([vs[k-1],vs[k],(x+1,y,floor+r*.62)])
 for x in range(1282,1315,9):
  for y in (356,367,378):
   box(stone,x,y,floor,4,4,1.4)
   for s in (-.6,.6):
    for t in (-.6,.6):pole(rust,x+s,y+t,floor+1.4,.06,2)
 # Tracked excavator with a bent boom.
 for y in (367,370):box(steel,1268,y,floor,6,.72,.94)
 box(ochre,1268,368.5,floor+.94,4.9,3.2,1.25)
 box(glass,1267,367.6,floor+2,2,1.4,1.9)
 box(ochre,1267,367.6,floor+3.9,2.1,1.45,.16)
 for x,z,dx,dz in [(1267,2,-4,5),(1263,7,-3,-6)]:
  n=len(ochre.v);box(ochre,x,369,floor+z,.64,.62,1)
  for i in range(n,len(ochre.v)):
   u,v,k=ochre.v[i];t=k-floor-z
   ochre.v[i]=(u+dx*t,v,floor+z+dz*t)
 box(steel,1260,369,floor+.3,1.4,1.3,1)
 for j in range(4):
  x=1401+j*26;y=369
  z=max(h(x+12,y+18),h(x+12,y-18))
  box(stone,x,y,z-10,24,35,18)
  for s in (-1,1):
   n=len(rust.v);box(rust,x+s*6.2,y,z+8,12.4,36,.42)
   for i in range(n,len(rust.v)):
    a,b,k=rust.v[i];rust.v[i]=(a,b,k+3*(1-abs(a-x)/12.4))
   box(glass,x,y+s*17.52,z+5.5,21,.13,1.72)
   box(stone,x,y+s*17.46,z+8,12,.18,1.55)
  box(steel,x,y-17.6,z-.5,7,.25,5)
  pole(steel,x,y+8,z+10,1.1,4)
 for j in range(2):
  x=1507;y=358+j*21;z=h(x,y)
  pole(stone,x,y,z-3,8,17)
  for k in range(4):pole(rust,x,y,z+4*k,8.1,.28)
  pole(steel,x,y,z+14,8.2,.5)
  x=1522;z=h(x,y)
  for k in range(7):pole(white if k in (4,6) else rust,x,y,z-1+k*5,1.55-k*.09,5)
 for i,col in enumerate([(.19,.088,.04),(.22,.209,.177),(.047,.055,.06),(.25,.079,.035),(.73,.33,.015),(.035,.082,.11),(.58,.51,.38)]):
  mats.append(mat('M_Works_'+str(i),col))
  B[i].mesh('SM_Works_'+str(i),len(mats)-1,'02')
