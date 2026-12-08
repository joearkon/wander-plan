"""Details inferred from miniature frames 005, 090 and 181."""
import math
def districts(Batch,mat,mats,hz,cz):
 colors=[('Clay',(.40,.134,.080)),('Cream',(.84,.67,.42)),('Pool',(.02,.34,.63)),('Sand',(.54,.38,.235)),('Fence',(.044,.22,.16))]
 clay,cream,pool,sand,green=range(len(mats),len(mats)+5)
 mats.extend(mat('M_District_'+n,c) for n,c in colors)
 matte=len(mats);mats.append(mat("M_Roof_Matte",(.095,.103,.114)))
 B={};X,Y,Z=1270,-80,hz
 def batch(m):
  if m not in B:B[m]=Batch()
  return B[m]
 def box(m,x,y,z,w,d,h):batch(matte if m==6 and min(w,d)>3 and h<1 else m).box(X+x,Y+y,Z+z,w,d,h)
 def profile(m,x,y,z,w,poly):
  rings=[[(X+x+u,Y+y+a,Z+z+b) for a,b in poly] for u in (-w/2,w/2)]
  b=batch(matte if m==6 else m);a,c=rings;b.face(a[::-1]);b.face(c)
  for j in range(len(a)):b.face([a[j-1],a[j],c[j],c[j-1]])
 def tree(x,y,r=2):
  box(15,x,y,0,.35,.35,3)
  b=batch(13);rings=[]
  for zz,rr in [(1,.24),(2.6,r),(5,r*.86),(8,.12)]:
   rings.append([(X+x+rr*math.cos(j*math.pi/4),Y+y+rr*math.sin(j*math.pi/4),Z+zz) for j in range(8)])
  b.face(rings[0][::-1]);b.face(rings[-1])
  for a,c in zip(rings,rings[1:]):
   for j in range(8):b.face([a[j-1],a[j],c[j],c[j-1]])
 def fence(x,y,z,w,d,H,m):
  for axis,L in [(0,w),(1,d)]:
   for s in [-1,1]:
    a=x+(s*w/2 if axis else 0);b=y+(0 if axis else s*d/2)
    for k in range(int(L)+1):
     r=.095 if k%3==0 else .021
     box(m,a+(0 if axis else k-L/2),b+(k-L/2 if axis else 0),z,r,r,H)
    for k in range(6):box(m,a,b,z+H*k/5,.04 if axis else L,L if axis else .04,.045)
 # Misato: continuous balcony ribbons, three stepped upper floors and pitched partitions.
 box(3,0,0,0,130,82,.14)
 for k in range(12):
  z=.13+k*3.35;d=28-5.8*max(0,k-8)
  box(clay,0,0,z,62,d,3.36)
  for side in (-1,1):
   y=side*d/2
   box(clay,0,y+side*1.4,z,62,3.04,.28)
   box(clay,0,y+side*2.78,z+.24,62,.23,1.08)
   box(2,0,y+side*2.8,z+1.32,62,.26,.08)
   for i in range(16):
    x=(i-7.5)*3.76
    box(6,x,y,z+.37,3.28,.17,2.36)
    box(2,x,y+side*.104,z+.39,.066,.08,2.35)
    if (i+k)%5==0:box(1,x,y+side*.52,z+.28,1.11,.66,.76)
 for x in [-31,-20,-11,6,19,31]:
  profile(clay,x,0,.09,.73,[(-17.4,0),(17.4,0),(17.4,28.2),(6.5,41),(-6.5,41),(-17.4,28.2)])
 profile(clay,1,-21,.13,15,[(-6,0),(6,0),(6,9),(0,13),(-6,9)])
 box(6,1,-27,.2,5,.19,3.4);box(2,1,-28,3.5,7,2.5,.32)
 for s in (-1,1):
  for y in range(-30,35,6):tree(s*38,y,1.65)
  for y in range(-31,33,3):box(1,s*54,y,.14,5.5,.11,.02)
 for side in (-1,1):
  for k in range(11):
   z=.3+k*3.35
   box(6,31.38*side,0,z+.45,.12,7,2.35)
   box(clay,31.87*side,0,z,1.19,8,.24)
   box(clay,32.38*side,0,z+.2,.15,8,1.02)
   for y in (-9,9):
    if k<9:box(6,31.39*side,y,z+1,.13,.85,1.25)
  for k in (0,2,5,8,9,14,18):
   x=side*54;y=-29.5+k*3
   box(1 if k%3 else 8,x,y,.48,4.24,1.79,.74)
   box(6,x,y,1.2,2.58,1.62,.49)
   box(2,x,y,1.66,2.38,1.6,.11)
   for a in (-1.28,1.28):box(5,x+a,y,.14,.51,1.81,.55)
 for x in (-4,1,6):box(6,x,-27.03,6,.85,.15,1.62)
 for x in range(-25,30,8):box(2,x,0,40.31,3,3,1.16)
 # Local streets and neighbours on the graded bench.
 for side in (-1,1):
  box(3,side*67,4,-.08,7,88,.19)
  for y in range(-36,41,7):box(1,side*67,y,.12,.13,3,.025)
 box(3,0,48,-.08,141,8,.19)
 for j,(x,y,w,d,n) in enumerate([(-84,21,17,27,4),(84,-19,18,22,3),(83,21,17,26,5),(-49,67,26,17,4),(-14,68,21,16,2),(21,67,29,18,5),(55,68,23,18,3)]):
  H=n*3.1
  box(cream if j%2 else 2,x,y,-.4,w,d,H+.4)
  box(6,x,y,H,w+.5,d+.5,.35)
  box(2,x+3,y,H+.35,4,5,2.3)
  for k in range(n):
   for a in (-1,1):
    box(1,x,y+a*(d/2+.5),k*3.1,w,1.22,.21)
    box(2,x,y+a*(d/2+1),k*3.1+.2,w,.14,.91)
    for b in range(5):
     box(6,x+(b-2)*w/5,y+a*d/2,k*3.1+.45,w*.15,.14,2.12)
     box(6,x+a*w/2,y+(b-2)*d/5,k*3.1+.95,.12,1.42,1.35)
 for s in (-1,1):
  box(2,s*22,-26,.12,21,6,.49)
  box(13,s*22,-26,.61,20.6,5.6,.6)
  for j in range(4):tree(s*(14+j*5),-26,1.55)
  for j in range(9):tree(s*(5+j*6),36,2.2)
 for j in range(6):box(1,1,-31-j*1.25,.145,4,.58,.02)
 for k in range(9,12):
  for x in (-26,-15,-5,12,25):
   y=-(28-5.8*(k-8))/2-1.9
   box(2,x,y,k*3.35+.42,1.75,.62,.49)
   box(13,x,y,k*3.35+.91,1.69,.57,.98)
 # School: two classroom wings, rooftop fences, gym and fenced swimming pool.
 X,Y,Z=1120,1450,cz
 box(sand,-32,-11,.01,143,119,.12)
 for x,y,w,d,H in [(20,66,161,19,15.6),(75,10,22,94,15.6),(98,13,13,18,20)]:
  box(cream,x,y,-.03,w,d,H)
  box(2,x,y,H-.06,w+.45,d+.45,.27)
  fence(x,y,H+.2,w-1,d-1,1.65,green)
  for axis,L in [(0,w),(1,d)]:
   for s in (-1,1):
    for k in range(4):
     for j in range(int(L/4)):
      u=(j-(int(L/4)-1)/2)*4
      a=x+(s*w/2 if axis else u);b=y+(u if axis else s*d/2)
      box(6,a,b,k*3.8+1,.19 if axis else 3.58,3.58 if axis else .19,2.14)
      box(1,a,b,k*3.8+1,.24 if axis else .1,.1 if axis else .24,2.15)
 box(cream,75,40,15.7,12,8,4)
 box(6,75,35.97,15.84,1.9,.19,2.52)
 box(2,75,40,19.68,12.4,8.4,.36)
 for x in (-38,-33,-28,37,42,47):box(2,x,67,15.8,3,5,1.5)

 box(cream,83,-39,0,6,8,19);box(2,83,-43,3.1,9,5,.32)
 profile(cream,-88,64,0,41,[(-15,0),(15,0),(15,9),(0,13),(-15,9)])
 profile(6,-88,64,9,42,[(-16,0),(0,4.3),(16,0),(16,.4),(0,4.7),(-16,.4)])
 box(cream,63,-62,0,37,24,1.1);box(pool,63,-62,1.1,25,15,.07)
 fence(63,-62,1.1,36,23,2.45,green)
 for j in range(6):box(1,76.1,-68.25+j*2.5,1.13,.62,.62,.43)
 box(cream,88,-61,0,8,23,3.7)
 box(green,88,-61,3.65,8.5,23.5,.35)
 for j in range(1,6):box(1,63,-69.5+j*2.5,1.18,25,.09,.05)
 for s in (-1,1):
  box(1,-32+s*50,-10,.13,.16,64,.022)
  box(1,-32,-10+s*32,.13,100,.16,.022)
  for a in (-1,1):box(1,-32+s*50,-10+a*3.66,.13,.12,.12,2.44)
  box(1,-32+s*50,-10,2.54,.12,7.45,.12)
 box(1,-32,-10,.13,.17,64,.023)
 for s in (-1,1):
  x=-32+s*50
  box(1,x-s*16.5,-10,.134,.18,40,.03)
  for a in (-1,1):
   box(1,x-s*8.25,-10+a*20,.134,16.5,.18,.03)
   box(1,x+s*1,-10+a*3.66,2.54,2,.10,.10)
  for j in range(31):box(green,x+s*2,-13.66+j*.244,.14,.036,.036,2.45)
  for j in range(11):box(green,x+s*2,-10,.14+j*.244,.036,7.32,.036)
 import random
 rng=random.Random(304)
 for j in range(56):
  x,y=(rng.uniform(-78,15),rng.uniform(-36,16)) if j<22 else (-17+j%9*1.65+rng.random()*.3,29+j//9*2)
  for s in (-1,1):
   box(6,x+s*.1,y,.13,.14,.18,.76)
   box(cream,x+s*.23,y,.92,.09,.12,.4)
  box(1 if j>=11 else pool,x,y,.86,.37,.24,.57)
  box(cream,x,y,1.42,.21,.21,.23)
  box(5,x,y,1.58,.23,.22,.13)
 for x in range(-105,109,8):
  if abs(x-38)>6:tree(x,-85)
 for y in range(-70,50,8):tree(-110,y)
 # Terrace furniture and coin-operated binoculars, kept off the principal sightline.
 X,Y,Z=2250,-350,1116.04
 for y in (-27,-15,14,26):
  for s in (-1,1):box(5,-38,y+s*.78,0,.45,.09,.44)
  for k in range(4):box(15,-38.24+k*.14,y,.43,.125,2,.065)
  box(15,-37.72,y,.55,.09,2,.37)
 for y in (-22,24):
  box(5,-56,y,0,.29,.29,1.17)
  for s in (-1,1):box(7,-56,y+s*.112,1.17,.56,.21,.23)
 for y,xs in [(-32,(-17,7)),(32,(-29,-5))]:
  for x in xs:tree(x,y)
 for m,b in B.items():b.mesh('SM_District_'+str(m),m,'02')
