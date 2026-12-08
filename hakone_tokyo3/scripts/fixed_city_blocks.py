"""Reference-led low-city massing: block streets, varied footprints and setbacks.

Obscured individual parcels remain inferred. Never count these as measured houses.
"""
import math,random
from solar_collectors import CENTERS
from urban_edge import fringe,near_road
from foundation_layout import CROSS_STREET,ANGLE,world,rotated,prism,SQUARE_UV,COURTS_UV

def build_low_city(low,windows,roofs,sites,h,base):
 rng=random.Random(6006);count=0;families={};records=[]
 def rect(w,d):return [(-w/2,-d/2),(w/2,-d/2),(w/2,d/2),(-w/2,d/2)]
 def footprint(w,d,kind):
  if kind==1:
   return [(-w/2,-d/2),(w/2,-d/2),(w/2,d*.10),(w*.10,d*.10),(w*.10,d/2),(-w/2,d/2)]
  if kind==2:
   return [(-w/2,-d/2),(w/2,-d/2),(w/2,d/2),(w*.18,d/2),(w*.18,-d*.08),(-w*.18,-d*.08),(-w*.18,d/2),(-w/2,d/2)]
  if kind==3:
   q=min(w,d)*.18
   return [(-w/2+q,-d/2),(w/2,-d/2),(w/2,d/2-q),(w/2-q,d/2),(-w/2,d/2),(-w/2,-d/2+q)]
  return rect(w,d)
 def add(u,v,w,d,H,kind,step=False,margin=26):
  nonlocal count
  from streets import blocked
  if blocked(u,v,w,d):return False
  x,y=world(u,v)
  if abs(x+360)<22+math.hypot(w,d)/2 and abs(y+975)<80+math.hypot(w,d)/2:return False
  if not(-1020<x<1020 and -1040<y<790):return False
  if near_road(x,y,math.hypot(w,d)/2):return False
  edge=fringe(x,y)
  if edge>.86 and not (u>180 and v>180):
   if edge>1.09 or (math.sin(u*.451+v*.719)+1)*.5<(edge-.86)*2:return False
   H=min(H,max(10,34-int((edge-.86)*100)))
  if math.hypot(x+965,y+992)<52+math.hypot(w,d)/2:return False
  # Separating axes for the rotated square rim and rectangular parcel.
  from fixed_basins import width,COURT_ANGLE
  c,s=math.cos(ANGLE-COURT_ANGLE),math.sin(ANGLE-COURT_ANGLE)
  for cu,cv in COURTS_UV:
   r=width(cu,cv)/2+18
   a,b=u-cu,v-cv
   if (abs(a)<r*(c+s)+w/2 and abs(b)<r*(c+s)+d/2
       and abs(a*c+b*s)<r+(w*c+d*s)/2
       and abs(a*s-b*c)<r+(w*s+d*c)/2):return False
  for t in sites:
   a,b=rotated(x-t['x'],y-t['y'],-ANGLE)
   if abs(a)<t['openingW']/2+w/2+margin and abs(b)<t['openingD']/2+d/2+margin:return False
  # Preserve each actual collector court, not a broad empty exclusion strip.
  if any(abs(y-cy)<105+d/2 and abs(x-cx)<65+w/2 for cx,cy in CENTERS):return False
  for cu,cv in COURTS_UV:
   forward,lateral=rotated(u-cu,cv-v,ANGLE-COURT_ANGLE)
   if 0<forward<148 and abs(lateral)<72:
    H=min(H,max(6,int((forward-65)*.17)))
  boundw,boundd=w,d
  turn=ANGLE
  if x>150 and y>265 and edge>.57:
   # Rotate within the original road-safe parcel, retaining the reservation.
   delta=math.radians(17*math.sin(y/93+x/122)+7*math.sin(u/38))
   ca,sa=math.cos(delta),abs(math.sin(delta))
   factor=min(w/(w*ca+d*sa),d/(d*ca+w*sa))
   turn+=delta;w*=factor;d*=factor
   H=max(7,round(H*(.92+.24*math.sin(x/46-y/69))))
  p=footprint(w,d,kind);segments=[(p,0,H)]
  if step:
   level=H*.66;top=[(a*.78+w*.05,b*.80-d*.03) for a,b in p]
   segments=[(p,0,level),(top,level-.06,H-level+.06)]
  z=max(h(x+a,y+b) for a,b in [rotated(a,b,turn) for a,b in p])-.25
  startL,startW,startR=len(low.v),len(windows.v),len(roofs.v)
  for poly,level,height in segments:
   prism(low,poly,z+level,height)
   for a,b in zip(poly,poly[1:]+poly[:1]):
    dx,dy=b[0]-a[0],b[1]-a[1];length=math.hypot(dx,dy)
    if length<6:continue
    nx,ny=dy/length,-dx/length;mx,my=(a[0]+b[0])/2+nx*.025,(a[1]+b[1])/2+ny*.025
    ca,sa=dx/length,dy/length
    for k in range(1,int(height/3.5)+1):
     bottom=z+level+k*3.5
     if bottom+1.5>=z+level+height-.5:continue
     start=len(windows.v);windows.box(0,0,bottom,length*.76,.22,1.5)
     windows.v[start:]=[(mx+a*ca-b*sa,my+a*sa+b*ca,c) for a,b,c in windows.v[start:]]
  roofpoly=segments[-1][0]
  prism(roofs,[(a*1.008,b*1.008) for a,b in roofpoly],z+H-.06,.42)
  # Parapets follow every return of the L/U footprint, including setbacks.
  rz=z+H+.29
  for a,b in zip(roofpoly,roofpoly[1:]+roofpoly[:1]):
   # Continuous mitered ring: each corner has just two incident walls.
   idx=roofpoly.index(a)
   def inset(i):
    q=roofpoly[i%len(roofpoly)];norm=[]
    for j in (i-1,i):
     p1,p2=roofpoly[j%len(roofpoly)],roofpoly[(j+1)%len(roofpoly)]
     vx,vy=p2[0]-p1[0],p2[1]-p1[1];n=math.hypot(vx,vy)
     norm.append((-vy/n,vx/n))
    scale=.48/(1+sum(m*n for m,n in zip(*norm)))
    return tuple(q[k]+scale*(norm[0][k]+norm[1][k]) for k in range(2))
   c,e=inset(idx+1),inset(idx)
   for u1,v1 in [(a,b),(c,e)]:
    low.face([(*u1,rz),(*v1,rz),(*v1,rz+1.05),(*u1,rz+1.05)])
   low.face([(*point,rz+1.05) for point in (a,b,c,e)])
   low.face([(*point,rz) for point in (e,c,b,a)])
  # The front strip remains solid on every footprint.
  rw=w*(.78 if step else 1);rd=d*(.80 if step else 1)
  ox=w*.05 if step else 0;oy=-rd*.27-(d*.03 if step else 0)
  sign=1 if count%2 else -1
  ax=ox-sign*rw*.22
  low.box(ax,oy,rz,rw*.24,rd*.25,3.6)
  roofs.box(ax,oy,rz+3.53,rw*.25,rd*.26,.32)
  for k in range(1 if rw<22 else 1+count%3):
   bx=ox+sign*rw*(.03+.126*k)
   low.box(bx,oy,rz,rw*.097,rd*.17,1.65)
   windows.box(bx,oy,rz+1.61,rw*.075,rd*.135,.16)
  if count%4==0:
   low.box(ax,oy,rz+3.78,.34,.34,4.3)
   low.box(ax,oy,rz+7.25,2.5,.2,.19)
  for batch,start in [(low,startL),(windows,startW),(roofs,startR)]:
   batch.v[start:]=[(x+a,y+b,c) for a,b,c in [(*rotated(a,b,turn),c) for a,b,c in batch.v[start:]]]
  count+=1;families[str(kind)]=families.get(str(kind),0)+1
  records.append(dict(u=u,v=v,w=boundw,d=boundd,x=round(x,2),y=round(y,2),height=H,footprint=kind,setback=step))
  return True
 # Streets divide large blocks; close interior seams do not become full roads.
 for row in range(-8,9):
  for col in range(-8,9):
   bu,bv=col*184+22,row*184+16
   if bu>70 and bv>70:continue
   variant=(row*7+col*3)%4
   if variant in [0,1]:
    parcels=[(-46,-47,70,68),(34,-45,82,72),(-51,34,60,82),(28,38,94,74)]
   elif variant==2:
    parcels=[(-55,-43,42,77),(-2,-43,54,77),(55,-43,46,77),(-38,41,78,74),(47,43,70,70)]
   else:
    parcels=[(-37,-44,90,70),(57,-44,42,70),(-50,40,60,74),(24,40,76,74)]
   for j,(du,dv,w,d) in enumerate(parcels):
    H=rng.choice([13,18,22,27,33,39,46,54]);kind=(row+col+j)%4
    if j==0 and variant==0:H=62
    if (row+2*col+j)%4!=0:
     prng=random.Random((row+12)*1000+(col+12)*10+j)
     ny=max(2,round(d/prng.uniform(19,26)))
     for iy in range(ny):
      nx=max(1,round(w/prng.uniform(15,26)))
      sd=d/ny
      cuts=[0]+[(i+prng.uniform(-.15,.15))*w/nx for i in range(1,nx)]+[w]
      for left,right in zip(cuts,cuts[1:]):
       sw=right-left
       if sw<11:continue
       add(bu+du+(left+right-w)/2,bv+dv+(iy+.5-ny/2)*sd,sw-2.1,sd-prng.uniform(2,6),prng.choice([7,9,11,14,17,21]),prng.randrange(4))
    elif w>=70 and (row+col+j)%3!=0:
     subw=(w-3)/2
     for k in [-1,1]:add(bu+du+k*(subw+3)/2,bv+dv,subw,d,H+(4 if k>0 else -3),(kind+(k>0))%4,step=k>0)
    elif d>75 and (row+col+j)%2==0:
     subd=(d-3)/2
     for k in [-1,1]:add(bu+du,bv+dv+k*(subd+3)/2,w,subd,H+(3 if k>0 else -2),kind,step=k<0)
    else:add(bu+du,bv+dv,w,d,H,kind,step=(row*3+col+j)%3==0)
 # Narrow foreground parcels, separated by diagonal avenues.
 for u in range(189,1300,43):
  for v in range(190,1300,47):
   if any(abs(u-k)<33 or abs(v-k)<34 for k in (CROSS_STREET,881)):continue
   if (u>930 and v<480) or (v>930 and u<460):continue
   w,d=rng.randint(35,41),rng.randint(39,45)
   H=rng.choice([11,14,18,22,26,31])
   if 740<v<850 and 390<u<480:H+=28
   if H<24:
    for dx in (-1,1):
     for dy in (-1,1):
      add(u+dx*w/4,v+dy*d/4,w/2-2,d/2-rng.uniform(2,4),rng.choice([7,9,12,15]),rng.randrange(4))
   else:add(u,v,w,d,H,rng.randrange(4),step=True)
 # Narrow secondary lots stitch together the irregular edges of the courts.
 for u in range(181,860,19):
  for v in range(181,860,19):
   for w,d in [(31,15),(15,31),(15,15)]:
    if any(abs(u-k)<w/2+14 or abs(v-k)<d/2+14 for k in (152,CROSS_STREET,881)):continue
    if any(abs(u-b['u'])<(w+b['w'])/2+2 and abs(v-b['v'])<(d+b['d'])/2+2 for b in records):continue
    if add(u,v,w,d,rng.choice([7,10,13,16]),rng.choice([0,1,3])):break
 return count,families,records
