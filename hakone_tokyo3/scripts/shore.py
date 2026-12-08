"""Inferred lakefront district, dimensions in metres. North is +Y."""
from solar_collectors import CENTERS,opening
from foundation_layout import subtract
from math import sin,cos,tau
import random

def build_shore(Batch):
 b=[Batch() for _ in range(15)]
 rng=random.Random(702)
 def box(m,x,y,z,w,d,h):b[m].box(x,y,z,w,d,h)
 def roundbody(m,x,y,z,profile,n=16):
  rings=[[(x+r*cos(i*tau/n),y+r*sin(i*tau/n),z+h) for i in range(n)] for r,h in profile]
  b[m].face(rings[0][::-1]);b[m].face(rings[-1])
  for a,c in zip(rings,rings[1:]):
   for j in range(n):b[m].face([a[j-1],a[j],c[j],c[j-1]])
 def square(r):return [(-2075+i*r,-2692+j*r) for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]]
 polys=[[(-2220,-2940),(-1620,-2940),(-1620,-2460),(-2220,-2460)]]
 for hole in [square(65)]+[opening(*p) for p in CENTERS]:
  polys=[q for p in polys for q in subtract(p,hole)]
 for p in polys:b[2].face([(x,y,737) for x,y in p])
 rings=[[(x,y,z) for x,y in square(r)] for r,z in [(65,737),(58,738),(52,732),(51,727),(44,727),(41,719)]]
 for m,a,c in zip([1,8,5,2,5],rings,rings[1:]):
  for j in range(4):b[m].face([a[j-1],a[j],c[j],c[j-1]])
 b[6].face(rings[-1])
 for x in [-2208,-1986,-1728,-1632]:
  box(3,x,-2700,736.91,11,480,.44)
  for y in range(-2930,-2465,12):box(1,x,y,737.34,.25,5,.04)
 for y in [-2925,-2575,-2473]:box(3,-1920,y,736.92,600,12,.46)
 for y in [-2789,-2687]:
  box(3,-1857,y,737,252,6,.29)
 def house(x,y,w,d,h,z=737):
  box(1,x,y,z-.1,w,d,h+.1)
  for i in range(3,int(h)-1,4):
   box(6,x,y,z+i,w+.22,d*.76,1.65)
   box(6,x,y,z+i,w*.81,d+.24,1.65)
  box(5,x,y,z+h-.05,w-.95,d-.95,.51)
  for side in [-1,1]:
   box(1,x+side*(w/2-.32),y,z+h-.08,.58,d,1.4)
   box(1,x,y+side*(d/2-.31),z+h-.09,w-1.25,.56,1.37)
  box(2,x-w*.25,y,z+h+.42,w*.25,d*.58,2.8)
  for s in [-1,1]:
   r=min(w,d)*.128
   roundbody(8,x+w*.18,y+s*d*.2,z+h+.42,[(r,0),(r,1.4)])
   roundbody(5,x+w*.18,y+s*d*.2,z+h+1.8,[(r*.83,0),(r*.83,.19)])
 for i,(x,y) in enumerate(CENTERS):
  for sign in (-1,1):house(x+sign*34,y+sign*35,12,13,6+i%3*3)
  box(8,x,y+41,737.1,6,9,1.35)
 for i in range(11):
  for j in range(2):
   house(-1700+39*j,-2893+i*28,26,20,rng.choice([9,14,18,24,32]))
 for x in range(-2183,-1640,32):
  if min(abs(x-v) for v in [-1986,-1728,-1632])<21:continue
  for y in (-2544,-2501):house(x,y,rng.randrange(17,26),30,rng.choice([13,17,24,34,53]))
 for y in range(-2740,-2600,30):house(-2172,y,32,22,rng.randrange(10,27))
 box(0,-2098,-2840,736.95,193,137,.25)
 for i in range(330):
  x=rng.uniform(-2190,-2007);y=rng.uniform(-2904,-2778);r=rng.uniform(3,7)
  roundbody(rng.choice([12,13,14]),x,y,737,[(.45,0),(.45,3),(r,6),(r*.78,6+r),(.28,8+r)],7)
 # Pier to the circular lake terminal, supported below water level.
 box(2,-2090,-2964,733.8,22,82,3.65)
 for s in (-1,1):box(1,-2090+s*10,-2967,737.4,.65,66,1.3)
 for y in [-2955,-2984]:box(5,-2090,y,718,15,6,16)
 x,y=-2090,-3070
 for m,profile in [(5,[(72,716),(79,733)]),(2,[(79,732.9),(81,737.5)]),(6,[(64,737.4),(61,749)]),(1,[(65,748.9),(64,751),(58,756),(46,762),(30,766),(12,768),(.6,768.4)])]:
  roundbody(m,x,y,0,profile,96)
 for i in range(48):
  a=tau*i/48
  roundbody(1,x+63*cos(a),y+63*sin(a),737.45,[(.91,0),(.91,12)],8)
 for i in (-1,1):
  box(2,x+i*56,y-95,720,42,92,17.4)
  house(x+i*56,y-103,32,49,11,737.4)
 for i,part in enumerate(b):part.mesh('SM_Lakeside_07_08_'+str(i),i,'02')
