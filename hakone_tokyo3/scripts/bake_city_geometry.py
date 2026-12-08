"""Extract roof triangles in rest pose for the two independent occlusion maps."""
import bpy, numpy as np
from pathlib import Path
root=Path(__file__).resolve().parents[1]
for label,prefix in [('fixed',('SM_Study_NonRetractable','SM_Study_Roof_Planes')),('lift',('SM_Lift_Tower_',))]:
 rows=[]
 for o in bpy.data.objects:
  if o.type!='MESH' or not o.name.startswith(prefix):continue
  g=o.data;g.calc_loop_triangles()
  v=np.empty(len(g.vertices)*3,np.float32);g.vertices.foreach_get('co',v)
  ids=np.empty(len(g.loop_triangles)*3,np.int32);g.loop_triangles.foreach_get('vertices',ids)
  m=np.array(o.matrix_world,dtype=np.float32)
  t=(v.reshape(-1,3)@m[:3,:3].T+m[:3,3])[ids.reshape(-1,3)]
  area=np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0])[:,2]
  rows.append(t[(abs(area)>1)&(t[:,:,2].mean(axis=1)>652)])
 np.save(root/'qa'/('roof_'+label+'.npy'),np.concatenate(rows))
