"""Editable Hakone/Tokyo-III first blockout. Blender 5.3 headless; real meters."""
import bpy,math,json,pathlib,sys,random,bmesh,numpy as np
from mathutils import Vector
ROOT=pathlib.Path(__file__).resolve().parents[1]
for p in [ROOT/'models',ROOT/'web'/'models',ROOT/'qa']:p.mkdir(parents=True,exist_ok=True)
dem=json.loads((ROOT/'data/terrain.json').read_text(encoding='utf8'))
osm=json.loads((ROOT/'data/osm.json').read_text(encoding='utf8'))
LAT,LON=dem['origin'];MX=111320*math.cos(math.radians(LAT));MY=110540;BASE=650
N=len(dem['values']);X0=dem['x0'];Y0=dem['y0'];STEP=dem['step']
# A display lakebed avoids a coplanar DEM/water surface. Original GSI data remains
# untouched in data/terrain.json. This is rendering clearance, not bathymetry.
ash=next(e for e in osm['elements'] if e.get('tags',{}).get('name')=='芦ノ湖')
ring=[((g['lon']-LON)*MX,(g['lat']-LAT)*MY) for g in ash['geometry']]
xx,yy=np.meshgrid(X0+np.arange(N)*STEP,Y0+np.arange(N)*STEP);mask=np.zeros((N,N),dtype=bool)
for (ax,ay),(bx,by) in zip(ring,ring[1:]):
 if ay!=by:mask^=((ay>yy)!=(by>yy)) & (xx<(bx-ax)*(yy-ay)/(by-ay)+ax)
dv=np.array(dem['values']);dv[mask]=np.minimum(dv[mask],720);dem['values']=dv.tolist()
random.seed(8)
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
sc=bpy.context.scene;sc.unit_settings.system='METRIC';sc.unit_settings.scale_length=1;sc.unit_settings.length_unit='METERS'
cols={}
for name in ['01_GSI_Terrain','02_OSM_Context','03_Fortress_Blockout','04_Lift_Assemblies','05_Viewpoints']:
 c=bpy.data.collections.new(name);sc.collection.children.link(c);cols[name[:2]]=c
def mat(name,c):
 m=bpy.data.materials.new(name);m.diffuse_color=(*c,1);m.use_nodes=True;n=m.node_tree.nodes.get('Principled BSDF');n.inputs['Base Color'].default_value=(*c,1);n.inputs['Roughness'].default_value=.85;return m
mats=[mat('M_Chalk_Terrain',(.075,.193,.144)),mat('M_Porcelain_Blockout',(.88,.88,.82)),mat('M_Concrete_Plinth',(.48,.53,.53)),mat('M_Asphalt_Blockout',(.117,.166,.201)),mat('M_Water_Study',(.27,.39,.43)),mat('M_Mechanism_Shadow',(.095,.14,.16)),mat('M_Roof_Study',(.091,.135,.173)),mat('M_Safety_Edge',(.75,.50,.23)),mat('M_Central_Recess_Metal',(.29,.37,.39)),mat('M_Collector_Mirror_Study',(.65,.72,.74)),mat('M_Fixed_Court_Study',(.083,.142,.155)),mat('M_Recessed_Slope_Study',(.104,.30,.188))]+[mat('M_Grove_'+str(i),c) for i,c in enumerate([(.027,.112,.087),(.055,.208,.133),(.115,.286,.144)])]
mats.append(mat('M_Park_Cedar',(.36,.20,.11)))
def project(g):return ((g['lon']-LON)*MX,(g['lat']-LAT)*MY)
def real_h(x,y):
 a=dem['values'];u=max(0,min(N-1,(x-X0)/STEP));v=max(0,min(N-1,(y-Y0)/STEP));i=min(N-2,int(u));j=min(N-2,int(v));s=u-i;t=v-j
 return (1-t)*((1-s)*a[j][i]+s*a[j][i+1])+t*((1-s)*a[j+1][i]+s*a[j+1][i+1])
