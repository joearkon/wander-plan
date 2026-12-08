"""Tileable original weathering channels and city stencil sheet."""
from pathlib import Path
import numpy as np
from scipy.ndimage import gaussian_filter
from PIL import Image,ImageDraw,ImageFont
out=Path(__file__).resolve().parents[1]/'web/models'
rng=np.random.default_rng(30)
def noise(s):
 v=gaussian_filter(rng.standard_normal((512,512)),s,mode='wrap')
 return v/v.std()
pits=noise(11)+noise(3)*.54+noise(.6)*.34
drips=noise((66,2))*.65+noise((37,8))*.45
grain=noise(.55)
Image.fromarray(np.uint8(np.clip(.5+.17*np.stack([pits,drips,grain],axis=-1),0,1)*255)).save(out/'patina.png')
# Composite the supplied emblem as a separate ink mask on every outer hatch.
# The source crop excludes the unrelated title below the emblem.
ref=Image.open(out.parents[1]/'references/nerv-hq-reference.jpg').convert('RGB')
w,h=ref.size
# Exclude the motto and its rule below the wordmark; preserve the adjacent leaf.
ImageDraw.Draw(ref).rectangle((0,round(310*h/576),round(498*w/1024),h),fill=(0,0,0))
crop=ref.crop(tuple(round(f*n) for f,n in zip((.303,.262,.701,.743),(w,h,w,h))))
mask=crop.getchannel('R').point(lambda v:round(max(0,min(1,(v-22)/94))*255))
# The stencil shader projects a square in world space on every hatch.
mask=mask.crop(mask.getbbox())
mask=mask.resize((152,round(152*mask.height/mask.width)),Image.Resampling.LANCZOS)
ink=Image.new('L',(1536,1536));logos=Image.new('L',ink.size)
d=ImageDraw.Draw(ink)
for i in range(9):
 x=i%3*512;y=i//3*512
 logos.paste(mask,(x+(512-mask.width)//2,y+(512-mask.height)//2))
 for txt,z,k in [('TOKYO-III',216,24),(chr(i+65)+' / 0'+str(i+1),273,49)]:
  d.text((x+256,y+z),txt,font=ImageFont.truetype('arial.ttf',k),anchor='mm',fill=235)
 for side in [76,436]:
  d.line((x+side,y+92,x+side,y+420),fill=115,width=3)
  for v in range(114,400,24):d.rectangle((x+side-7,y+v,x+side+7,y+v+2),fill=140)
Image.merge('RGB',(ink,logos,Image.new('L',ink.size))).save(out/'stencil.png')
