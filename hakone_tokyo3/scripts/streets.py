"""Shared street reservations in the lift-axis coordinate system."""
from foundation_layout import CROSS_STREET,world,plot_outline,subtract
from solar_collectors import CENTERS
# axis, lateral coordinate, endpoints, full width
MAIN=[(a,k,-935,935,22) for a in (0,1) for k in (-152,152)]
MAIN += [(a,k,152,end,16) for a in (0,1) for k,end in [(CROSS_STREET,881),(881,889)]]
# Cross streets between A/B, G/I, C/D and F/H. Both ends meet the
# existing +/-152 avenues. The narrowest gap (C/D) is 21 m.
DIVIDERS=[(a,k,-152,152,w) for a,k,w in [(1,-480,18),(1,519,18),(0,-495,14),(0,499,16)]]
MAIN+=DIVIDERS
LANES=[(a,k,-1350,1350 if k<0 else -152,9) for a in (0,1)
       for k in range((108 if a==0 else 114)-184*7,1360,184) if abs(k)>190]
ALL=MAIN+LANES
def blocked(u,v,w,d,margin=2):
 from eva_plots import U,V
 if abs(u-U)<38+w/2 and abs(v-V)<38+d/2:return True
 for a,k,l,r,width in ALL:
  p,q,b,c=(u,v,w,d) if a==0 else (v,u,d,w)
  if abs(k-q)<(width+c)/2+margin and l-b/2-margin<p<r+b/2+margin:return True
 return False

def streets(Batch,roads,sites,base):
 paint,walk=Batch(),Batch()
 holes=[plot_outline(t,2) for t in sites]
 for i,(a,k,l,r,width) in enumerate(ALL):
  cross=[(j,y,n) for j,(b,y,start,end,n) in enumerate(ALL) if b!=a and start-width/2<=k<=end+width/2 and l-n/2<=y<=r+n/2]
  def rect(batch,p,q,length,w,z):
   uv=[(p+dx*length/2,q+dy*w/2) for dx,dy in [(-1,1),(1,1),(1,-1),(-1,-1)]]
   poly=[world(*(pair if not a else pair[::-1])) for pair in uv]
   if a:poly.reverse()
   from urban_edge import fringe
   if i>=len(MAIN) and fringe(*world(*((p,k) if not a else (k,p))))>1.08:return
   if any(abs(x)>1075 or abs(y)>832 for x,y in poly):return
   if any(abs(poly[0][0]-x)<61 and abs(poly[0][1]-y+30)<96 for x,y in CENTERS):return
   parts=[poly]
   for t,hole in zip(sites,holes):
    if abs(poly[0][0]-t['x'])<240 and abs(poly[0][1]-t['y'])<240:
     parts=[piece for part in parts for piece in subtract(part,hole)]
   for part in parts:batch.face([(x,y,base+z) for x,y in part])
  cuts=sorted(set([l,r]+list(range(l,r,12))+[p for _,y,n in cross for p in (y-n/2,y+n/2) if l<p<r]))
  for left,right in zip(cuts,cuts[1:]):
   p=(left+right)/2
   if any(j<i and abs(p-y)<n/2 for j,y,n in cross):continue
   rect(roads,p,k,right-left,width,.18)
   if any(abs(p-y)<n/2+.1 for _,y,n in cross):continue
   for s in (-1,1):
    rect(walk,p,k+s*(width/2-.85),right-left,1.7,.32)
    if width>10:rect(paint,p,k+s*(width/2-2.3),right-left,.22,.225)
   if width>10 and right-left>6 and all(abs(p-y)>n/2+6 for _,y,n in cross):
    rect(paint,p,k,5,.28,.23)
    if width>18:
     for s in (-1,1):rect(paint,p,k+4*s,4,.18,.23)
  if width>10:
   for _,y,n in cross:
    for s in (-1,1):
     p=y+s*(n/2+3)
     if l+2<p<r-2:
      for stripe in range(-width//2+3,width//2-2):rect(paint,p,k+stripe,3,.48,.24)
 paint.mesh('SM_Road_Markings',1)
 walk.mesh('SM_Street_Sidewalks',2)