def h(x,y):
 # Shared elevation along every edge of the cut-out DEM tile.
 if abs(x)<=1080 and abs(y)<=840:return BASE
 # Fictional engineered fortress district. Actual GSI terrain preserved outside the blend.
 r=max(abs(x)/1050,abs(y)/(1050 if y<0 else 800));a=max(0,min(1,(r-1)/.35));a=a*a*(3-2*a)
 # Fictional park ridge for the Rebuild composition. Raw GSI DEM unchanged.
 ridge=1115-.86*max(0,math.hypot(x-2260,(y+350)*.78)-53)
 original=max(BASE*(1-a)+real_h(x,y)*a,ridge)
 # Smooth the fictional residential valley between the two estates.
 t=max(0,min(1,(y-25)/363))
 valley=671+(72+.105*(x-1390))*t
 f=min(1,max(0,(abs(x-1375)-204)/108,(abs(y-221)-185)/92))
 original=valley*(1-f)+original*f
 for cx,cy,rx,ry,level,fall in [(1270,-55,144,113,671,65),(1390,500,185,155,743+.105*(x-1390),130)]:
  f=min(1,max(0,(abs(x-cx)-rx)/fall,(abs(y-cy)-ry)/(24 if cx==1270 and y<cy else fall)))
  f=f*f*(3-2*f)
  original=original*f+level*(1-f)
 blend=min(1,max(0,(abs(x+1920)-300)/120,(abs(y+2700)-240)/(60 if y<-2700 else 120)))
 campus=min(1,max(0,(abs(x-1120)-(226 if x<1120 else 170))/110,(abs(y-1450)-150)/110))
 result=899*(1-campus)+(737*(1-blend)+original*blend)*campus
 if 820<y<1340:
  f=max(0,min(1,(120-abs(x-1020))/58))
  result-=f*max(0,result-(662+(y-835)*233/480))
 return result
def surface_h(x,y):
 # Match the exact diagonal triangles of the terrain, rather than a bilinear
 # approximation that can put a road under a steep triangle at some points.
 u=(x-X0)/STEP;v=(y-Y0)/STEP;i=math.floor(u);j=math.floor(v);s=u-i;t=v-j
 a=h(X0+i*STEP,Y0+j*STEP);b=h(X0+(i+1)*STEP,Y0+j*STEP);c=h(X0+(i+1)*STEP,Y0+(j+1)*STEP);d=h(X0+i*STEP,Y0+(j+1)*STEP)
 return a*(1-s)+b*(s-t)+c*t if t<=s else a*(1-t)+c*s+d*(t-s)
class Batch:
 def __init__(self):self.v=[];self.f=[]
 def face(self,vs):
  i=len(self.v);self.v.extend(vs);self.f.append(tuple(range(i,i+len(vs))))
 def box(self,x,y,z,w,d,height):
  i=len(self.v);self.v.extend([(x-w/2,y-d/2,z),(x+w/2,y-d/2,z),(x+w/2,y+d/2,z),(x-w/2,y+d/2,z),(x-w/2,y-d/2,z+height),(x+w/2,y-d/2,z+height),(x+w/2,y+d/2,z+height),(x-w/2,y+d/2,z+height)])
  self.f.extend([tuple(i+j for j in q) for q in [(3,2,1,0),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7),(4,5,6,7)]])
 def mesh(self,name,material,col='03',origin=(0,0,0),weld=True):
  if not self.v:return None
  if origin==(0,0,0):
   origin=tuple((min(v[k] for v in self.v)+max(v[k] for v in self.v))/2 for k in range(3))
   self.v=[tuple(v[k]-origin[k] for k in range(3)) for v in self.v]
  mesh=bpy.data.meshes.new(name+'_Geo');mesh.from_pydata(self.v,[],self.f);mesh.update()
  if weld:
   bm=bmesh.new();bm.from_mesh(mesh);bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=.00001);bmesh.ops.recalc_face_normals(bm,faces=bm.faces);bm.to_mesh(mesh);bm.free()
  ob=bpy.data.objects.new(name,mesh);cols[col].objects.link(ob);ob.data.materials.append(mats[material]);ob.location=origin
  return ob
