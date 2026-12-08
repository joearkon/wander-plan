import pathlib,sys,json,bpy
ROOT=pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0,'C:/Users/Administrator/.agents/skills/blender-asset-qa/scripts')
import qa_check,review_shots
sys.path.insert(0,'C:/Users/Administrator/.agents/skills/blender-scene-setup/scripts')
import scene_audit
reports={}
# These are separate environmental assets, not one assembly. Check one moving tower,
# one armor panel and continuous terrain separately; distributed blocks legitimately
# have detached islands and are documented below instead of mislabeled loose parts.
for name in sorted(o.name for o in bpy.data.objects if o.name.startswith('SM_Lift_Tower_'))+sorted(o.name for o in bpy.data.objects if o.name.startswith('GR_CollectorAssembly_'))+['SM_GSI_Hakone_Terrain','SM_Engineered_Ground_With_Actual_Vault_Openings']:
 ob=bpy.data.objects.get(name)
 reports[name]=qa_check.run(objects=[name]+[c.name for c in ob.children_recursive if c.type=='MESH'],profile='game',uv=False)
# Hatch leaves are independent rigid solids, not detached parts of one panel.
# Check every exported leaf independently, with the standard mesh tolerances.
import math
city=json.loads((ROOT/'web/models/city.json').read_text(encoding='utf8'))
for gate in [o for o in bpy.data.objects if o.name.startswith('SM_Hatch_')]:
 pitch=city['towers'][int(gate.name.split('_')[2])]['openingW']/20
 groups=[[] for _ in range(10)]
 for face in gate.data.polygons:
  ids={math.floor(abs(gate.data.vertices[v].co.x)/pitch) for v in face.vertices}
  assert len(ids)==1
  groups[ids.pop()].append(list(face.vertices))
 for k,faces in enumerate(groups):
  assert faces
  ids=sorted({v for f in faces for v in f})
  mesh=bpy.data.meshes.new('leaf')
  mesh.from_pydata([tuple(gate.data.vertices[v].co) for v in ids],[],[[ids.index(v) for v in f] for f in faces])
  mesh.materials.append(gate.data.materials[0])
  obj=bpy.data.objects.new(gate.name+'_leaf'+str(k),mesh)
  bpy.context.collection.objects.link(obj);obj.matrix_world=gate.matrix_world.copy()
  reports[obj.name]=qa_check.run(objects=[obj.name],profile='game',uv=False)
  bpy.data.objects.remove(obj,do_unlink=True);bpy.data.meshes.remove(mesh)
reports['fixed_city']=qa_check.run(objects=['SM_Study_NonRetractable_City_Blocks','SM_Fixed_City_Horizontal_Ribbon_Windows','SM_Study_Roof_Planes'],profile='game',uv=False)
reports['fixed_court']=qa_check.run(objects=['SM_Fixed_Court_Sloped_Basins','SM_Fixed_Court_Recessed_Floors','SM_Fixed_Court_Concrete_Rims'],profile='game',uv=False)
reports['housing']=qa_check.run(objects=['SM_Study_East_Hillside_Residential','SM_Housing_Windows','SM_Housing_Roofs','SM_Study_District_Retaining_Plinths'],profile='game',uv=False)
reports['audit']=scene_audit.run(fix=['purge'])
(ROOT/'qa/asset_qa.json').write_text(json.dumps(reports,indent=2),encoding='utf8')
print('QA_SUMMARY',json.dumps({k:{'pass':v.get('pass'),'errors':v.get('errors'),'warnings':v.get('warnings')} for k,v in reports.items() if k!='audit'}),flush=True)
print('AUDIT',json.dumps(reports['audit']),flush=True)
assert all(v.get('pass') for k,v in reports.items() if k!='audit'),'Mesh QA failed'
review_shots.run(objects=['SM_Lift_Tower_05','SM_Hatch_05_L'],mode='random',res=360,out=str(ROOT/'qa/tower_random.png'))
review_shots.run(objects=['SM_Lift_Tower_05'],mode='wire',res=360,out=str(ROOT/'qa/tower_wire.png'))
# Real model thumbnail, no movie stills in viewer assets.
sc=bpy.context.scene;sc.render.engine='BLENDER_WORKBENCH';sc.render.resolution_x=960;sc.render.resolution_y=600;sc.render.resolution_percentage=100;sc.render.image_settings.file_format='PNG'
sc.display.shading.light='STUDIO';sc.display.shading.color_type='MATERIAL';sc.display.shading.show_shadows=True;sc.display.shading.show_cavity=True
from mathutils import Vector
data=bpy.data.cameras.new('CAM_Hillside_Review');cam=bpy.data.objects.new('CAM_Hillside_Review',data);sc.collection.objects.link(cam);sc.camera=cam;cam.location=(-920,2630,1320);cam.rotation_euler=(Vector((-30,-50,760))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.lens=40
sc.render.filepath=str(ROOT/'web/models/preview.png');bpy.ops.render.render(write_still=True)
