"""Inferred street-front houses; mapped lots and carriageways take precedence."""
import math, random
from foundation_layout import prism
from oldstreet import roof
def streetscape(Batch,paths,h,cells,reserved,mapped,glass,tile,paint):
 rng=random.Random(29)
 wall=[Batch() for _ in range(3)]
 curb,metal,awn=Batch(),Batch(),Batch()
 seg=[]
 for i,path in enumerate(paths[1:],1):
  for (x,y),(a,b) in zip(path,path[1:]):
   L=math.hypot(a-x,b-y)
   if L:seg.append((x,y,(a-x)/L,(b-y)/L,L,5.5 if i==1 else 3))
 def gap(X,Y,line):
  a,b,c,s,L,w=line
  t=max(0,min(L,(X-a)*c+(Y-b)*s))
  return math.hypot(X-a-c*t,Y-b-s*t)-w
 lots=[]
 for line in seg:
  x,y,c,s,L,lane=line
  def pt(u,v):return x+c*u-s*v,y+s*u+c*v
  def ring(u,v,w,d):
   return [pt(u+a*w/2,v+b*d/2) for a,b in [(-1,-1),(1,-1),(1,1),(-1,1)]]
  def box(batch,u,v,w,d,z,H):prism(batch,ring(u,v,w,d),z,H)
  def ribbon(batch,u,v,w,d,z):
   batch.face([(a,b,h(a,b)+z) for a,b in ring(u,v,w,d)])
  for side in (-1,1):
   for t in range(6,int(L)-4,4):
    v=side*(lane+.76);X,Y=pt(t,v)
    if min(gap(X,Y,k) for k in seg if k!=line)<3.4:continue
    ribbon(curb,t,v,4,1.52,.81)
    ribbon(paint,t,side*(lane-.26),4,.12,.70)
    if t%40==14 and side==1:
     z=h(X,Y)
     box(metal,t,v,.14,.14,z,6.7)
     box(metal,t,v-.7,.12,1.49,z+6.6,.15)
     box(paint,t,v-1.33,.34,.73,z+6.54,.16)
   if side==1 and L>68:
    for j in range(-3,4):ribbon(paint,10,j*.75,2.5,.40,.74)
   for row in (0,1):
    for t in range(7,int(L),9):
     w=rng.uniform(8,14);d=rng.uniform(7,11)
     v=side*(lane+4+d/2+row*18+rng.random()*2)
     X,Y=pt(t,v);R=math.hypot(w,d)/2+.65
     if X<1120 or (1240<X<1542 and 394<Y<606):continue
     if abs(X-1270)<102 and -130<Y<10:continue
     if cells(X,Y,R)&mapped:continue
     if any(math.hypot(X-a,Y-b)<R+r for a,b,r in lots):continue
     if any(gap(X,Y,k)<R+1.65 for k in seg if k!=line):continue
     p=ring(t,v,w,d);zs=[h(*q) for q in p]
     if max(zs)-min(zs)>4.7:continue
     lots.append((X,Y,R));reserved.update(cells(X,Y,R+2))
     n=rng.choice([2,2,2,3,4]);base=max(zs)+.14;top=base+n*3
     body=rng.choice(wall)
     prism(curb,p,min(zs)-.35,base-min(zs)+.35)
     prism(body,p,base,n*3)
     box(tile,t,v,w+.6,d+.6,top,.43)
     if n==2:roof(body,tile,p,top,len(lots))
     else:box(body,t+w*.24,v,2.6,3,top+.4,1.65)
     for f in range(n):
      z=base+3*f
      for a in (-1,1):
       for j in (-1,1):
        box(glass,t+j*w*.25,v+a*d/2,w*.33,.12,z+.69,1.71)
        box(glass,t+a*w/2,v+j*d*.23,.13,d*.22,z+.93,1.22)
      front=v-side*d/2
      if f:
       box(curb,t,front-side*.48,w*.89,1.12,z,.17)
       box(metal,t,front-side*.98,w*.87,.1,z+.19,.78)
      else:
       box(metal,t,front,.98,.16,z,2.2)
       box(awn if len(lots)%6==0 else tile,t,front-side*.56,w*.9,1.28,z+2.45,.22)
       rise=max(.15,base-h(*pt(t,front-side)))
       for step in range(6):
        box(curb,t,front-side*(.2+step*.38),1.48,.39,base-rise-.6,.6+rise*(6-step)/6)
 for i,b in enumerate(wall):b.mesh('SM_Estate_Homes_'+str(i),[1,2,15][i],'02')
 curb.mesh('SM_Estate_Walks',2,'02')
 metal.mesh('SM_Estate_Rails',5,'02')
 awn.mesh('SM_Estate_Awnings',7,'02')
 print('ESTATE_LOTS',len(lots),flush=True)
