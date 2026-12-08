"""Two inferred scenic reservations, not canonical route numbers."""
from foundation_layout import world,rotated,ANGLE,prism
U,V=-208,-211
SITES=[('S',960,1440,899,0),('C',*world(U,V),650,ANGLE)]
def outline(site,w=42,d=48,cx=0,cy=0):
 _,x,y,_,a=site
 return [(x+p,y+q) for p,q in [rotated(cx+i*w/2,cy+j*d/2,a) for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]]]
def build(Batch):
 for site in SITES[1:]:
  code,x,y,z,a=site
  def slab(b,u,v,w,d,bottom,H):prism(b,outline(site,w,d,u,v),z+bottom,H)
  edge,dark,stripes=Batch(),Batch(),Batch()
  for side in (-1,1):
   slab(edge,side*26,0,10,66,-2,2.21)
   slab(edge,0,side*28.5,42,9,-2,2.21)
   slab(dark,side*21.5,0,1,48,-100,98)
   slab(dark,0,side*24.5,44,1,-100,98)
   slab(dark,side*22.2,0,1.35,49,.21,.035)
   for j in range(20):slab(stripes,side*22.2,(j-9.5)*2.4,1.32,1.1,.245,.025)
   for j in range(6):slab(dark,side*28,(j-2.5)*9,2.9,6,.21,.08)
   lid=Batch()
   slab(lid,side*10.5,0,20.92,47.92,-.7,.89)
   for k in range(4):slab(lid,side*10.5,(k-1.5)*12,20.55,11.76,.19,.055)
   lid.mesh('SM_Eva_'+code+'_Cover_'+('L' if side<0 else 'R'),2,'02')
  for b,m in [(edge,3),(dark,5),(stripes,7)]:b.mesh('SM_Eva_'+code+'_Frame_'+str(m),m,'02')
 return [dict(id=k,x=x,y=z,z=-y,angle=a,width=42,depth=48,clearHeight=100,portalHeight=67 if k=="S" else 0,inferred=True) for k,x,y,z,a in SITES]
