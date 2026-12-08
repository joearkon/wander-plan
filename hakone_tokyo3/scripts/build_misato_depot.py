"""Build the Misato maintenance depot dressing in the depot's survey coordinates."""
from pathlib import Path
import math
import bpy
import numpy as np
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
# A seamless, low-contrast aggregate texture shared by concrete and painted metal.
rng = np.random.default_rng(41)
size = 256
y, x = np.mgrid[:size, :size]
tone = np.clip(.90 + .035*np.sin(x*2*np.pi/64 + np.sin(y*2*np.pi/128)) +
               .012*np.cos(y*2*np.pi/32) + rng.normal(0,.024,(size,size)), .72,1)
pixels = np.ones((size,size,4),dtype=np.float32)
pixels[:,:,:3] = tone[:,:,None]
grain = bpy.data.images.new('Cast aggregate and rain wash',size,size)
grain.pixels.foreach_set(pixels.ravel())
grain.pack()
materials = {}
def mat(name, rgb, metal=0, rough=.75, glow=0, wear=False):
    m=bpy.data.materials.new(name)
    m.diffuse_color=(*rgb,1)
    m.use_nodes=True
    tree=m.node_tree
    bs=tree.nodes.get('Principled BSDF')
    bs.inputs['Base Color'].default_value=(*rgb,1)
    bs.inputs['Metallic'].default_value=metal
    bs.inputs['Roughness'].default_value=rough
    if wear:
        # Tint the aggregate atlas itself so glTF carries the finish without custom shaders.
        tint=grain.copy()
        tint.name=name+' finish'
        rgba=pixels.copy()
        rgba[:,:,:3]*=np.power(rgb,1/2.2)
        tint.pixels.foreach_set(rgba.ravel())
        tint.pack()
        tex=tree.nodes.new('ShaderNodeTexImage')
        tex.image=tint
        tree.links.new(tex.outputs['Color'],bs.inputs['Base Color'])
    if glow:
        bs.inputs['Emission Color'].default_value=(*rgb,1)
        bs.inputs['Emission Strength'].default_value=glow
    materials[name]=m
mat('concrete',(.44,.45,.42),wear=True)
mat('steel',(.15,.20,.21),.53,.55,wear=True)
mat('zinc',(.42,.48,.47),.58,.45)
mat('rubber',(.038,.045,.041))
mat('stripe',(.68,.58,.29))
mat('enamel',(.66,.68,.61),.18,.55,wear=True)
mat('windows',(.085,.17,.20),.5,.25)
mat('amber',(.70,.36,.067),.22,.55,wear=True)
mat('lamp',(.96,.79,.55),glow=2.5)
mat('red',(.55,.10,.06))
parts=[]
def finish(o,name,m):
    o.name=name
    o.data.materials.append(materials[m])
    parts.append(o)
    return o
def box(name,s,l,h,w,d,H,m):
    bpy.ops.mesh.primitive_cube_add(size=1,location=(-s,-l,h))
    o=bpy.context.object
    for v in o.data.vertices:
        v.co.x*=w
        v.co.y*=d
        v.co.z*=H
    return finish(o,name,m)
def rod(name,a,b,r,m,n=10):
    a,b=[Vector((-s,-l,h)) for s,l,h in [a,b]]
    axis=b-a
    bpy.ops.mesh.primitive_cylinder_add(vertices=n,radius=r,depth=axis.length,location=(a+b)/2)
    o=bpy.context.object
    o.rotation_euler=axis.to_track_quat('Z','Y').to_euler()
    return finish(o,name,m)

# Front deck: sectional fascia, bearing seats, drains, and exposed steel edge beam.
for i in range(12):
    s=2.45+i*1.92
    box('Precast fascia',s,-16.07,-.64,1.88,.16,1.09,'concrete')
    for dx in [-.7,.7]:
        rod('Recessed fixing',(s+dx,-16.15,-.87),(s+dx,-16.18,-.87),.055,'steel')
for h in [-.18,-1.16]:
    box('Continuous edge angle',13,-16.18,h,23,.17,.10,'zinc')
for s in [2.85,23.18]:
    rod('Downpipe',(s,-14.84,-7.9),(s,-14.84,-1.12),.12,'zinc')
    for h in [-6.8,-4.1,-1.8]:
        box('Pipe collar',s,-14.84,h,.35,.34,.09,'steel')
# Track walkways and joints; keep clear of traversing turnouts.
for s in [6.78,11.13,15.48,19.83]:
    for l in [5.1,7.1,9.1,11.1,13.1,15.1,17.1]:
        box('Inspection tread',s,l,.20,.67,1.94,.23,'steel')
        for off in [-.67,-.21,.25,.71]:
            box('Tread rib',s,l+off,.333,.62,.07,.036,'zinc')
for l in [-12,-7,-2,3,8,13]:
    box('Walkway toe board',24.38,l,.69,.07,4.95,.22,'stripe')
# Deep eaves, slender mullions, service lights and a roof ventilation bank.
for h in [6.42,7.54]:
    box('Window drip flashing',13,3.13,h,23.35,.28,.10,'zinc')
for s in [4,8,12,16,20,23]:
    box('Soffit housing',s,3.5,5.68,.96,.43,.16,'steel')
    box('Soffit diffuser',s,3.5,5.58,.80,.31,.05,'lamp')