class SolidBatch(Batch):
 """Union a few axis-aligned massing volumes into one closed outer surface."""
 def __init__(self):super().__init__();self.boxes=[]
 def box(self,x,y,z,w,d,height):self.boxes.append((x-w/2,x+w/2,y-d/2,y+d/2,z,z+height))
 def mesh(self,*args,**kwargs):
  boxes=[tuple(round(v,6) for v in b) for b in self.boxes]
  xs=sorted({v for b in boxes for v in b[:2]});ys=sorted({v for b in boxes for v in b[2:4]});zs=sorted({v for b in boxes for v in b[4:]})
  xi={v:i for i,v in enumerate(xs)};yi={v:i for i,v in enumerate(ys)};zi={v:i for i,v in enumerate(zs)}
  occupied=np.zeros((len(xs)-1,len(ys)-1,len(zs)-1),dtype=bool)
  for a,b,c,d,e,f in boxes:occupied[xi[a]:xi[b],yi[c]:yi[d],zi[e]:zi[f]]=True
  for axis,sign in [(0,-1),(0,1),(1,-1),(1,1),(2,-1),(2,1)]:
   adjacent=np.roll(occupied,-sign,axis=axis);edge=[slice(None)]*3;edge[axis]=-1 if sign==1 else 0;adjacent[tuple(edge)]=False
   for i,j,k in np.argwhere(occupied & ~adjacent):
    a,b=xs[i:i+2];c,d=ys[j:j+2];e,f=zs[k:k+2]
    faces={(0,-1):[(a,c,e),(a,c,f),(a,d,f),(a,d,e)],(0,1):[(b,c,e),(b,d,e),(b,d,f),(b,c,f)],(1,-1):[(a,c,e),(b,c,e),(b,c,f),(a,c,f)],(1,1):[(a,d,e),(a,d,f),(b,d,f),(b,d,e)],(2,-1):[(a,c,e),(a,d,e),(b,d,e),(b,c,e)],(2,1):[(a,c,f),(b,c,f),(b,d,f),(a,d,f)]}
    self.face(faces[axis,sign])
  return super().mesh(*args,**kwargs)
# Approved block centers retained; four architectural masses per lift group.
sys.path.insert(0,str(ROOT/'scripts'))
from central_layout import central_layout,build_site
from foundation_layout import build_ground,build_foundation,build_vaults,world,SQUARE_UV
towers=central_layout()
def in_hole(x,y):return any(abs(x-t['x'])<t['openingW']/2 and abs(y-t['y'])<t['openingD']/2 for t in towers)
# Real DEM outside a rectilinear engineered central ground patch. Hole edges exact, no terrain through shafts.
from old_works import PIT,works
from foundation_layout import subtract
from eva_plots import SITES,outline as eva_outline,build as build_eva
school_opening=eva_outline(SITES[0])
terrain=Batch()
for j in range(N-1):
 for i in range(N-1):
  x=X0+i*STEP;y=Y0+j*STEP
  if x>=-1080 and x<1080 and y>=-840 and y<840:continue
  if -2220<=x<-1620 and -2940<=y<-2460:continue
  a=(x,y,h(x,y));b=(x+60,y,h(x+60,y));c=(x+60,y+60,h(x+60,y+60));d=(x,y+60,h(x,y+60))
  school_cut=x<981 and x+60>939 and y<1464 and y+60>1416
  if school_cut or (x<1320 and x+60>1220 and y<390 and y+60>348):
   for tri in ([a,b,c],[a,c,d]):
    for part in subtract([v[:2] for v in tri],school_opening if school_cut else PIT):
     if len(part)>2:terrain.face([(u,v,surface_h(u,v)) for u,v in part])
   continue
  terrain.face([a,b,c]);terrain.face([a,c,d])
