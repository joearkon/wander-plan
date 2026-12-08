# Tileable shape field: smooth fractal value noise and inverted cellular distance.
import numpy as np
from scipy.ndimage import map_coordinates
from scipy.spatial import cKDTree
from pathlib import Path
rng=np.random.default_rng(25)
p=(np.indices((64,)*3)+.5)/64
f=sum(w*map_coordinates(rng.random((n,)*3),p*n,order=3,mode='grid-wrap') for n,w in [(4,.58),(8,.28),(16,.14)])
q=p.reshape(3,-1).T
cells=1-cKDTree(rng.random((512,3)),boxsize=1).query(q)[0].reshape(f.shape)*8
v=.68*f+.32*cells
v=.5+.17*(v-v.mean())/v.std()
np.uint8(255*np.clip(v,0,1)).tofile(Path(__file__).resolve().parents[1]/'web/models/cloud025.bin')