for s in [4.7,8.1]:
    box('Roof ventilator',s,9,6.72,2.5,2.1,1.05,'enamel')
    for j in range(7):
        box('Louver',s,7.92,6.36+j*.11,2.18,.08,.045,'steel')
# Lower apron finished floor -8.375. Distinct unloading and staff parking bays.
floor=-8.37
for s in [4.8,8.0,11.2,14.4,20.0]:
    box('Apron paint',s,-28,floor+.028,.10,6.6,.035,'enamel')
for s in [6.4,9.6,12.8]:
    box('Wheel stop',s,-30.55,floor+.11,1.65,.29,.22,'concrete')
for l in range(-32,12,4):
    box('Street center dash',29,l,-8.35,.13,1.8,.035,'stripe')
for s in [25.5,32.5]:
    box('Street edge',s,-11,-8.35,.11,52,.035,'enamel')
for j in range(8):
    box('Pedestrian crossing',25.9+j*.86,-15,-8.34,.40,2.35,.035,'enamel')
for l in [-26,-18,-10,-2,6]:
    box('Drain grate',25.45,l,-8.33,.48,1.18,.06,'steel')
    for k in range(5):
        box('Drain slot',25.45,l-.42+k*.21,-8.29,.33,.07,.035,'rubber')
for l in [-13,-6,1,8]:
    box('Workshop light bracket',21,l,-1.64,.22,.32,.55,'steel')
    box('Workshop batten',21,l,-1.98,3.2,.38,.16,'zinc')
    box('Workshop diffuser',21,l,-2.085,3,.25,.06,'lamp')
for s in [6.1,12.2,18.3]:
    box('Loading shutter',s,13.76,-5.73,4.55,.15,4.6,'zinc')
    for j in range(12):
        box('Rolled shutter seam',s,13.65,-7.8+j*.36,4.35,.07,.055,'steel')
    box('Door header',s,13.62,-3.35,4.88,.37,.32,'enamel')
# Parked workshop vehicles with wheel hubs, divided glazing and lamp clusters.
def van(s,l,cargo=False):
    w=2.32 if cargo else 1.72
    length=6.3 if cargo else 3.8
    wheel=.44 if cargo else .34
    for side in [-1,1]:
        for dy in [-.31*length,.31*length]:
            for radius,edge,m in [(wheel,.09,'rubber'),(.54*wheel,.12,'zinc')]:
                rod('Wheel', (s+side*(w/2-.25),l+dy,floor+wheel),(s+side*(w/2+edge),l+dy,floor+wheel),radius,m,16)
    box('Chassis',s,l,floor+.64,w,length,.62,'steel')
    cab=l-length*.30
    box('Cab enamel',s,cab,floor+1.03,w,1.42,.62,'enamel')
    box('Cab glass',s,cab+.04,floor+1.62,w-.12,1.26,.60,'windows')
    box('Cab roof',s,cab+.04,floor+1.97,w,1.38,.12,'enamel')
    body=length*.59
    box('Goods body',s,l+length*.185,floor+1.59,w,body,1.75,'enamel')
    for side in [-1,1]:
        for j in range(7):
            box('Body stiffener',s+side*(w/2+.02),l-.09*length+j*body/7,floor+1.6,.05,.06,1.55,'zinc')
        box('Headlamp',s+side*w*.35,cab-.72,floor+1,.31,.05,.20,'lamp')
van(16.9,-18,True)
van(6.4,-27.15)
# Small pallet stacks and a forklift with visible fork carriage under the canopy.
for s,l in [(5,-6),(7,-5),(6,1)]:
    box('Pallet',s,l,floor+.13,1.55,1.35,.24,'amber')
    box('Transit case',s,l,floor+.84,1.36,1.18,1.18,'enamel')
    for dx in [-.43,.43]:
        box('Packing strap',s+dx,l,floor+1.45,.07,1.2,.045,'steel')
s,l=11,-21
for dx in [-.77,.77]:
    for dy in [-.88,.88]:
        rod('Lift tire',(s+dx-.16,l+dy,floor+.39),(s+dx+.16,l+dy,floor+.39),.39,'rubber',16)
box('Counterweight',s,l,floor+.88,1.62,2.7,.94,'amber')
box('Seat',s,l,floor+1.44,.69,.70,.20,'rubber')
for dx in [-.68,.68]:
    for dy in [-.73,.73]:
        box('Cab pillar',s+dx,l+dy,floor+1.96,.10,.11,1.32,'steel')
    box('Lift mast',s+dx*.75,l-1.50,floor+1.68,.16,.21,2.95,'steel')
    box('Tine',s+dx*.75,l-2.24,floor+.23,.18,1.58,.12,'zinc')
box('Overhead guard',s,l,floor+2.67,1.65,1.89,.17,'amber')
box('Fork carriage',s,l-1.53,floor+.68,1.42,.28,.58,'steel')
bpy.ops.object.select_all(action='SELECT')
bpy.context.view_layer.objects.active=parts[0]
bpy.ops.object.join()
obj=bpy.context.object
obj.name='Misato double-deck depot fittings'
bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
assert not obj.data.validate() and all(p.area>1e-7 for p in obj.data.polygons)
bpy.ops.export_scene.gltf(filepath=str(ROOT/'web/models/misato-depot.glb'),export_format='GLB',export_yup=True)

