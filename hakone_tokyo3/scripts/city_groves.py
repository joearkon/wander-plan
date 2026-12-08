"""Clustered permanent green belts. Reject plots, rims, collectors and avenues."""
import math, random
from foundation_layout import CROSS_STREET,world,rotated,ANGLE,COURTS_UV
from fixed_basins import COURT_ANGLE,width

def plant(Batch,records,sites,h,base):
 rng=random.Random(909)
 leaves=[Batch() for _ in range(3)]
 stats=dict(trees=0,shrubs=0)
 occupied=set()
 for b in records:
  a,d=b['w']/2+6,b['d']/2+6
  for i in range(math.floor((b['u']-a)/10),math.ceil((b['u']+a)/10)):
   for j in range(math.floor((b['v']-d)/10),math.ceil((b['v']+d)/10)):occupied.add((i,j))
 for i in range(-150,151):
  for j in range(-150,151):
   if (i,j) in occupied:continue
   u,v=10*i+rng.uniform(1,9),10*j+rng.uniform(1,9)
   from streets import blocked
   if blocked(u,v,9,9):continue
   x,y=world(u,v)
   from urban_edge import near_road,fringe
   if abs(x+360)<30 and abs(y+975)<89:continue
   if near_road(x,y,6):continue
   if abs(x)>1070 or abs(y)>825:continue
   if min(abs(u),abs(v))<171 and max(abs(u),abs(v))<945:continue
   if u>150 and v>150 and any(min(abs(u-k),abs(v-k))<17 for k in (CROSS_STREET,881)):continue
   if x<-610 and y<-520:continue
   if any(max(map(abs,rotated(u-cu,cv-v,ANGLE-COURT_ANGLE)))<width(cu,cv)/2+21 for cu,cv in COURTS_UV):continue
   if any(0<a<134 and abs(b)<74 for a,b in
          [rotated(u-cu,cv-v,ANGLE-COURT_ANGLE) for cu,cv in COURTS_UV]):continue
   cluster=math.sin(x/70)+math.sin(y/94)+math.sin((x-y)/38)
   belt=fringe(x,y)>.87
   if rng.random()>(.87 if belt else .39)+cluster*.17:continue
   bush=rng.random()<.23
   stats['shrubs' if bush else 'trees']+=1
   height=rng.uniform(2,4) if bush else rng.uniform(10,21 if belt else 15)
   r=rng.uniform(2,4.7) if bush else rng.uniform(3,5.5)
   b=leaves[rng.choice([0,1,1,2])]
   profile=[(-.02,.64),(.44,1),(.77,.78)] if bush else [(-.01,.10),(.2,.11),(.32,.88),(.60,1),(.84,.57)]
   prev=None
   for level,scale in profile:
    ring=[]
    for k in range(6):
     angle=k*math.pi/3+i+level*.32
     radius=r*scale*rng.uniform(.8,1.07)
     ring.append((x+radius*math.cos(angle),y+radius*math.sin(angle),base+height*level))
    if prev:
     for k in range(6):b.face([prev[k-1],prev[k],ring[k],ring[k-1]])
    else:b.face(ring[::-1])
    prev=ring
   for k in range(6):b.face([prev[k-1],prev[k],(x+.3,y,base+height)])
 for i,b in enumerate(leaves):b.mesh('SM_Fixed_Grove_'+str(i),12+i)
 return stats
