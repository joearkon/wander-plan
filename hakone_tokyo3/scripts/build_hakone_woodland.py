"""Unit-height summer canopy variants for instancing across the Hakone diorama."""
import bpy, math, random
from mathutils import Vector
from pathlib import Path
bpy.ops.wm.read_factory_settings(use_empty=True)
material=bpy.data.materials.new('Hakone foliage and bark')
material.use_nodes=True
paint=material.node_tree.nodes.new('ShaderNodeVertexColor')
paint.layer_name='Canopy'
material.node_tree.links.new(paint.outputs['Color'],material.node_tree.nodes.get('Principled BSDF').inputs['Base Color'])
for kind,name in enumerate(('Cedar','Oak','Birch')):
    rng=random.Random((325 if kind==0 else 321+kind))
    verts=[]; faces=[]; colors=[]
    def rings(rows,tint):
        start=len(verts);n=len(rows[0])
        for row in rows: verts.extend(row)
        polys=[tuple(reversed(range(n)))]
        for j in range(len(rows)-1):
            for i in range(n):
                a=j*n+i;b=j*n+(i+1)%n;polys.append((a,b,b+n,a+n))
        polys.append(tuple(range((len(rows)-1)*n,len(rows)*n)))
        for poly in polys:
            faces.append(tuple(start+v for v in poly));colors.append(tint)
    def limb(a,b,r):
        a,b=Vector(a),Vector(b);axis=(b-a).normalized();u=axis.cross(Vector((0,1,0))).normalized();v=axis.cross(u)
        rings([[tuple(p+rr*(u*math.cos(i*math.tau/5)+v*math.sin(i*math.tau/5))) for i in range(5)] for p,rr in [(a,r),(b,r*.48)]],(.14,.112,.069) if kind!=2 else (.36,.34,.28))
    limb((0,0,0),(.016,-.014,.91),.029)
    # Exposed buttresses taper into the soil; the stem stays upright on a slope.
    for root in range(6):
        a=root*math.tau/6+rng.uniform(-.22,.22)
        reach=rng.uniform(.095,.155)
        bend=(reach*.43*math.cos(a+.14),reach*.43*math.sin(a+.14),.018)
        limb((0,0,.082),bend,.024)
        limb(bend,(reach*math.cos(a),reach*math.sin(a),-.045),.012)
    for j in range(12 if kind else 10):
        az=j*2.4+rng.uniform(-.33,.33);level=j/(11 if kind else 9)
        h=.34+.61*level
        reach=(.26 if kind==1 else .18)*(1-level)**.52 if kind else .055*(1-level)+.014
        x,y=math.cos(az)*reach,math.sin(az)*reach
        if kind:limb((.01,0,h-.17),(x,y,h),.015*(1-.5*level))
        w=(.21 if kind==1 else .16)*(1-.48*level) if kind else .36*(1-.72*level)
        rows=[];n=9 if kind else 12
        for k,(rad,dh) in enumerate([(.28,-.078),(.87,-.044),(1,.004),(.79,.064),(.40,.113),(.18,.128)]):
            row=[]
            for i in range(n):
                a=az+i*math.tau/n+k*.14;r=w*rad*rng.uniform(.92,1.07)
                row.append((x+r*math.cos(a),y+r*math.sin(a),h+dh*(.84 if kind==0 else 1)+rng.uniform(-.010,.010)))
            rows.append(row)
        tint=[(.057,.135,.064),(.086,.191,.072),(.121,.216,.085)][kind]
        rings(rows,tuple(v*rng.uniform(.91,1.09)*(.78+.3*level) for v in tint))
    m=bpy.data.meshes.new(name);m.from_pydata(verts,[],faces);m.update()
    o=bpy.data.objects.new(name,m);bpy.context.collection.objects.link(o)
    col=m.color_attributes.new(name='Canopy',type='FLOAT_COLOR',domain='CORNER')
    for f,t in zip(m.polygons,colors):
        f.use_smooth=True
        for i in f.loop_indices:
            v=m.vertices[m.loops[i].vertex_index].co
            light=.70+.45*v.z+.09*math.sin(31*v.x+11*v.y)
            col.data[i].color=tuple(c*light for c in t)+(1,)
    m.materials.append(material)
    o.location.x=kind*1.2
