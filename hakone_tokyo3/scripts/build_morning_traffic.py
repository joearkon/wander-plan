"""Blender traffic miniatures; longitudinal body stations run rear to front."""
import bpy, math, random
from pathlib import Path
from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True)
palette=['dddacb','63838b','444d59','924d44','a7a9a1','ba9c68','d1d3c7','c7c9b6']
def rgb(value):
    return tuple(((int(value[i:i+2],16)/255+.055)/1.055)**2.4 for i in (0,2,4))
for k,paint in enumerate(palette):
    pieces=[]
    def finish(obj,color,bevel=0):
        if bevel:
            mod=obj.modifiers.new('pressed edges','BEVEL');mod.width=bevel;mod.segments=2
            bpy.context.view_layer.objects.active=obj;bpy.ops.object.modifier_apply(modifier=mod.name)
        mesh=obj.data;col=mesh.color_attributes.new(name='Paint',type='FLOAT_COLOR',domain='CORNER')
        for poly in mesh.polygons:
            for i in poly.loop_indices:
                v=mesh.vertices[mesh.loops[i].vertex_index].co
                shade=.91+.07*min(1,max(0,v.z+obj.location.z))+.02*math.sin(v.x*17+v.y*13)
                col.data[i].color=(*[a*shade for a in rgb(color)],1)
        pieces.append(obj);return obj
    def box(x,y,z,w,l,h,color, bevel=.018):
        bpy.ops.mesh.primitive_cube_add(size=1,location=(x,-y,z))
        o=bpy.context.object;o.dimensions=(w,l,h);bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
        return finish(o,color,bevel)
    def shell(rows,color):
        verts=[];faces=[]
        for y,w,b,h in rows:
            verts.extend([(-w,-y,b),(w,-y,b),(w*.96,-y,h),(-w*.96,-y,h)])
        faces.append((0,1,2,3))
        for i in range(len(rows)-1):
            for j in range(4):
                a=i*4+j;b=i*4+(j+1)%4;faces.append((a,a+4,b+4,b))
        n=len(verts);faces.append(tuple(reversed(range(n-4,n))))
        m=bpy.data.meshes.new('bodywork');m.from_pydata(verts,[],[f[::-1] for f in faces]);m.update()
        o=bpy.data.objects.new('bodywork',m);bpy.context.collection.objects.link(o);finish(o,color,.035)
    bus=k==7;van=k in (1,6);wagon=k in (3,4)
    length=8.7 if bus else 3.55 if k==1 else 4.5 if van or wagon else 4.24
    w=1.11 if bus else .84;h=2.83 if bus else 1.85 if van else 1.52
    L=length/2; tire=.43 if bus else .31
    shell([(-L,w*.94,.34,.82),(-L*.84,w,.31,.95),(L*.69,w,.31,.91),(L,w*.91,.38,.76)],paint)
    back=-L*(.98 if bus or van else .91 if wagon else .71);front=L*(.97 if bus else .81 if van else .52)
    roofBack=back+(.1 if bus else .22 if wagon or van else .46);roofFront=front-(.14 if bus else .49)
    shell([(back,w*.86,.86,.93),(roofBack,w*.89,.86,h-.055),(roofFront,w*.87,.86,h-.055),(front,w*.89,.84,.91)],'35464f')
    box(0,(roofBack+roofFront)/2,h-.04,w*1.78,roofFront-roofBack,.12,paint,.05)
    for side in [-1,1]:
        for station in range(7 if bus else 3):
            y=roofBack+(roofFront-roofBack)*station/(6 if bus else 2)
            box(side*w*.865,y,(h+.88)/2,.06,.084,h-.91,paint)
        box(side*w*.98,.03,.43,.036,length*.76,.07,'505553')
        for y in [back*.45,front*.42]:box(side*w,y,.835,.033,.19,.038,'afb0a5')
        box(side*(w+.084),front*.76,1.05,.17,.25,.125,paint,.035)
        for direction in [-1,1]:
            y=direction*(L-.02);col='b63d31' if direction<0 else 'eee7c7'
            box(side*w*.65,y,.698,.33,.08,.146,col,.026)
        for axle in [-1,1]:
            for offset,r,depth,col in [(0,tire,.20,'292b2b'),(.103,tire*.61,.036,'9eaaa8'),(.128,tire*.29,.024,'505b60')]:
                bpy.ops.mesh.primitive_cylinder_add(vertices=16,radius=r,depth=depth,rotation=(0,math.pi/2,0),location=(side*(w-.06+offset),axle*L*.63,tire))
                finish(bpy.context.object,col,.008)
    for d in [-1,1]:
        box(0,d*L,.435,w*1.87,.09,.13,'676d6d')
        box(0,d*(L+.05),.55,.36,.025,.15,'dddcc7',.005)
    for j in range(3):box(0,L+.006,.68+j*.043,w*.66,.027,.017,'343a3d',0)
    bpy.ops.object.select_all(action='DESELECT')
    for o in pieces:o.select_set(True)
    bpy.context.view_layer.objects.active=pieces[0];bpy.ops.object.join()
    o=bpy.context.object;bpy.ops.object.transform_apply(location=True,rotation=True,scale=True);o.name='Traffic'+str(k)
    o.location.x=k*3
bpy.ops.export_scene.gltf(filepath=str(Path.cwd()/'web/models/morning-traffic.glb'),export_materials='NONE',export_vertex_color='ACTIVE',export_all_vertex_colors=True)
