# Central district materials

Rebuild the Blender scene first. From the project root, run the following commands with Blender and Python on PATH.

```
blender -b models/tokyo3_hakone_blockout.blend --python-exit-code 1 -P scripts/bake_city_geometry.py
python scripts/bake_city_maps.py
python scripts/bake_surfaces.py
python scripts/check_drive.py
```

The Python scripts use NumPy, OpenCV, Pillow and SciPy. The stencil sheet uses the locally installed Arial Bold font. Terrain and canopy layers are generated separately by landscape_maps.py.

The two roof maps approximate ground contact and sky occlusion at 1.25 m resolution. The glass shader samples the roof height field with live platform offsets. Reflected wall detail and sky are stylized. The material finish runs in Three.js. The Blender file contains editable geometry and base materials. Factory and excavation layouts in Area 06 are artistic reconstructions.