# Open-branched scale trees for the park. Each foliage spray grows from a
# lateral branch and divides into small leaflets in the close mesh.
for kind,species in enumerate(('Cedar','Oak','Birch')):
    for close in (False,True):
        rng=random.Random(803+kind)
        verts=[];faces=[];colors=[]
        bark=(.14,.105,.075) if kind!=2 else (.32,.30,.24)
        def face(indices,color):
            faces.append(indices);colors.append(color)
        def twig(a,b,r):
            axis=(b-a).normalized()
            side=axis.cross(Vector((0,1,0))).normalized()
            up=axis.cross(side)
            start=len(verts)
            for point,radius in ((a,r),(b,r*.52)):
                for k in range(3):
                    ang=k*math.tau/3
                    verts.append(point+radius*(math.cos(ang)*side+math.sin(ang)*up))
            for k in range(3):
                j=(k+1)%3
                face((start+k,start+j,start+3+j,start+3+k),bark)
        def spray(base,az,length,width,color):
            axis=Vector((math.cos(az),math.sin(az),(.19 if kind else -.2)+.24*math.sin(az*3.45+base.z*41)))
            side=Vector((-axis.y,axis.x,0))
            start=len(verts)
            # Broad rounded sprays give the miniature a leafy edge at oblique angles.
            outline=((.03,-.16),(.22,-.69),(.53,-.92),(.80,-.70),(.94,-.30),
                     (.96,.17),(.81,.62),(.56,.87),(.28,.77),(.09,.38))
            for dist,span in outline:
                verts.append(base+axis*(dist*length)+side*(span*width))
            hub=len(verts)
            verts.append(base+axis*(length*.52)+Vector((0,0,width*.17)))
            for k in range(len(outline)):
                face((start+k,start+(k+1)%len(outline),hub),color)
        origin=Vector((0,0,-.045))
        top=Vector((.035 if kind else 0,-.015,1))
        twig(origin,top,.032)
        for i in range(5):
            a=i*math.tau/5
            twig(Vector((.009*math.cos(a),.009*math.sin(a),.068+.009*i)),Vector((.13*math.cos(a),.13*math.sin(a),-.04)),.02)
        for j in range(16 if close else 11):
            t=j/(15 if close else 10)
            az=j*2.4+rng.uniform(-.25,.25)
            h=.25+.66*t
            radius=(.32 if kind==1 else .25)*(.45+.55*math.sin(math.pi*t)**.7)*(1-.55*t)
            if kind==0:radius=.32*(1-.78*t)
            axis=Vector((math.cos(az),math.sin(az),0))
            base=origin.lerp(top,h);tip=base+axis*radius+Vector((0,0,.08+.06*kind))
            twig(base,tip,.012*(1-.5*t))
            for side in (-1,1):
                fork=az+side*.64
                point=base.lerp(tip,.68)
                shoot=point+Vector((math.cos(fork)*.09,math.sin(fork)*.09,.05))
                twig(point,shoot,.006)
                color=tuple(v*(.72+.29*t+.20*rng.random()) for v in ((.046,.125,.072),(.069,.169,.071),(.102,.192,.078))[kind])
                spray(point,fork,.12+.54*radius,.05+.17*radius,color)
                # Overlapping fans around the twig tip read as foliage from
                # above and from the side, with visible air between branches.
                for fan in range(4 if close else 3):
                    bearing=fork+fan*2.37+.25*math.sin(j+fan)
                    hub=point.lerp(shoot,.71+.09*fan)
                    spray(hub,bearing,.12+.24*radius,.059+.07*radius,color)
                if close:
                    for k in range(4):
                        d=k/5
                        stem=point+Vector((math.cos(fork),math.sin(fork),.19))*(d*(.12+.54*radius))
                        spray(stem,fork+(-1 if k%2 else 1)*.92,.055,.028,color)
        name='Park'+species+('Close' if close else 'Far')
        m=bpy.data.meshes.new(name);m.from_pydata(verts,[],faces);m.update()
        o=bpy.data.objects.new(name,m);bpy.context.collection.objects.link(o)
        o.location=(kind*1.2,1.5 if close else 3,0)
        col=m.color_attributes.new(name='Canopy',type='FLOAT_COLOR',domain='CORNER')
        for poly,color in zip(m.polygons,colors):
            for i in poly.loop_indices:col.data[i].color=(*color,1)
        m.materials.append(material)
