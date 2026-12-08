"""Segmented sun-collector study from user references; original inferred dimensions."""
CENTERS=[(-1930+108*c+15*r,-2840+102*r) for r in range(3) for c in range(2)]

import math
def opening(x,y):
 return [(x+30*math.cos(i*math.tau/64),y+30*math.sin(i*math.tau/64)) for i in range(64)]

def build_collectors(Batch,mats,h,collections):
 import bpy,math
 from mathutils import Vector
 sites=[]
 def beam(batch,a,b,width,depth):
  a,b=Vector(a),Vector(b);axis=(b-a).normalized();u=axis.cross(Vector((0,1,0)))
  if u.length<.1:u=axis.cross(Vector((1,0,0)))
  u.normalize();v=axis.cross(u).normalized();verts=[]
  for p in [a,b]:verts.extend([tuple(p+u*width*s/2+v*depth*k/2) for s,k in [(-1,-1),(1,-1),(1,1),(-1,1)]])
  for q in [(3,2,1,0),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7),(4,5,6,7)]:batch.face([verts[j] for j in q])
 def cylinder(batch,x,y,z,r,height,n=24):
  ring=[(x+r*math.cos(k*math.pi*2/n),y+r*math.sin(k*math.pi*2/n)) for k in range(n)]
  batch.face([(a,b,z) for a,b in ring[::-1]]);batch.face([(a,b,z+height) for a,b in ring])
  for (a,b),(aa,bb) in zip(ring,ring[1:]+ring[:1]):batch.face([(a,b,z),(aa,bb,z),(aa,bb,z+height),(a,b,z+height)])
 for i,(x,y) in enumerate(CENTERS):
  assembly=bpy.data.objects.new(f'GR_CollectorAssembly_{i:02}',None);collections['04'].objects.link(assembly)
  base=738.2
  body=Batch();inlet=Batch();lenses=Batch()
  def lathe(batch,profile,origin=(x,y,737),rot=None,n=64,loop=False):
   rings=[]
   for r,z in profile:
    ring=[]
    for j in range(n):
     a=math.tau*j/n;v=Vector((r*math.cos(a),r*math.sin(a),z))
     if rot:v=rot@v
     ring.append(tuple(v[k]+origin[k] for k in range(3)))
    rings.append(ring)
   if loop:rings.append(rings[0])
   else:batch.face(rings[0][::-1]);batch.face(rings[-1])
   for a,b in zip(rings,rings[1:]):
    for j in range(n):batch.face([a[j-1],a[j],b[j],b[j-1]])
  def dish(r):return -9+9.4*(r/30)**2
  lathe(body,[(30,-11),(30,.4)]+[(r,dish(r)) for r in range(28,0,-2)])
  lathe(inlet,[(29.95,-.4),(38.65,-.4),(38.65,.45),(37.8,1.18),(36.6,1.18),(36.5,.55),(35.5,.55),(35.4,1.2),(31,1.2),(30,.55)],loop=True)
  for rr in [31.5,34.9,37.5]:
   lathe(body,[(rr-.18,1.12),(rr+.18,1.12),(rr+.18,1.31),(rr-.18,1.31)],loop=True)
  # Radial panel seams and the inner concentric lip make the depth readable.
  lathe(inlet,[(26.9,dish(26.9)-.09),(27.2,dish(27.2)-.09),(27.2,dish(27.2)+.15),(26.9,dish(26.9)+.15)],loop=True)
  for j in range(24):
   a=math.tau*j/24
   def at(r):return (x+r*math.cos(a),y+r*math.sin(a),737+dish(r))
   beam(inlet,at(20.2),at(26.87),.16,.18)
   cylinder(body,x+38.2*math.cos(a),y+38.2*math.sin(a),737.6,.33,.6,8)
  for radius,count in [(0,1),(8,6),(16,12)]:
   for j in range(count):
    a=math.tau*j/count;dx=radius*math.cos(a);dy=radius*math.sin(a)
    origin=(x+dx,y+dy,736.69+dish(radius))
    normal=Vector((-dx*18.8/900,-dy*18.8/900,1)).normalized()
    q=Vector((0,0,1)).rotation_difference(normal)
    lathe(inlet,[(2.64,-.4),(2.64,.38),(2.42,.87),(2.18,.87),(2.1,.25)],origin,q,24)
    lathe(lenses,[(2.13,.23),(2.13,.48),(1.7,.71),(.86,.86)],origin,q,24)
  for b,name,mat in [(body,'Fixed_Core',2),(inlet,'Light_Inlet',5),(lenses,'Inlet_Lenses',9)]:
   ob=b.mesh(f'SM_Collector_{name}_{i:02}',mat,'04');ob.parent=assembly
  pivot=bpy.data.objects.new(f'GR_SolarHead_{i:02}',None);collections['04'].objects.link(pivot);pivot.location=(x,y,base+122);pivot.parent=assembly
  scale=[1,.91,.985,.895,.97,.88][i]
  pivot.scale.z=scale
  pivot.location.z=base+122*scale
  frame=Batch();mirror=Batch()
  # Continuous dark casing with staggered edge fins and stepped finials.
  frame.box(0,2,-122.06,24.5,6.3,6.35)
  frame.box(0,1,-116.3,24.6,8,231)
  for side,rise in [(-1,4),(1,0)]:
   xx=side*12.3
   frame.box(xx,.7,-116.2,1.9,11.6,232+rise)
   frame.box(xx+side*.87,1,-115,.55,6,230+rise)
   frame.box(side*8,5,-116,1.7,2,229)
  # Swept crest, continuous with the mirror casing.
  for k in range(24):
   xx=k-11.5
   crest=3+11*math.sqrt((24-k)/24)
   frame.box(xx,1,114.51,.994,7.94,crest)
   mirror.box(xx,-3.37,113.64,.989,.91,crest+.48)
  # Slanted joint low on the face; narrow seams divide the tall mirror tiles.
  beam(frame,(-11.5,-3.99,-57),(11.5,-3.99,-48),2.5,.88)
  for row in range(36):
   for col in range(6):
    mirror.box((col-2.5)*3.8,-3.36,-115+row*6.35,3.76,.94,6.29)
  for zz in range(-100,111,30):
   frame.box(0,5.5,zz,16,1.3,1)
  # Back spine, inset bracing and paired service channels.
  for side in (-1,1):
   frame.box(side*3.4,5.8,-113,1.1,2,226)
   for k in range(7):
    zz=-100+k*30
    beam(frame,(side*3.4,5.9,zz),(side*8,5.9,zz+29),.72,.85)
  # Offset the blade to the track. Curved cheeks wrap around the bowl.
  for b in (frame,mirror):b.v=[(a,c+30,z) for a,c,z in b.v]
  for side in (-1,1):
   rings=[]
   for j in range(33):
    t=j/32;angle=side*(.345+t*1.47)
    height=3.1+81*(1-t**.53)**2
    rings.append([(r*math.sin(angle),r*math.cos(angle),-122+z) for r,z in [(31.1,0),(35.2,0),(34.5,height),(31.7,height)]])
   frame.face(rings[0][::-1]);frame.face(rings[-1])
   for a,b in zip(rings,rings[1:]):
    for k in range(4):frame.face([a[k-1],a[k],b[k],b[k-1]])
  f=frame.mesh(f'SM_SolarFrame_{i:02}',8,'04');f.parent=pivot
  m=mirror.mesh(f'SM_SolarMirror_{i:02}',9,'04');m.parent=pivot
  # Source geometry is local to each articulated head. Three.js instances these batches.
  sites.append(dict(id=i,scale=scale,pivot=[x,base+122*scale,-y],receiver=[x,728.55,-y],orbit=26.17,base=base,studyHeight=259.3*scale))
 return sites
