"""Sample the reserved volume in the actual Blender file, omitting its lids."""
import bpy,sys
from pathlib import Path
from mathutils import Vector
sys.path.insert(0,str(Path(__file__).resolve().parent))
from eva_plots import SITES,rotated
for o in list(bpy.context.scene.objects):
 if o.name.startswith("SM_Eva_") and "_Cover_" in o.name:bpy.data.objects.remove(o,do_unlink=True)
dg=bpy.context.evaluated_depsgraph_get()
for key,x,y,z,a in SITES:
 for i in range(15):
  for j in range(17):
   top=65 if key=="S" else 110
   u,v=rotated((37 if key=="S" else 41)*(i/14-.5),47*(j/16-.5),a)
   result=bpy.context.scene.ray_cast(dg,Vector((x+u,y+v,z+top)),Vector((0,0,-1)),distance=top+99.99)
   assert not result[0],(key,i,j,result[4].name,str(result[1]))
 print(key,'255 columns clear')
