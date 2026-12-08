import json
from pathlib import Path
import numpy as np
from shapely.geometry import LineString

def test_switchbacks():
    city = Path(__file__).resolve().parents[1] / 'web/models/city.json'
    pts = np.array(json.loads(city.read_text(encoding='utf8'))['drive'])
    flat = pts[:, [0,2]]
    run = np.linalg.norm(np.diff(flat,axis=0),axis=1)
    grade = abs(np.diff(pts[:,1])) / run
    assert max(grade) < .10
    tangent = np.gradient(flat,axis=0)
    tangent /= np.linalg.norm(tangent,axis=1)[:,None]
    normal = tangent[:,::-1] * [1,-1]
    for offset in (-4.8,-1.77,0,1.77,4.8):
        assert LineString(flat + normal*offset).is_simple
    for start in (380,620,830,1005,1150,1285):
        assert tangent[start] @ tangent[start+30] < -.92
    dist=np.r_[0,np.cumsum(np.linalg.norm(np.diff(pts,axis=0),axis=1))]
    print(dist[-1], max(grade), dist[[230,395,1300]]/dist[-1])

if __name__ == '__main__':
    test_switchbacks()
