"""Refresh the moving roof-height and ground-contact textures inside parcel A."""
import json
import struct
from pathlib import Path

import cv2
import numpy as np


def bake(models):
    tower = json.loads((models / 'city.json').read_text('utf8'))['towers'][0]
    assert tower['label'] == 'A'
    c, s = np.cos(tower['angle']), np.sin(tower['angle'])
    rotation = np.array([[c, -s], [s, c]])
    origin = np.array([tower['x'], tower['y']])
    pixel_scale = np.array([.8, -.8])
    def pixels(local):
        return np.rint((local @ rotation.T + origin) * pixel_scale + 1023.5).astype(np.int32)

    reflection = cv2.imread(str(models / 'reflect.png'))
    contact = cv2.imread(str(models / 'city_lift.png'))
    height = reflection[:, :, 1].astype(np.float32) * 2
    for b in tower['buildings'][:4]:
        corners = np.array([[-1,-1],[1,-1],[1,1],[-1,1]])
        margin = [8 if b['id']=='A4' else 2, 2]
        xy = [b['x'], b['y']] + corners * (np.array([b['w'], b['d']]) / 2 + margin)
        cv2.fillConvexPoly(height, pixels(xy), 0)

    raw = (models / 'west-towers.glb').read_bytes()
    length, = struct.unpack_from('<I', raw, 12)
    doc = json.loads(raw[20:20 + length])
    def accessor(index):
        a = doc['accessors'][index]
        view = doc['bufferViews'][a['bufferView']]
        dtype = {5123:'<u2',5125:'<u4',5126:'<f4'}[a['componentType']]
        width = {'VEC3':3,'SCALAR':1}[a['type']]
        stride = view.get('byteStride', np.dtype(dtype).itemsize * width)
        return np.ndarray((a['count'], width), dtype, raw,
                          28 + length + view.get('byteOffset',0) + a.get('byteOffset',0),
                          strides=(stride,np.dtype(dtype).itemsize))

    roofs = []
    for node in doc['nodes']:
        for p in doc['meshes'][node['mesh']]['primitives']:
            vertices = accessor(p['attributes']['POSITION']) + node['translation']
            faces = vertices[accessor(p['indices']).reshape(-1,3)]
            normal = np.cross(faces[:,1]-faces[:,0], faces[:,2]-faces[:,0])
            faces = faces[np.abs(normal[:,1]) > 1]
            xy = faces[:,:,[0,2]] * [1.02,-1.02] + [20,8]
            roofs.extend(zip(faces[:,:,1].mean(axis=1)*1.50+.22, pixels(xy)))
    for z, polygon in sorted(roofs, key=lambda item:item[0]):
        cv2.fillConvexPoly(height, polygon, float(z))

    write_parcel_maps(models,tower,pixels,height,contact,reflection)


def write_parcel_maps(models,tower,pixels,height,contact,reflection):
    mask = (height > 0).astype(np.uint8)
    distance = cv2.distanceTransform(1-mask, cv2.DIST_L2, 5)
    shade = .48*np.exp(-distance/2.6)+.32*cv2.GaussianBlur(mask.astype(np.float32),(0,0),12)
    horizon = np.zeros_like(height)
    for angle in np.arange(8)*np.pi/4:
        slope = np.zeros_like(height)
        for r in (3,8,20,42):
            delta = np.roll(height,(round(r*np.sin(angle)), round(r*np.cos(angle))),(0,1))-height
            slope = np.maximum(slope, delta/(r*1.25))
        horizon += slope / np.sqrt(1+slope*slope) / 8
    w,d = tower['w']/2,tower['d']/2
    k = tower['chamfer']
    ring = [[-w+k,-d],[w-k,-d],[w,-d+k],[w,d-k],[w-k,d],[-w+k,d],[-w,d-k],[-w,-d+k]]
    parcel = np.zeros_like(mask)
    cv2.fillConvexPoly(parcel,pixels(np.array(ring)),1)
    area = parcel.astype(bool)
    contact[:,:,2][area] = 255*(1-shade[area])
    contact[:,:,0][area] = 255*(1-.73*horizon[area])
    reflection[:,:,1][area] = np.clip(height[area]/2,0,255)
    for name,data in [('city_lift',contact),('reflect',reflection)]:
        assert cv2.imwrite(str(models / (name+'.png')), data)


if __name__ == '__main__':
    bake(Path(__file__).resolve().parents[1] / 'web/models')