# Distant crowns retain gaps and branch silhouettes at a few pixels per tree.
for kind,species in enumerate(('Cedar','Oak','Birch')):
    verts=[];faces=[];colors=[]
    def wedge(a,b,c,d,tint):
        off=len(verts)
        verts.extend((a,b,c,d))
        faces.extend(((off,off+1,off+2),(off,off+2,off+3)))
        colors.extend((tint,tuple(x*.86 for x in tint)))
    for i in range(3):
        a=i*math.tau/3;b=(i+1)*math.tau/3
        wedge((.026*math.cos(a),.026*math.sin(a),-.025),
              (.026*math.cos(b),.026*math.sin(b),-.025),
              (.012*math.cos(b),.012*math.sin(b),.94),
              (.012*math.cos(a),.012*math.sin(a),.94),(.16,.115,.075))
    for i in range(18):
        t=i/17;az=i*2.4+kind
        radius=(.38*(1-.7*t) if kind==0 else .22+.19*math.sin(t*math.pi))
        dx=radius*math.cos(az);dy=radius*math.sin(az);h=.3+.62*t
        tint=tuple(c*(.74+.32*t) for c in ((.049,.132,.075),(.072,.174,.074),(.103,.195,.082))[kind])
        # Round the outer end even in the skyline LOD.
        start=len(verts)
        for reach,side,lift in ((0,0,-.035),(.48,-.35,0),(.84,-.29,.032),
                                (.98,-.09,.055),(.96,.15,.065),(.70,.39,.081),(.34,.29,.04)):
            verts.append((dx*reach-dy*side,dy*reach+dx*side,h+lift))
        for k in range(1,6):
            faces.append((start,start+k,start+k+1));colors.append(tint)
    name='Park'+species+'Distant';mesh=bpy.data.meshes.new(name);mesh.from_pydata(verts,[],faces);mesh.update()
    obj=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(obj);obj.location=(kind*1.2,4.5,0)
    col=mesh.color_attributes.new(name='Canopy',type='FLOAT_COLOR',domain='CORNER')
    for poly,tint in zip(mesh.polygons,colors):
        for idx in poly.loop_indices:col.data[idx].color=(*tint,1)
    mesh.materials.append(material)
for suffix in ('Close','Far','Distant','General'):
    collection=bpy.data.collections.new('Canopy '+suffix)
    bpy.context.scene.collection.children.link(collection)
    for obj in list(bpy.context.scene.collection.objects):
        if obj.name.endswith(suffix) or (suffix=='General' and not obj.name.startswith('Park')):
            collection.objects.link(obj)
            bpy.context.scene.collection.objects.unlink(obj)
bpy.context.preferences.filepaths.save_version=0
for a in bpy.context.screen.areas:
    if a.type=='VIEW_3D':
        a.spaces.active.shading.color_type='VERTEX';a.spaces.active.region_3d.view_location=(1.2,0,.5);a.spaces.active.region_3d.view_distance=4
bpy.ops.wm.save_as_mainfile(filepath=str(Path.cwd()/'hakone-woodland.blend'),compress=True)
bpy.ops.export_scene.gltf(filepath=str(Path.cwd()/'web/models/hakone-woodland.glb'),export_materials='EXPORT',export_vertex_color='ACTIVE',export_all_vertex_colors=True)

