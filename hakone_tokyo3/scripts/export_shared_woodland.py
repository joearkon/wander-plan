"""Run in Blender with hakone-woodland.blend open, from the project root."""
from pathlib import Path
import bpy
import bmesh

bpy.ops.object.select_all(action="DESELECT")
for species in ("Cedar", "Oak", "Birch"):
    tree = bpy.data.objects["Park" + species + "Far"].copy()
    tree.data = tree.data.copy()
    bpy.context.scene.collection.objects.link(tree)
    tree.name = "Shared" + species
    tree.location = (0, 0, 0)
    # The Blender source builds each spray as ten triangles around one hub.
    # Retain complete, round-edged sprays while thinning overlapping fans.
    bm = bmesh.new()
    bm.from_mesh(tree.data)
    sprays = [v for v in bm.verts if len(v.link_faces) == 10
              and all(len(f.verts) == 3 for f in v.link_faces)]
    for i, hub in enumerate(sprays):
        if i % 4 == 3:
            bmesh.ops.delete(bm, geom=list(hub.link_faces), context="FACES")
        else:
            for face in hub.link_faces:
                face.smooth = True
    bm.to_mesh(tree.data)
    bm.free()
    tree.select_set(True)

bpy.ops.export_scene.gltf(
    filepath=str(Path.cwd() / "web/models/shared-woodland.glb"),
    use_selection=True, export_apply=True, export_vertex_color="ACTIVE",
    export_all_vertex_colors=True,
)
