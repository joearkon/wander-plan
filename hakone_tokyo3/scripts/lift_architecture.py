"""Original architectural variants constrained to the existing lift parcels."""
from foundation_layout import outline

def loft(batch,levels):
 start=len(batch.v)
 for x,y,z,w,d,c in levels:
  batch.v.extend((x+a,y+b,z) for a,b in outline(w,d,min(w,d)*c))
 batch.f.append(tuple(range(start+7,start-1,-1)))
 for k in range(len(levels)-1):
  n=start+8*k
  for i in range(8):
   a=n+i;b=n+(i+1)%8
   batch.f.append((a,b,b+8,a+8))
 batch.f.append(tuple(range(len(batch.v)-8,len(batch.v))))

def annex(site,j,lot,white,dark,glass,cyl):
 x,y,w,d,H=lot
 style=(j+site)%5
 side=(-1)**j
 cut=[.16,.085,.22,.11,.06][style]
 def stack(cx,cy,ww,dd,z,high,plant=True):
  def ring(h,s):return (cx,cy,h,ww*s,dd*s,cut)
  loft(white,[ring(z,1),ring(high-.7,1),ring(high,.89)])
  loft(dark,[ring(high-.08,.81),ring(high+.16,.81)])
  for k in range(max(1,int((high-z)/3.5))):
   zz=z+1+k*3.5
   if zz+1.52>high-.8:break
   for s in (-1,1):
    glass.box(cx,cy+s*dd*.5,zz,ww*(.54 if style%2 else .49),.25,1.52)
    glass.box(cx+s*ww*.5,cy,zz,.24,dd*.54,1.52)
  if not plant:return
  white.box(cx-ww*.16,cy,high+.12,ww*.25,dd*.53,1.94)
  dark.box(cx-ww*.16,cy,high+2,ww*.21,dd*.47,.21)
  if (j+site)%3==1:
   # Raised ventilation bank with individual projecting blades.
   white.box(cx+ww*.16,cy,high+.13,ww*.22,dd*.57,1.13)
   for k in range(6):dark.box(cx+ww*.16,cy+(k-2.5)*dd*.084,high+1.22,ww*.19,dd*.052,.21)
   return
  if (j+site)%3==2:
   # Single tank with a collar and paired exhaust stacks.
   r=min(ww,dd)*.14
   cyl(white,cx+ww*.16,cy-dd*.12,high+.12,r,2.77)
   cyl(dark,cx+ww*.16,cy-dd*.12,high+2.82,r*1.04,.24)
   for k in (0,1):cyl(white,cx+ww*(.09+.13*k),cy+dd*.21,high+.11,r*.27,2.5+k,8)
   return
  for i in (-1,1):
   a=cx+ww*.17;b=cy+i*dd*.17;r=min(ww,dd)*.106
   cyl(white,a,b,high+.11,r,1.03)
   cyl(dark,a,b,high+1.1,r*.78,.14)
  if style in (0,3):cyl(dark,cx-ww*.16,cy,high+2.15,.14,1.6,8)
 if style in (0,1):
  stack(x-w*.17*side,y,w*.63,d,.09,H)
  stack(x+w*.335*side,y-d*.15,w*.30,d*.68,.09,H*.61)
 elif style in (2,3):
  stack(x,y,w,d,.09,H*.53,False)
  stack(x+w*.09*side,y+d*.052,w*.64,d*.69,H*.53+.09,H)
 else:stack(x,y,w,d,.09,H)

# Each profile specifies shoulder level, shifted upper width and handedness.
PROFILES={'B1':(.72,.58,-1),'B3':(.48,.59,-1),'B4':(.56,.53,1),
 'F1':(.61,.64,1),'H2':(.72,.58,-1),'G4':(.55,.65,1),
 'A3':(.46,.57,-1),'C3':(.68,.61,1),'D3':(.58,.54,-1),'I3':(.53,.63,1)}
def sculpt(b,t,white,dark,glass,cyl,beam):
 x,y,w,d,H=[b[k] for k in ('x','y','w','d','height')]
 level,upper,s=PROFILES[b['id']]
 a=H*level;v=a+H*.115;ux=x+s*w*(.94-upper)/2
 def ring(z,top):return (ux if top else x,y,z,w*(upper if top else .94),d*.9,.12)
 loft(white,[ring(.08,False),ring(a,False),ring(v,True),ring(H-5,True),(ux,y,H,w*upper*.88,d*.82,.15)])
 for sign in (-1,1):
  fy=y+sign*d*.45
  # Full height vertical inset with alternating diagonal frame bays.
  band=w*upper*.55
  dark.box(ux,fy,5,band,.53,H-12)
  for k in range(9):
   z=6+k*(H-14)/9;rise=(H-14)/9
   glass.box(ux,fy+sign*.28,z,band*.91,.29,rise-.96)
   if s>0:
    r=(-1)**k*band*.44
    beam(white,(ux-r,fy+sign*.55,z+.31),(ux+r,fy+sign*.55,z+rise-.62),.85,.91)
   else:
    white.box(ux+band*.29,fy+sign*.58,z-.17,1.2,.87,rise-.32)
  for side in (-1,1):white.box(ux+side*band*.54,fy+sign*.59,4,1.52,1.66,H-10)
  # Sloped return ribs and inset louvres on the wider lower wing.
  for i in (-.23,.23):
   if sign==1:beam(dark,(x-s*w*.47,y+d*i,a-.15),(ux-s*w*upper*.5,y+d*i,v+.2),1.65,1.8)
  for k in range(3,int(a-4),6):
   glass.box(x+sign*w*.47,y,k,.32,d*.57,2.9)
  for k in range(int(v+3),int(H-8),6):
   glass.box(ux+sign*w*upper*.5,y,k,.34,d*.57,2.7)
  for i in (-1,1):
   white.box(x+sign*w*.47,y+i*d*.29,2,1.3,2.1,a-4)
 loft(dark,[(ux,y,H-.12,w*upper*.76,d*.7,.14),(ux,y,H+.48,w*upper*.76,d*.7,.14)])
 for i in (-1,1):
  cx=ux+i*w*upper*.255
  white.box(cx,y,H+.42,w*upper*.17,d*.53,4.7+i)
  for k in range(6):dark.box(cx,y+(k-2.5)*d*.078,H+5.08+i,w*upper*.13,d*.038,.35)
  z=H+5.1+i;length=13+i*4
  cyl(white,cx,y,z,.95,3)
  cyl(dark,cx,y,z+2.9,.39,length)
  t.setdefault('beacons',[]).append([cx,y,z+2.9+length])
 for i in (-1,1):
  cyl(white,ux,y+i*d*.15,H+.4,2.45,1.7)
  cyl(dark,ux,y+i*d*.15,H+2.03,1.95,.28)
