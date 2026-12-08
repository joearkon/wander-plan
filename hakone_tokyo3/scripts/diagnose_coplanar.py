import bpy,sys
from mathutils import Vector
from mathutils.bvhtree import BVHTree
sys.path.insert(0,'C:/Users/Administrator/.agents/skills/blender-asset-qa/scripts')
from qa_check import _point_in_tri
ob=bpy.data.objects['SM_Lift_Tower_06'];me=ob.data;me.calc_loop_triangles();vs=[ob.matrix_world@v.co for v in me.vertices];ts=[tuple(t.vertices) for t in me.loop_triangles];bvh=BVHTree.FromPolygons(vs,ts);pairs=set()
for i,t in enumerate(ts):
 a,b,c=[vs[j] for j in t];n=(b-a).cross(c-a).normalized();center=(a+b+c)/3
 for p in [center,center.lerp(a,.6),center.lerp(b,.6),center.lerp(c,.6)]:
  for _,_,j,_ in bvh.find_nearest_range(p,.001):
   if j<=i or set(t)&set(ts[j]):continue
   aa,bb,cc=[vs[k] for k in ts[j]];nn=(bb-aa).cross(cc-aa).normalized()
   if n.dot(nn)<.999:continue
   q=p-nn*nn.dot(p-aa)
   if _point_in_tri(q,aa,bb,cc,nn):pairs.add((i,j))
for i,j in pairs:print('COPLANAR',i,j,'A',[[round(k,4) for k in vs[v]] for v in ts[i]],'B',[[round(k,4) for k in vs[v]] for v in ts[j]],flush=True)
