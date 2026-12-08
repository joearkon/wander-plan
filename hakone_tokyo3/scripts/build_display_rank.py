"""Blender miniature exterior for the lakeside and central retractable stage props."""
from pathlib import Path
import math
import bpy
from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True)
surfaces={}
for name,rgb,metal in [('Ceramic',(.49,.53,.48),.18),('Edge',(.29,.33,.31),.45),('Graphite',(.065,.083,.084),.45),('Vent',(.13,.16,.16),.38),('Label',(.65,.54,.36),.2)]:
    m=bpy.data.materials.new(name);m.diffuse_color=(*rgb,1);m.use_nodes=True
    shader=m.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value=(*rgb,1)
    shader.inputs['Metallic'].default_value=metal
    shader.inputs['Roughness'].default_value=.68
    surfaces[name]=m
parts=[]
def block(x,y,z,w,d,h,finish,tilt=0):
    bpy.ops.mesh.primitive_cube_add(size=1,location=(x,y,z))
    o=bpy.context.object
    for v in o.data.vertices:
        v.co.x*=w;v.co.y*=d;v.co.z*=h
    o.rotation_euler.x=tilt
    bevel=o.modifiers.new('Edge highlight','BEVEL');bevel.width=min(.065,w/6,d/6,h/6);bevel.segments=1
    bpy.ops.object.modifier_apply(modifier=bevel.name)
    o.data.materials.append(surfaces[finish]);parts.append(o)
    return o
def rib(a,b,w,finish):
    delta=Vector(b)-Vector(a)
    o=block(*((Vector(a)+Vector(b))/2),w,w,delta.length,finish)
    o.rotation_euler=delta.to_track_quat('Z','Y').to_euler()
def join(name):
    bpy.ops.object.select_all(action='DESELECT')
    for o in parts:o.select_set(True)
    bpy.context.view_layer.objects.active=parts[0];bpy.ops.object.join()
    o=bpy.context.object;o.name=name
    bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
    assert not o.data.validate() and all(f.area>0 for f in o.data.polygons)
    parts.clear()
# Model axes: front is -Y. Keep the upper cage open to the skyline.
def disc(x,y,z,r,depth,finish):
    bpy.ops.mesh.primitive_cylinder_add(vertices=32,radius=r,depth=depth,location=(x,y,z),rotation=(math.pi/2,0,0))
    o=bpy.context.object;o.data.materials.append(surfaces[finish]);parts.append(o)
block(0,0,.22,6,5.1,.44,'Edge')
for x in [-2.57,0,2.57]:
    for y in [1.2,2.24]:
        block(x,y,5.88,.17,.19,11.35,'Graphite')
    for j in range(5):
        z=.50+2.20*j
        rib((x,1.2,z),(x,2.24,z+2.17),.11,'Vent')
        block(x,1.72,z,.20,1.18,.12,'Edge')
for j in range(6):
    z=.46+2.19*j
    block(0,2.24,z,5.36,.20,.18,'Graphite')
    if j<5:
        for x in [-2.57,0]:
            rib((x,2.24,z),(x+2.57,2.24,z+2.19),.13,'Vent')
block(0,.10,3.98,5.10,1.84,7.18,'Ceramic')
# Lower facade inclines towards its feet. Pale piers separate the dark recessed runs.
for x in [-2.12,0,2.12]:
    rib((x,-2.18,.48),(x,-.94,5.8),.36,'Edge')
for x in [-1.04,1.04]:
    rib((x,-2.06,.48),(x,-.85,5.86),1.31,'Graphite')
    for j in range(20):
        z=.65+j*.257;y=-2.08+(z-.48)*.224
        block(x,y-.65,z,1.28,.13,.08,'Vent',-.22)
for side in [-1,1]:
    for j in range(9):
        block(side*2.48,-.04,.78+j*.78,.25,1.99,.74,'Ceramic' if j%4 else 'Edge')
    block(side*1.72,-.18,7.78,1.46,1.44,1.25,'Ceramic')
block(0,-1.13,5.95,5.14,.73,.14,'Edge')
for x in [-2.42,-1.63,-.82,0,.82,1.63,2.42]:
    block(x,-1.46,6.21,.055,.055,.50,'Graphite')
for z in [6.19,6.44]:block(0,-1.46,z,4.94,.052,.054,'Graphite')
# Large inset disc and segmented external arch, offset to one side as in the concept.
disc(-.90,.65,9.36,1.42,.52,'Edge')
disc(-.90,.35,9.36,1.26,.12,'Ceramic')
disc(-.62,.26,9.22,.16,.08,'Label')
from mathutils.geometry import interpolate_bezier
curve=interpolate_bezier(Vector((-1.83,.12,8.23)),Vector((-3.05,.12,11.38)),Vector((.08,.12,11.28)),Vector((1.10,.12,10.65)),19)
curve+=interpolate_bezier(curve[-1],Vector((3.15,.12,10.30)),Vector((2.81,.12,9.31)),Vector((2.44,.12,8.16)),13)[1:]
for a,b in zip(curve,curve[1:]):
    d=b-a;o=block(*((a+b)/2),.33,.43,d.length*.94,'Vent');o.rotation_euler=d.to_track_quat('Z','Y').to_euler()
disc(0,-.95,7.39,.67,.45,'Graphite')
join('Frame')
# Miniature closed cast shapes, around a single artistic animation pivot.
disc(0,0,0,.56,.31,'Edge')
for i in range(6):
    a=i*math.tau/6;x=.32*math.cos(a);z=.32*math.sin(a)
    disc(x,-.59,z,.145,.94,'Graphite')
    disc(x,-1.08,z,.15,.08,'Edge')
    disc(x,-1.13,z,.105,.025,'Graphite')
disc(0,-.78,0,.49,.15,'Vent')
join('Tip')
bpy.ops.export_scene.gltf(filepath=str(Path(__file__).resolve().parents[1]/'web/models/display-rank.glb'))
