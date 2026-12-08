"""Four fixed recessed square structures visible in user anime/miniature frames.

Their exact purpose and meter dimensions are unverified; the recessed topology,
sloped inner faces and foreground diamond relationship are directly visible.
"""
from foundation_layout import COURTS_UV,world,rotated,prism

import math
COURT_ANGLE=math.radians(-8)
TOP=140
BOTTOM=84
DEPTH=11
RIM=6

def width(u,v):
 return {COURTS_UV[1]:108,COURTS_UV[2]:160}.get((u,v),TOP)

def court_polygon(u,v,size=None):
 if size is None:size=width(u,v)
 x,y=world(u,v);s=size/2
 return [(x+a,y+b) for a,b in [rotated(a,b,COURT_ANGLE) for a,b in [(-s,-s),(s,-s),(s,s),(-s,s)]]]

def build_basins(Batch,base):
 body=Batch();floors=Batch();rims=Batch();items=[]
 for i,(u,v) in enumerate(COURTS_UV):
  top=width(u,v);bottom=round(top*BOTTOM/TOP)
  outer=court_polygon(u,v);inner=court_polygon(u,v,bottom);rim=court_polygon(u,v,top+2*RIM)
  high,low,under=base+.2,base-DEPTH,base-DEPTH-3
  for j in range(4):
   k=(j+1)%4;a,b=outer[j],outer[k];c,d=inner[j],inner[k]
   body.face([(*a,under),(*b,under),(*b,high),(*a,high)])
   body.face([(*a,high),(*b,high),(*d,low),(*c,low)])
   aa,bb=outer[j],outer[k];cc,dd=rim[j],rim[k]
   rims.face([(*aa,base+.8),(*cc,base+.8),(*dd,base+.8),(*bb,base+.8)])
   rims.face([(*aa,base+.05),(*bb,base+.05),(*dd,base+.05),(*cc,base+.05)])
   rims.face([(*aa,base+.05),(*aa,base+.8),(*bb,base+.8),(*bb,base+.05)])
   rims.face([(*cc,base+.05),(*dd,base+.05),(*dd,base+.8),(*cc,base+.8)])
  body.face([(*p,under) for p in outer[::-1]])
  body.face([(*p,low) for p in inner])
  # Supported floor finish overlaps the structural floor by 6cm; no coplanar decal.
  prism(floors,inner,low-.06,.18)
  x,y=world(u,v)
  items.append(dict(id=f'Q{i+1}',u=u,v=v,position=[x,low+.15,-y],rim=RIM,top=top,bottom=bottom,depth=DEPTH,fixed=True))
 body.mesh('SM_Fixed_Court_Sloped_Basins',11)
 floors.mesh('SM_Fixed_Court_Recessed_Floors',10)
 rims.mesh('SM_Fixed_Court_Concrete_Rims',2)
 return items
