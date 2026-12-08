"""Bake facade mounts from the shipped Draco mesh and the original annex layout."""
import json
from pathlib import Path
import struct
import subprocess
import sys
import numpy as np
import cv2
from central_layout import annexes

MODELS = Path(__file__).resolve().parents[1] / 'web/models'
DECODER = r"""
const fs=require('fs');
require(process.argv[1])({}).then(m=>{
 const data=fs.readFileSync(0), buf=new m.DecoderBuffer(), mesh=new m.Mesh(), dec=new m.Decoder();
 buf.Init(new Int8Array(data),data.length);
 const status=dec.DecodeBufferToMesh(buf,mesh);
 if(!status.ok())throw Error(status.error_msg());
 const coords=new m.DracoFloat32Array(), face=new m.DracoInt32Array();
 dec.GetAttributeFloatForAllPoints(mesh,dec.GetAttributeByUniqueId(mesh,Number(process.argv[2])),coords);
 const out=Buffer.alloc(8+coords.size()*4+mesh.num_faces()*12);
 out.writeUInt32LE(mesh.num_points());out.writeUInt32LE(mesh.num_faces(),4);
 let p=8;
 for(let i=0;i<coords.size();i++,p+=4)out.writeFloatLE(coords.GetValue(i),p);
 for(let i=0;i<mesh.num_faces();i++){dec.GetFaceFromMesh(mesh,i,face);
 for(let j=0;j<3;j++,p+=4)out.writeUInt32LE(face.GetValue(j),p);}
 process.stdout.write(out);
});
"""

def triangles(node):
    result = []
    for prim in doc['meshes'][node['mesh']]['primitives']:
        ext = prim['extensions']['KHR_draco_mesh_compression']
        view = doc['bufferViews'][ext['bufferView']]
        start = binary + view.get('byteOffset', 0)
        data = subprocess.check_output(['node', '-e', DECODER, sys.argv[1], str(ext['attributes']['POSITION'])],
                                       input=glb[start:start+view['byteLength']])
        n, f = struct.unpack_from('<II', data)
        vertices = np.frombuffer(data, '<f4', n*3, 8).reshape(-1, 3)
        indices = np.frombuffer(data, '<u4', f*3, 8+12*n).reshape(-1, 3)
        result.append(vertices[indices])
    return np.concatenate(result)

def mount(tris, porcelain, cx, cz, w, d, h, facing, small):
    # Rasterize actual exterior surfaces, including mullions and glazing as occluders.
    # A mount must fit inside an unbroken coplanar porcelain patch with a clear rim.
    horizontal, depth = (0, 2) if abs(facing)==1 else (2, 0)
    sign = 1 if facing>0 else -1
    span, center = (w, cx) if horizontal==0 else (d, cz)
    u0, v0 = center-span*.55, h*.25
    density=10 if small else 4
    grid=np.full((int((h-v0+2)*density)+1,int(span*1.1*density)+1),-30000,np.float32)
    uv=np.rint((tris[:,:,[horizontal,1]]-[u0,v0])*density).astype(np.int32)
    depth_values=sign*tris[:,:,depth]
    area=np.abs((uv[:,1,0]-uv[:,0,0])*(uv[:,2,1]-uv[:,0,1])-
                (uv[:,1,1]-uv[:,0,1])*(uv[:,2,0]-uv[:,0,0]))
    visible=np.flatnonzero(area>0)
    for k in visible[np.argsort(depth_values[visible].max(axis=1),kind='stable')]:
        flat=porcelain[k] and np.ptp(depth_values[k])<.055
        value=float(depth_values[k].mean()) if flat else -30000.
        cv2.fillConvexPoly(grid,uv[k],value)
    for width in np.geomspace(min(span*.44,9 if small else 22),.7,20):
        height=width*.25
        kw=int(np.ceil(width*density))+4;kh=int(np.ceil(height*density))+4
        kernel=np.ones((kh,kw),np.uint8)
        near=cv2.dilate(grid,kernel);far=cv2.erode(grid,kernel)
        ok=(far>-29999)&(near-far<.065)
        ok[:kh//2+1]=False;ok[-(kh//2+1):]=False
        ok[:,:kw//2+1]=False;ok[:,-(kw//2+1):]=False
        rows,cols=np.nonzero(ok)
        if not len(rows):continue
        weight=rows/(density*h)-.13*abs(u0+cols/density-center)/span
        k=weight.argmax();row,col=rows[k],cols[k]
        u=u0+col/density;y=v0+row/density;out=sign*(near[row,col]+.045)
        x,z=(u,out) if horizontal==0 else (out,u)
        return width*(1+.28*y/h),[round(float(i),3) for i in (x,y,z,facing,width)]
    return None

glb=(MODELS/'tokyo3.glb').read_bytes()
size=struct.unpack_from('<I',glb,12)[0];doc=json.loads(glb[20:20+size]);binary=28+size
output=[]
for t in json.loads((MODELS/'city.json').read_bytes())['towers']:
    root=next(n for n in doc['nodes'] if n.get('name')==f"SM_Lift_Tower_{t['id']:02}")
    parts=[triangles(root)]
    for i in root['children']:
        n=doc['nodes'][i];parts.append(triangles(n)+n.get('translation',[0,0,0]))
    porcelain=np.arange(sum(map(len,parts)))<len(parts[0])
    mesh=np.concatenate(parts);lo=mesh.min(axis=1);hi=mesh.max(axis=1)
    lots=annexes(t)
    assert len(lots)==t['annexCount']
    entries=[(b['id'],b['x'],b['y'],b['w'],b['d'],b['height'],False) for b in t['buildings']]
    entries += [(f"{t['label']}-S{i+1:02}",*lot,True) for i,lot in enumerate(lots)]
    group=[]
    for key,x,y,w,d,h,small in entries:
        z=-y
        mask=(hi[:,0]>=x-w*.56)&(lo[:,0]<=x+w*.56)&(hi[:,2]>=z-d*.56)&(lo[:,2]<=z+d*.56)&(hi[:,1]>h*.23)&(lo[:,1]<h)
        subset=mesh[mask]
        options=[mount(subset,porcelain[mask],x,z,w,d,h,s,small) for s in (1,-1,2,-2)]
        ranked=sorted((m for m in options if m),reverse=True)
        assert ranked,key
        group.append([key,*[m[1] for m in ranked[:2]]])
    output.append(group)
(MODELS/'facade-mounts.json').write_text(json.dumps(output,separators=(',',':')),encoding='utf8')


