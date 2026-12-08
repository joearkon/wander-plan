"""004: reference-view topology, not an official survey or measured height table.

Primary: user_miniature_lift_demo.mp4, frame 135 s (870x510).
Two five-socket axes cross at E; A-B-E-G-I and C-D-E-F-H.
The user's map places the reference camera at area 4, E/SE of the city.
"""
import math

ANGLE=math.radians(31.3)
ANCHOR=(-100,80)
CROSS_STREET=460
SQUARE_UV=(715,715)
# Area 4 foreground only: near, left, rear, right.
COURTS_UV=[SQUARE_UV,(254,560),(290,290),(584,277)]
REFERENCE_CENTERS={'A':(381,246),'B':(444,263),'C':(595,258),'D':(547,278),'E':(497,289),'F':(410,301),'G':(597,313),'H':(321,327),'I':(733,351)}

def world(u,v):
 c,s=math.cos(ANGLE),math.sin(ANGLE)
 return ANCHOR[0]+u*c+v*s,ANCHOR[1]+u*s-v*c

def rotated(x,y,a=ANGLE):
 c,s=math.cos(a),math.sin(a)
 return x*c-y*s,x*s+y*c

def outline(w,d,cut=24):
 return [(-w/2+cut,-d/2),(w/2-cut,-d/2),(w/2,-d/2+cut),(w/2,d/2-cut),(w/2-cut,d/2),(-w/2+cut,d/2),(-w/2,d/2-cut),(-w/2,-d/2+cut)]

def plot_outline(t,margin=0):
 return [(t['x']+a,t['y']+b) for a,b in [rotated(x,y,t['angle']) for x,y in outline(t['openingW']+2*margin,t['openingD']+2*margin,t['chamfer'])]]

def clip(poly,a,b,inside=True):
 def f(p):return (b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0])
 out=[]
 for p,q in zip(poly,poly[1:]+poly[:1]):
  fp,fq=f(p),f(q);ip=fp>=-1e-8 if inside else fp<=1e-8;iq=fq>=-1e-8 if inside else fq<=1e-8
  if ip:out.append(p)
  if ip!=iq:
   k=fp/(fp-fq);out.append((p[0]+k*(q[0]-p[0]),p[1]+k*(q[1]-p[1])))
 clean=[]
 for p in out:
  if not clean or math.dist(p,clean[-1])>1e-5:clean.append(p)
 if len(clean)>1 and math.dist(clean[0],clean[-1])<1e-5:clean.pop()
 return clean if len(clean)>=3 else []

def subtract(poly,hole):
 rest=poly;result=[]
 for a,b in zip(hole,hole[1:]+hole[:1]):
  if not rest:break
  outside=clip(rest,a,b,False)
  if outside:result.append(outside)
  rest=clip(rest,a,b,True)
 return result

def prism(batch,poly,z,height):
 batch.face([(x,y,z) for x,y in poly[::-1]]);batch.face([(x,y,z+height) for x,y in poly])
 for a,b in zip(poly,poly[1:]+poly[:1]):batch.face([(*a,z),(*b,z),(*b,z+height),(*a,z+height)])

def build_ground(Batch,sites,base):
 polys=[[(-1080,-840),(1080,-840),(1080,840),(-1080,840)]]
 from fixed_basins import court_polygon
 holes=[plot_outline(t) for t in sites]+[court_polygon(u,v) for u,v in COURTS_UV]
 from eva_plots import outline as eva_outline,SITES
 holes.append(eva_outline(SITES[1]))
 for hole in holes:polys=[part for p in polys for part in subtract(p,hole)]
 from solar_collectors import CENTERS,opening
 for x,y in CENTERS:
  hole=opening(x,y);result=[]
  for poly in polys:
   if any(all((p[k]-v)*s>30 for p in poly) for k,v in enumerate((x,y)) for s in (-1,1)):result.append(poly)
   else:result.extend(subtract(poly,hole))
  polys=result
 batch=Batch()
 for p in polys:batch.face([(x,y,base) for x,y in p])
 batch.mesh('SM_Engineered_Ground_With_Actual_Vault_Openings',0)