ob=terrain.mesh('SM_GSI_Hakone_Terrain',0,'01')
for p in ob.data.polygons:p.use_smooth=True
build_ground(Batch,towers,BASE)
roads=Batch();context=Batch();lake=Batch()
from foundation_layout import prism
import random
from urban_edge import paths,near_road
subroofs=Batch();paint=Batch();reserved=set();frontages=[]
def cells(x,y,r):
 return {(i,j) for i in range(int((x-r)//8),int((x+r)//8)+1) for j in range(int((y-r)//8),int((y+r)//8)+1)}
def road_detail(ax,ay,bx,by,width,phase,draw=False):
 length=math.hypot(bx-ax,by-ay)
 if length<.01:return
 nx,ny=(ay-by)/length,(bx-ax)/length
 def strip(batch,half,dz):
  corners=[(x+nx*half*s,y+ny*half*s) for x,y,s in [(ax,ay,-1),(bx,by,-1),(bx,by,1),(ax,ay,1)]]
  batch.face([(x,y,surface_h(x,y)+dz) for x,y in corners])
 if draw:strip(roads,width/2,.67)
 if width>=8 and phase%2==0:strip(paint,.15,.78)
 reserved.update(cells((ax+bx)/2,(ay+by)/2,width/2+length*.5))
 frontages.append((ax,ay,nx,ny))
from park_route import route,build_road
drive=route(surface_h)
roadcells=set()
for x,y,z in drive:roadcells.update(cells(x,y,9))
reserved.update(roadcells);reserved.update(cells(1120,1450,125))
build_road(Batch,drive,surface_h)
from oldstreet import shore_ways,street,roof
street(Batch)
reserved.update(cells(-360,-985,72))
for e in osm['elements']+shore_ways(ROOT/'data/oldshore.xml'):
 g=e.get('geometry',[]);tags=e.get('tags',{});pts=[project(p) for p in g]
 if tags.get('natural')=='water' and len(pts)>3:
  # Actual OSM water boundaries; Ashi surface 723m, sampled terrain lakebed otherwise.
  if max(x for x,y in pts)-min(x for x,y in pts)>500:
   hh=723 if min(y for x,y in pts)<-2500 else real_h(*pts[0])+.25
   lake.face([(x,y,hh) for x,y in pts[:-1]])
 if (e.get('south') and tags.get('highway') in ['service','living_street','trunk']) or tags.get('highway') in ['primary','secondary','tertiary','residential','unclassified']:
  width={'primary':13,'secondary':10,'tertiary':8}.get(tags['highway'],5)
  for (x,y),(xx,yy) in zip(pts,pts[1:]):
   length=math.hypot(xx-x,yy-y)
   if length<.5:continue
   pieces=max(1,math.ceil(length/10));nx=-(yy-y)/length*width/2;ny=(xx-x)/length*width/2
   for k in range(pieces):
    ax=x+(xx-x)*k/pieces;ay=y+(yy-y)*k/pieces;bx=x+(xx-x)*(k+1)/pieces;by=y+(yy-y)*(k+1)/pieces
    if 1214<ax<1534 and 340<ay<396:continue
    if abs(ax-960)<45 and abs(ay-1440)<48:continue
    if abs(ax-1120)<119 and abs(ay-1450)<96:continue
    if abs((ax+bx)/2+1920)<291 and abs((ay+by)/2+2700)<231:continue
    if abs((ax+bx)/2)<1080 and abs((ay+by)/2)<840:continue
    if max(abs(ax),abs(ay))<2100:road_detail(ax,ay,bx,by,width,k)
    roads.face([(ax-nx,ay-ny,surface_h(ax-nx,ay-ny)+.6),(bx-nx,by-ny,surface_h(bx-nx,by-ny)+.6),(bx+nx,by+ny,surface_h(bx+nx,by+ny)+.6),(ax+nx,ay+ny,surface_h(ax+nx,ay+ny)+.6)])
 if 'building' in tags and len(pts)>3:
  x=sum(p[0] for p in pts)/len(pts);y=sum(p[1] for p in pts)/len(pts)
  if 1030<x<2900 and -1100<y<300 and cells(x,y,max(math.dist((x,y),p) for p in pts)) & roadcells:continue
  if abs(x+1920)<325 and abs(y+2700)<265:continue
  if abs(x)<1130 and abs(y)<890:continue
  if abs(x)>2700 or abs(y)>(8940 if e.get("south") else 5200):continue
  # Preserve true polygon footprint; contextual height estimated when OSM omits it.
  try:height=float(tags.get('height',float(tags.get('building:levels',2))*3.2))
  except ValueError:height=6.4
  height=min(55,max(3,height));z=min(h(xx,yy) for xx,yy in pts)-.5
  ring=pts[:-1] if pts[0]==pts[-1] else pts
  if len(ring)<3:continue
  if 1200<x<1540 and 325<y<400:continue
  if abs(x-2250)<95 and abs(y+350)<70:continue
  if abs(x-1020)<35 and 793<y<1340 or abs(x-1100)<106 and 1300<y<1360:continue
  if abs(x-960)<57 and abs(y-1440)<57:continue
  if abs(x-1120)<141 and abs(y-1450)<115 or abs(x-1390)<175 and abs(y-500)<115 or abs(x-1270)<106 and abs(y+58)<82:continue
  if near_road(x,y,max(math.dist((x,y),p) for p in ring)):continue
  reserved.update(cells(x,y,max(max(abs(xx-x),abs(yy-y)) for xx,yy in ring)+3))
  height+=max(surface_h(xx,yy) for xx,yy in ring)-z
  prism(subroofs,ring,z+height-.05,.5)
  if e.get("south") or 1100<x<1730 and -220<y<700:roof(context,subroofs,ring,z+height,e["id"])
  context.face([(xx,yy,z+height) for xx,yy in ring])
  context.face([(xx,yy,z) for xx,yy in ring[::-1]])
  for a,b in zip(ring,ring[1:]+ring[:1]):context.face([(a[0],a[1],z),(b[0],b[1],z),(b[0],b[1],z+height),(a[0],a[1],z+height)])
additions=Batch();count02=0
for i,(p,high) in enumerate(json.loads((ROOT/'data/infill02.json').read_text())):
 elev=[surface_h(*v) for v in p]
 if max(elev)-min(elev)>2.6 or max(elev)>773:continue
 count02+=1;top=max(elev)+high
 prism(additions,p,min(elev)-.5,top-min(elev)+.5)
 prism(subroofs,p,top-.05,.5)
 roof(additions,subroofs,p,top,i)
additions.mesh('SM_02_Inferred_Infill',1,'02')
print('INFILL02',count02)
for x in range(1216,1535,6):
 for y in range(341,396,6):reserved.update(cells(x,y,4))
for y in range(813,1337,6):reserved.update(cells(1023,y,14))
for x in range(-348,1051,6):reserved.update(cells(x,813,13))
for x in range(1010,1176,6):reserved.update(cells(x,1335,24))
for _,x,y,z,a in SITES:reserved.update(cells(x,y,47))
mapped=set(reserved)
# Perimeter collector and east-side local loop; separate from mapped roads.
for path_id,chain in enumerate(paths):
 for (x,y),(xx,yy) in zip(chain,chain[1:]):
  n=math.ceil(math.hypot(xx-x,yy-y)/8)
  for k in range(n):
   road_detail(x+(xx-x)*k/n,y+(yy-y)*k/n,x+(xx-x)*(k+1)/n,y+(yy-y)*(k+1)/n,11 if path_id<2 else 6,k,True)
rng=random.Random(110);infill=Batch();trim=Batch();extra=0
for ax,ay,nx,ny in frontages:
 for side in (-1,1):
  gap=side*rng.uniform(24,46);x=ax+nx*gap;y=ay+ny*gap
  if abs(x)<1110 and -1100<y<870 or max(abs(x),abs(y))>1840:continue
  if abs(x-1180)<145 and abs(y+600)<118 or abs(x-1390)<180 and abs(y-500)<125 or abs(x-1270)<106 and abs(y+58)<82:continue
  if 1120<x<1640 and -177<y<652:continue
  parcel=cells(x,y,11)
  if reserved & parcel:continue
  w,d=rng.uniform(9,16),rng.uniform(8,13)
  def pos(a,b):return x+ny*a+nx*b,y-nx*a+ny*b
  ring=[pos(a*w/2,b*d/2) for a,b in [(-1,-1),(1,-1),(1,1),(-1,1)]]
  heights=[surface_h(*p) for p in ring]
  if max(heights)-min(heights)>4:continue
  reserved.update(parcel);extra+=1
  floors=rng.choice([2,2,3,4]);top=max(heights)+3.1*floors
  prism(infill,ring,min(heights)-.6,top-min(heights)+.6)
  prism(subroofs,ring,top-.05,.48)
  infill.box(x,y,top+.4,2.6,3.2,1.65)
  for j in range(floors):
   for s in [-1,1]:
    for off in [-.24,.24]:
     a,b=pos(w*(off-.15),s*(d/2+.05)),pos(w*(off+.15),s*(d/2+.05))
     z=top-j*3.1-2.2
     trim.face([(*a,z),(*b,z),(*b,z+1.36),(*a,z+1.36)][:: -s])
from estate_streets import streetscape
streetscape(Batch,paths,surface_h,cells,reserved,mapped,trim,subroofs,paint)
print("INFERRED_FRONTAGES",extra)
infill.mesh('SM_Inferred_Frontage_Houses',1,'02');trim.mesh('SM_Frontage_Windows',8,'02')
subroofs.mesh('SM_Suburban_Roofs',6,'02');paint.mesh('SM_Context_Centerlines',1,'02')
roads.mesh('SM_OSM_Hakone_Roads',3,'02');context.mesh('SM_OSM_Context_Footprints_Estimated_Heights',1,'02');lake.mesh('SM_OSM_Lake_Ashi',4,'01')
square=build_foundation(Batch,towers,BASE,h)
# Separate everyday districts, inferred from the user-supplied surface-city map.
# Placement expresses east-side relationships, not an authenticated Rebuild plan.
residential=Batch();retaining=Batch();school=Batch();courts=Batch()
from slope_housing import housing
door=housing(Batch,residential,retaining,surface_h,reserved,cells)
campus_x,campus_y=1120,1450
campus_z=max(h(campus_x+x,campus_y+y) for x in [-110,110] for y in [-90,90])+1
campus_bottom=min(h(campus_x+x,campus_y+y) for x in range(-118,119,20) for y in range(-95,96,20))-3
retaining.box(campus_x,campus_y,campus_bottom,236,190,campus_z-campus_bottom)
residential.mesh('SM_Study_East_Hillside_Residential',1,'02');retaining.mesh('SM_Study_District_Retaining_Plinths',2,'02');school.mesh('SM_Study_School_Campus',1,'02');courts.mesh('SM_Study_School_Court',6,'02')
# Hilltop park (reference area4) between the two residential zones. Exact site is inferred.
park=Batch();px,py=2250,-350;pz=1116
park_bottom=min(h(px+dx,py+dy) for dx in [-59,0,59] for dy in [-38,0,38])-3
park.box(px,py,park_bottom,118,76,pz-park_bottom)
for x,y,w,d in [(px+56,py,1,70),(px,py+35,112,1)]:park.box(x,y,pz,w,d,1.25)
park.box(px+8,py+20,pz,7,3,.5)
rail=Batch();deck=Batch();hedge=Batch()
for j in range(-36,37,2):rail.box(px-58,py+j,pz,.07,.075,1.12)
for zz in [.14,1.08]:rail.box(px-58,py,pz+zz,.085,72.2,.06)
for j in range(110):
 deck.box(px-58.7+j*.22,py,pz-.02,.211,72,.05)
for side in [-1,1]:
 for j in range(24):
  x=px-58+(j%3)*.6;y=py+1.3+side*(4.6+j//3*.7)
  r=.54+.10*math.sin(j);z=pz+1.15+.29*math.cos(j*3)
  rings=[[(x+r*s*math.cos(k*math.pi/4),y+r*s*math.sin(k*math.pi/4),height) for k in range(8)] for s,height in [(.45,pz), (1,z-.48),(.52,z)]]
  hedge.face(rings[0][::-1]);hedge.face(rings[-1])
  for a,b in zip(rings,rings[1:]):
   for k in range(8):hedge.face([a[k-1],a[k],b[k],b[k-1]])
rail.mesh('SM_Park_Railing',5,'02');deck.mesh('SM_Park_Deck',15,'02');hedge.mesh('SM_Park_Hedges',13,'02')
park.mesh('SM_Study_Hilltop_Park_Area4',2,'02')
from park_landscape import landscape
for parcel in square.pop('_parcels'):
 if parcel['y']<-750:reserved.update(cells(parcel['x'],parcel['y'],math.hypot(parcel['w'],parcel['d'])/2+2))
landscape(Batch,mats,mat,surface_h,reserved,cells,roadcells)
home=SolidBatch();hx,hy=1270,-80;hz=max(h(hx+sx*66,hy+sy*42) for sx in [-1,1] for sy in [-1,1])+.04
home_bottom=min(h(hx+x,hy+y) for x in range(-66,67,11) for y in range(-42,43,14))-3
home.box(hx,hy,home_bottom,132,84,hz-home_bottom)
from districts import districts
districts(Batch,mat,mats,hz,campus_z)
home.mesh('SM_Misato_Terrace',2,'02')
# A small lake-side development is a conceptual placeholder, not modern Hakone survey.
from shore import build_shore
build_shore(Batch)
# Nine real polygon sockets and their two clipped armor halves.
build_vaults(Batch,towers,BASE)
mats.append(mat('M_Lift_Glass',(.027,.052,.082)))
for t in towers:build_site(t,Batch,SolidBatch,mats)
from solar_collectors import build_collectors
collectors=build_collectors(Batch,mats,h,cols)
works(Batch,surface_h,mat,mats,cells,reserved)
from civic import civic
from school_ridge import ridge
ridge(Batch,surface_h)
eva_sites=build_eva(Batch)
civic_signs=civic(Batch,surface_h,mat,mats)
# Lookout architecture on actual northern slope.
look=Batch();lx,ly=-580,2200;lz=real_h(lx,ly)+1
look.box(lx,ly,lz-3,90,38,3)
for x in [-623,-537]:look.box(x,ly,lz,1,38,1.3)
look.v=[(x-lx,y-ly,z-lz) for x,y,z in look.v]
look.mesh('SM_Kintoki_Hillside_Lookout_Study',2,'05',(lx,ly,lz))
# Mesh normals and topology are export-ready. Material-only white blockouts do not need UVs.
for ob in sc.objects:
 if ob.type=='MESH':
  ob['source']='GSI DEM / OSM' if ob.name.startswith(('SM_GSI','SM_OSM')) else 'Wander Plan original study geometry'
  # Camera framing excludes subterranean vault bottoms except in dedicated mechanism view.
metadata=dict(evaSites=eva_sites,civic=civic_signs,door=door,drive=[[round(x,3),round(z,3),round(-y,3)] for x,y,z in drive],revision="subject-036",square=square,referenceView="area4 east-southeast looking W/NW; user-specified map/miniature correspondence",referenceHeight=420,collectors=collectors,centralBuildingCount=sum(len(t["buildings"]) for t in towers),heightStatus="inferred study scale; no verified canonical building height table",origin=[LAT,LON],base=BASE,coreBounds=[-1080,-840,1080,840],towers=towers,lookout=[lx,lz+2, -ly],districts={'park':[px,pz,-py],'misato':[hx,hz,-hy],'rei':[1390,759,-500],'school':[campus_x,campus_z,-campus_y],'newtown':[-1861,737,2738],'watercity':[-2090,738,3070]},sources={'terrain':'GSI DEM10B z13; 1m=1unit; vertical scale1','context':'OpenStreetMap ODbL','city':'9 visible miniature sockets: A-B-E-G-I / C-D-E-F-H. Heights and obscured masses inferred; user map links reference view to area4.'})
(ROOT/'web/models/city.json').write_text(json.dumps(metadata,indent=2),encoding='utf8')
# Engineered heights also exported for accurate camera collision tests.
viewer_dem={**dem,'values':[[round(h(X0+i*STEP,Y0+j*STEP),3) for i in range(N)] for j in range(N)]}
(ROOT/'web/models/terrain.json').write_text(json.dumps(viewer_dem),encoding='utf8')
sc.world.color=(.4,.4,.4)
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'models/tokyo3_hakone_blockout.blend'))
bpy.ops.export_scene.gltf(filepath=str(ROOT/'web/models/tokyo3.glb'),export_format='GLB',export_draco_mesh_compression_enable=True,export_draco_mesh_compression_level=6,export_draco_position_quantization=16,export_draco_normal_quantization=10,export_draco_texcoord_quantization=12,export_extras=True)
print('BUILD_OK',len([o for o in sc.objects if o.type=='MESH']),'meshes',sum(len(o.data.polygons) for o in sc.objects if o.type=='MESH'),'faces',flush=True)
