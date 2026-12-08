"""Inferred hillside facade. School and central district remain separate."""
import math,random
def ridge(Batch,h):
 terrain,wall,steel,paint=Batch(),Batch(),Batch(),Batch()
 def smooth(t):
  t=max(0,min(1,t));return t*t*(3-2*t)
 def peak(x,y):
  d=smooth((x-690)/175)*smooth((1001-x)/19)*smooth((1660-y)/169)
  return h(x,y)-1+d*(91+8*math.sin(x*.048+y*.035)+5*math.cos(y*.071)+5*math.sin(x*.081))
 def foot(x):return 1416-139*smooth((abs(x-960)-21)/38)
 def ground(x,y):
  if y>=1416:return peak(x,y)
  t=smooth((y-foot(x))/max(.01,1416-foot(x)))
  return h(x,y)-1+t*(peak(x,1416)-h(x,1416)+1)
 xs=sorted(set(list(range(690,1002,5))+[939,981,1001]))
 def strip(x):
  out=[]
  for j in range(21):
   t=j/20;y=foot(x)+(1416-foot(x))*t
   z=h(x,y)-1+smooth(t)*(peak(x,1416)-h(x,1416)+1)
   out.append((x,y,z))
  for y in range(1421,1662,5):out.append((x,y,peak(x,y)))
  return out
 for a,b in zip(xs,xs[1:]):
  l,r=strip(a),strip(b)
  mouth=a>=939 and b<=981
  if mouth:terrain.face([(a,1416,968),(b,1416,968),r[20],l[20]])
  for j in range(20 if mouth else 0,len(l)-1):
   terrain.face([l[j],r[j],r[j+1],l[j+1]])
 obj=terrain.mesh('SM_School_Rock_Ridge',0,'02')
 for p in obj.data.polygons:p.use_smooth=True
 for s in (-1,1):
  x=960+s*21
  wall.box(x,1416,898,3,7,70)
  steel.box(x-s*1.35,1415,899,.52,6.8,67)
  for k in range(11):paint.box(x,1412.46,900+k*1.3,2,.12,.52)
  lid=Batch();X=960+s*9.72
  lid.box(X,1418,899,19.36,1.9,67)
  for k in range(8):
   lid.box(X,1416.92,899.12+k*8.32,18.98,.34,8.1)
  lid.mesh('SM_Eva_S_Cover_'+('L' if s<0 else 'R'),2,'02')
  steel.box(960+s*21.5,1440,799,1,48,166)
  steel.box(960,1440+s*24.5,799,44,1,100)
 wall.box(960,1415,966,46,8,3)
 steel.box(960,1411,966,43,.27,.64)
 wall.box(960,1406,898,40,19.92,1.14)
 for b,m in [(wall,2),(steel,5),(paint,7)]:b.mesh('SM_Eva_S_Portal_'+str(m),m,'02')
 rng=random.Random(36);trees=[Batch(),Batch()]
 for _ in range(2400):
  x=rng.uniform(704,993);y=rng.uniform(1285,1645)
  if abs(x-960)<25 and y<1423 or y<foot(x):continue
  z=ground(x,y)
  if z<h(x,y)+2 or abs(ground(x+1,y)-z)>1.6:continue
  r=rng.uniform(2.6,5);H=r*rng.uniform(2.1,3.6);b=rng.choice(trees)
  rings=[[(x+r*w*math.cos(i*math.pi/4+k),y+r*w*math.sin(i*math.pi/4+k),z-1.3+H*k) for i in range(8)] for k,w in [(0,.09),(.32,.17),(.47,1),(.76,.82),(1,.08)]]
  for a,c in zip(rings,rings[1:]):
   for i in range(8):b.face([a[i-1],a[i],c[i],c[i-1]])
  b.face(rings[-1]);b.face(rings[0][::-1])
 for i,b in enumerate(trees):
  o=b.mesh('SM_School_Ridge_Trees_'+str(i),12+i,'02')
  for p in o.data.polygons:p.use_smooth=True