def build_foundation(Batch,sites,base,h):
 """Fixed court, permanent low city and two crossing main circulation axes."""
 import random
 random.seed(4004)
 roads=Batch();low=Batch();windows=Batch();roofs=Batch();court=Batch();edge=Batch()
 def rotbox(batch,x,y,z,w,d,height,angle):
  start=len(batch.v);batch.box(0,0,z,w,d,height)
  batch.v[start:]=[(x+a,y+b,c) for a,b,c in [( *rotated(a,b,angle),c) for a,b,c in batch.v[start:]]]
 from streets import streets
 streets(Batch,roads,sites,base)
 # Four fixed recessed structures, with real cut ground and sloping inner banks.
 from fixed_basins import build_basins
 basins=build_basins(Batch,base)
 sx,sy=world(*SQUARE_UV)
 # Dense south-side older city. These secondary masses are explicitly inferred,
 # while the empty sockets, court, camera side and major hierarchy are source anchors.
 from fixed_city_blocks import build_low_city
 count,families,records=build_low_city(low,windows,roofs,sites,h,base)
 from city_groves import plant
 planting=plant(Batch,records,sites,h,base)
 roads.mesh('SM_Study_Avenues',3);low.mesh('SM_Study_NonRetractable_City_Blocks',1);windows.mesh('SM_Fixed_City_Horizontal_Ribbon_Windows',8);roofs.mesh('SM_Study_Roof_Planes',6)
 return dict(_parcels=records,position=basins[0]['position'],width=basins[0]['top'],role='four fixed recessed square structures; purpose and dimensions unverified',basins=basins,planting=planting,permanentBuildingCount=count,footprintFamilies=families,placementStatus="street-block proportions inferred from miniature; hidden parcels unverified")

def build_vaults(Batch,sites,base):
 walls=Batch();collars=Batch();rails=Batch()
 for t in sites:
  ring=plot_outline(t);outer=plot_outline(t,1.8);bottom=base-t['travel']-3
  # Watertight ring and shaft assemblies; real polygon holes, not black decals.
  for j in range(8):
   k=(j+1)%8;a,b=ring[j],ring[k];c,d=outer[j],outer[k]
   # Side recess holds the stacked leaves, including the chamfer returns.
   def pocket(p):
    xx,yy=rotated(p[0]-t['x'],p[1]-t['y'],-t['angle'])
    xx=math.copysign(t['openingW']/2+19,xx)
    dx,dy=rotated(xx,yy,t['angle'])
    return t['x']+dx,t['y']+dy
   aa,bb=pocket(a),pocket(b)
   walls.face([(*a,bottom),(*b,bottom),(*b,base-5.5),(*a,base-5.5)])
   walls.face([(*aa,base-5.5),(*bb,base-5.5),(*bb,base-.12),(*aa,base-.12)])
   if j not in (0,4):
    for z in (base-5.5,base-.12):walls.face([(*a,z),(*b,z),(*bb,z),(*aa,z)])
   collars.face([(*a,base-.14),(*b,base-.14),(*d,base-.14),(*c,base-.14)])
   collars.face([(*a,base+.27),(*c,base+.27),(*d,base+.27),(*b,base+.27)])
   collars.face([(*a,base-.14),(*a,base+.27),(*b,base+.27),(*b,base-.14)])
   collars.face([(*c,base-.14),(*d,base-.14),(*d,base+.27),(*c,base+.27)])
  walls.face([(*p,bottom) for p in ring])
  local=outline(t['openingW']-.14,t['openingD']-.14,t['chamfer'])
  for side in [-1,1]:
   poly=clip(local,(0,1000),(0,-1000),inside=side>0)
   gate=Batch();pitch=t['openingW']/20
   for k in range(10):
    lo,hi=sorted((side*k*pitch,side*(k+1)*pitch))
    lo+=.035;hi-=.035
    strip=clip(clip(poly,(lo,1000),(lo,-1000)),(hi,-1000),(hi,1000))
    prism(gate,strip,-.68,.36)
   ob=gate.mesh(f'SM_Hatch_{t["id"]:02}_{"L" if side<0 else "R"}',1,'04',(t['x'],t['y'],base));ob.rotation_euler.z=t['angle']
  # Small guide rails remain inside each socket, below street level.
  for side in [-1,1]:
   x,y=rotated(side*(t['openingW']/2-1.3),0,t['angle']);start=len(rails.v);rails.box(0,0,bottom,1,60,base-bottom-6)
   rails.v[start:]=[(t['x']+x+a,t['y']+y+b,z) for a,b,z in [(*rotated(a,b,t['angle']),z) for a,b,z in rails.v[start:]]]
 walls.mesh('SM_Real_Open_Vault_Walls',5,'04');collars.mesh('SM_Vault_Concrete_Collars',3,'04');rails.mesh('SM_Lift_Guide_Rails',6,'04')
