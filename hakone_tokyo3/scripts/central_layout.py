"""004 miniature-based massing. Heights are relative study scale, not official meters."""
from foundation_layout import ANGLE,world,outline,prism,REFERENCE_CENTERS
# Hand-assigned silhouettes in the right half of the supplied panorama.
CROWNS={'D1':('step',26),'C1':('comb',13),'C2':('sail',31),
 'C4':('bank',11),'G1':('step',23),'G4':('comb',12),
 'I2':('sail',28),'I3':('comb',18),'I4':('step',23),
 'I5':('bank',10),'I6':('step',12),'I7':('comb',11),
 'D3':('bank',10),'C5':('step',11)}
ROAD_X=[];ROAD_Y=[]

def central_layout():
 # Same nine visible sockets, two crossing axes; not nine equal city grid tiles.
 layout=[('A',-640,0,250,232),('B',-320,0,258,250),('C',0,-660,275,250),('D',0,-330,258,242),('E',0,0,272,268),('F',0,330,264,252),('G',340,0,276,260),('H',0,670,282,270),('I',700,0,300,278)]
 # (local x,y,width,depth,height/H,family), H=400 in this local meter study.
 shapes={
 'A':[(-60,35,58,65,.43,12),(32,28,61,74,.51,7),(-63,-57,52,52,.28,0),(26,-62,60,48,.33,2),(88,62,26,42,.20,0),(-89,85,26,28,.16,0)],
 'B':[(-55,24,64,70,.56,1),(36,18,55,66,.63,5),(-63,-62,55,42,.37,0),(27,-67,58,42,.34,3),(88,67,27,42,.24,0),(-87,82,32,30,.21,0)],
 'C':[(-61,28,58,72,.55,3),(36,22,70,70,.59,1),(-61,-63,58,43,.32,0),(36,-65,66,40,.40,2),(94,77,26,30,.24,0),(-90,83,32,28,.18,0)],
 'D':[(-52,28,61,64,.60,5),(34,28,60,66,.64,7),(-62,-62,50,44,.40,0),(28,-66,60,42,.42,3),(85,75,28,28,.22,0),(-87,82,30,30,.20,0)],
 'E':[(-61,3,76,82,.92,6),(61,20,76,82,1.0,6),(-90,-61,36,48,.32,10),(84,-60,40,48,.36,2),(-50,83,58,42,.29,0),(41,91,58,42,.31,3),(8,-92,75,28,.21,0)],
 'F':[(-52,25,64,70,.49,3),(39,20,68,76,.53,1),(-61,-65,54,43,.32,0),(35,-70,64,38,.33,0),(88,78,28,33,.20,0),(-88,85,30,30,.18,0)],
 'G':[(-57,24,70,76,.58,5),(48,-49,90,78,.65,8),(-65,-67,54,44,.34,2),(35,43,65,38,.38,0),(94,83,27,33,.19,0),(-92,88,27,28,.21,0)],
 'H':[(-61,25,68,72,.40,3),(39,24,68,76,.46,0),(-68,-68,56,47,.25,0),(35,-75,64,40,.31,2),(94,82,29,32,.20,0),(-90,91,34,30,.17,0),(0,91,40,29,.16,0)],
 'I':[(-67,26,75,78,.59,9),(43,20,70,78,.55,5),(-75,-74,60,48,.34,0),(30,-78,62,42,.32,3),(105,73,27,36,.21,0),(-105,90,31,29,.19,0),(0,93,47,29,.18,0)]}
 sites=[]
 for i,(label,u,v,w,d) in enumerate(layout):
  w,d={'A':(280,276),'B':(280,276),'C':(276,310),'D':(276,308),'E':(276,276),'F':(276,308),'G':(318,276),'H':(282,312),'I':(322,278)}[label]
  x,y=world(u,v)
  buildings=[dict(id=f'{label}{j+1}',x=bx,y=by,w=bw,d=bd,height=round(r*420-.15,3),family=f,relativeHeight=r) for j,(bx,by,bw,bd,r,f) in enumerate(shapes[label])]
  for b in buildings:
   key=b['id']
   if b['family'] in [0,1,2,3,4,5]:
    default=('bank',8)
    if key in ['B1','F2','H1','H2','H4','E4','F3','B4']:default=('rack',{'H1':13,'H2':19,'H4':12,'F3':11,'B4':13}.get(key,16))
    if key in ['A3','B2','F1','H3','G3','E5']:default=('comb',19)
    if key in ['A4','B3','D4','F4','E6','H5']:default=('step',15)
    b['crown']=CROWNS.get(key,default)
  height=max(b['height']+.15+(b['crown'][1]+25 if 'crown' in b else 29) for b in buildings) # mast envelope
  row=[(-w/2+11,(j-5)*19,10,13+j%3,8+3*((j*3+i)%5)) for j in range(11)]
  sites.append(dict(edgeRow=row,id=i,label=label,x=x,y=y,w=w-5,d=d-5,height=height,openingW=w,openingD=d,base=650,travel=height+8,angle=ANGLE,chamfer=24,sourceCenter=REFERENCE_CENTERS[label],buildings=buildings))
 return sites

def annexes(t):
 import random
 rng=random.Random(170+t['id'])
 W,D=t['w']/2,t['d']/2
 used=[(b['x'],b['y'],b['w']*1.10,b['d']*1.10) for b in t['buildings']]
 used += [a[:4] for a in t.get("edgeRow",[])]
 lots=[]
 for _ in range(650):
  w,d=rng.uniform(12,31),rng.uniform(11,25)
  x=rng.uniform(-W+w/2+2,W-w/2-2)
  y=rng.uniform(-D+d/2+2,D-d/2-2)
  if W+D-abs(x)-abs(y)-(w+d)/2<28:continue
  if min(W-abs(x),D-abs(y))>44:continue
  if any(abs(x-a)<(w+c)/2+3 and abs(y-b)<(d+e)/2+3 for a,b,c,e in used):continue
  used.append((x,y,w,d))
  H=rng.choice([8,12,16,20,26,33,41])
  if t['label']=='G' and x>0 and y<0:H=min(H,10)
  lots.append((x,y,w,d,H))
 return lots+t.get("edgeRow",[])

def build_site(t,Batch,SolidBatch,mats):
 """Structural shell, mechanical trim and glazing for each moving site."""
 import bpy,math,bmesh
 from mathutils import Vector
 glass=Batch();structure=SolidBatch();white=Batch();dark=Batch();prism(white,outline(t['w'],t['d'],24),-.85,1.03)
 def box(batch,x,y,z,w,d,h):
  if min(w,d,h)>0:batch.box(x,y,z,w,d,h)
 def beam(batch,a,b,width,depth):
  a,b=Vector(a),Vector(b);axis=(b-a).normalized();u=axis.cross(Vector((0,1,0)))
  if u.length<.1:u=axis.cross(Vector((1,0,0)))
  u.normalize();v=axis.cross(u).normalized();corners=[]
  for p in [a,b]:corners.extend([tuple(p+u*width*s/2+v*depth*k/2) for s,k in [(-1,-1),(1,-1),(1,1),(-1,1)]])
  for q in [(3,2,1,0),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7),(4,5,6,7)]:batch.face([corners[k] for k in q])
 def cyl(batch,x,y,z,r,h,n=12):
  ring=[(x+r*math.cos(k*2*math.pi/n),y+r*math.sin(k*2*math.pi/n)) for k in range(n)]
  batch.face([(a,b,z) for a,b in ring[::-1]]);batch.face([(a,b,z+h) for a,b in ring])
  for (a,b),(aa,bb) in zip(ring,ring[1:]+ring[:1]):batch.face([(a,b,z),(aa,bb,z),(aa,bb,z+h),(a,b,z+h)])
 def facade(x,y,w,d,z,height,industrial=False,side_width=None,omit_right=False,hero=False,omit_left=False):
  # Miniature reference: thin horizontal window ribbons in broad concrete walls.
  # Not a curtain-wall grid. Geometry remains the same on desktop and mobile.
  if height<10:return
  # Recessed glazing, projecting sill blades and segmented service piers.
  for axis in range(2):
   span=d if axis else w
   reach=((side_width or w) if axis else d)*.5
   for sign in (-1,1):
    if axis and ((sign==1 and omit_right) or (sign==-1 and omit_left)):continue
    def panel(batch,u,out,level,width,depth,high):
     if t["label"]=="E" and j in (0,2) and not axis and sign==(-1 if j==0 else 1) and z<2:out*=.28;depth*=.28
     a,b=u,sign*(reach+out)
     box(batch,x+(b if axis else a),y+(a if axis else b),z+level,
         depth if axis else width,width if axis else depth,high)
    bay=span*(.69 if axis else .79)
    if t['label']=='B' and j==1 and axis==0 and sign==-1:
     # Blue inset with wider upper bays, inspired by the street-level still.
     height=h*.97;bay=w*1.09
     structure.box(x,y-d*.46,z,w*1.165,d*.08,height+2)
     for edge in (-1,1):
      xx=x+edge*bay*.49;yy=y-d*.5
      beam(dark,(x+edge*bay*.375,yy-1.73,height*.56),(xx,yy-1.73,height*.69),2.1,2.25)
      box(dark,xx,yy-.52,height*.69,2.2,3.8,height*.31+4)
      box(white,xx,yy+1,height+2,3.4,4.2,8)
      cyl(dark,xx,yy+1,height+9.9,.47,16+edge*3)
     box(dark,x,y-d*.5-.61,height-1.5,bay*.95,2.8,4.4)
     for k in range(22):
      pitch=(height-4)/22
      width=bay*.96
      starts=[(b,len(b.v)) for b in (white,glass)]
      panel(glass,0,.35,2+k*pitch,width,.84,pitch-.085)
      for edge in (-1,1):
       panel(white,edge*(width/2+.8),1.04,2+k*pitch,1.53,2.26,pitch-.19)
      # Taper both ends of each pane and its jamb together, preserving a
      # continuous surface across the two slanted shoulders.
      for batch,start in starts:
       for idx in range(start,len(batch.v)):
        vx,vy,vz=batch.v[idx]
        f=min(1,max(0,((vz-z)/height-.56)/.13))
        inset=bay*.11*(1-f)
        batch.v[idx]=(vx-math.copysign(inset,vx-x),vy,vz)
     continue
    count=max(2,round((height-4)/(5.7 if hero else 6.4)))
    pitch=(height-4)/count
    panel(dark,0,.07,2,bay+.5,.32,height-4)
    for row in range(count):
     base=2+row*pitch
     belt=hero and row%13==12
     panel(glass,0,.29,base+.25,bay,.28,pitch*(.37 if belt else .72))
     panel(white,0,.65,base+pitch*.78,bay+1,1.45,pitch*.19)
     if belt:panel(dark,0,1,base+pitch*.51,bay+1.3,1.72,pitch*.18)
    # Offset vertical cores interrupt horizontal ribbons on selected elevations.
    if span>30 and (hero or (j+axis)%3==1):
     u=bay*(.27 if (axis+j)%2 else -.27)
     panel(white,u,.99,1,bay*.16,2.18,height-2)
     panel(dark,u,2.09,3,bay*.092,.28,height-6)
     for row in range(1,count-1,4):
      panel(white,u,2.23,2+row*pitch,bay*.121,.49,pitch*.58)
    for k in (-1,1):
     panel(white,k*bay*.49,.82,1,max(.78,bay*.034),1.81,height-1.3)

 from lift_architecture import annex,sculpt,PROFILES
 for j,b in enumerate(t['buildings']):
  if b['id'] in PROFILES:
   sculpt(b,t,white,dark,glass,cyl,beam)
   b['crown']=('offset',26)
   continue
  x,y,w,d,H,f=b['x'],b['y'],b['w'],b['d'],b['height'],b['family'];z=.15;h=H-8;roofx=x;roofy=y
  fac=[]
  if f==0:
   structure.box(x,y,z,w,d,h*.9);structure.box(x,y,z+h*.9,w*.62,d*.68,h*.1)
   fac=[(x,y,w,d,z,h*.86)]
  elif f==1:
   structure.box(x,y,z,w*.70,d*.78,h*.94)
   for sx in [-1,1]:
    for sy in [-1,1]:structure.box(x+sx*w*.425,y+sy*d*.42,z,w*.15,d*.16,h)
   structure.box(x,y,z+h*.91,w,d*.94,h*.09)
   fac=[(x,y,w*.70,d*.78,z,h*.87)]
  elif f==2:
   structure.box(x-w*.19,y,z,w*.62,d,h);structure.box(x+w*.31,y,z,w*.38,d*.86,h*.67)
   roofx=x-w*.19;fac=[(x-w*.19,y,w*.62,d,z,h*.93)]
  elif f==3:
   structure.box(x,y,z,w,d,h*.62);structure.box(x,y,z+h*.62,w*.84,d*.84,h*.25);structure.box(x,y,z+h*.87,w*.50,d*.60,h*.13)
   fac=[(x,y,w,d,z,h*.58),(x,y,w*.84,d*.84,z+h*.62,h*.22)]
  elif f==4:
   structure.box(x-w*.29,y,z,w*.42,d,h);structure.box(x+w*.29,y,z,w*.42,d,h*.82)
   structure.box(x,y,z+h*.55,w,d*.4,h*.08);roofx=x-w*.29
   fac=[(x-w*.29,y,w*.42,d,z,h*.94),(x+w*.29,y,w*.42,d,z,h*.76)]
  elif f==8:
   # User correction: a vertical tower on a triangular lower structural base.
   # The A-shaped void is confined to the lower half, not the whole building.
   structure.box(x,y,z,w,d,h*.045)
   profile=[(-.50,.04),(-.31,.04),(0,.35),(.31,.04),(.50,.04),(.12,.53),(-.12,.53)]
   for oy in [-d*.32,0,d*.32]:
    front=[(x+xx*w,y+oy-d*.07,z+zz*h) for xx,zz in profile];back=[(a,y+oy+d*.07,c) for a,_,c in front]
    white.face(front);white.face(back[::-1])
    for k in range(len(front)):white.face([front[k],front[(k+1)%len(front)],back[(k+1)%len(front)],back[k]])
   for side in [-1,1]:
    for end in [-1,1]:
     beam(dark,(x+side*w*.395,y+end*d*.39,z+h*.065),(x+side*w*.038,y+end*d*.39,z+h*.46),w*.078,.82)
   structure.box(x,y,z+h*.45,w*.62,d*.82,h*.48)
   structure.box(x,y,z+h*.41,w*.18,d*.79,h*.07)
   for sx in [-1,1]:structure.box(x+sx*w*.20,y,z+h*.91,w*.12,d*.60,h*.09)

   fac=[(x,y,w*.62,d*.82,z+h*.51,h*.39)]
  elif f==9:
   # Sloping open crown: a real ring with a central void, not a tilted solid roof.
   structure.box(x,y,z,w*.74,d*.78,h*.77)
   def roofz(yy):return z+h*(.91+.17*yy/d)
   for sx in [-1,1]:
    for sy in [-1,1]:
     yy=sy*d*.43;structure.box(x+sx*w*.43,y+yy,z,w*.13,d*.13,roofz(yy)-z-1)
   outside=[(-w*.54,-d*.54),(w*.54,-d*.54),(w*.54,d*.54),(-w*.54,d*.54)]
   inside=[(-w*.31,-d*.31),(w*.31,-d*.31),(w*.31,d*.31),(-w*.31,d*.31)]
   thickness=3.5
   for k in range(4):
    q=(k+1)%4
    aa,bb=outside[k],outside[q];cc,dd=inside[k],inside[q]
    def rv(p,up=0):return (x+p[0],y+p[1],roofz(p[1])+up)
    white.face([rv(aa),rv(bb),rv(dd),rv(cc)])
    white.face([rv(aa,-thickness),rv(cc,-thickness),rv(dd,-thickness),rv(bb,-thickness)])
    white.face([rv(aa,-thickness),rv(bb,-thickness),rv(bb),rv(aa)])
    white.face([rv(cc,-thickness),rv(cc),rv(dd),rv(dd,-thickness)])
   fac=[(x,y,w*.74,d*.78,z,h*.73)]
  elif f==10:
   structure.box(x,y,z,w*.86,d*.9,h*.77)
   profile=[(-w*.46,h*.76),(w*.46,h*.76),(w*.46,h*.87),(-w*.46,h)]
   front=[(x+xx,y-d*.46,z+zz) for xx,zz in profile];back=[(a,y+d*.46,c) for a,_,c in front]
   white.face(front);white.face(back[::-1])
   for k in range(4):white.face([front[k],front[(k+1)%4],back[(k+1)%4],back[k]])
   fac=[(x,y,w*.86,d*.9,z,h*.72)]
  elif f==12:
   structure.box(x,y,z,w*.72,d*.84,h*.86)
   structure.box(x,y,z+h*.79,w*.9,d*.88,h*.09)
   for sx in [-1,1]:
    for sy in [-1,1]:structure.box(x+sx*w*.28,y+sy*d*.26,z+h*.85,w*.14,d*.15,h*.15)
   fac=[(x,y,w*.72,d*.84,z,h*.77)]
  elif f==6:
   # Independent wide lower shoulders under each slender upper tower.
   structure.box(x,y,z,w,d,h*.31)
   structure.box(x,y,z+h*.31,w*.76,d*.80,h*.66)
   structure.box(x,y,z+h*.97,w*.78,d*.82,h*.03)
   # Solid vertical service strips make the miniature silhouette legible.
   for sx in [-1,1]:structure.box(x+sx*w*.32,y+d*.34,z+h*.29,w*.09,d*.13,h*.71)
   fac=[(x,y,w,d,z,h*.28),(x,y,w*.76,d*.80,z+h*.31,h*.64)]
  elif f==7:
   # Narrow split teeth, not the previous broad Y crown.
   structure.box(x,y,z,w*.76,d*.86,h*.84)
   structure.box(x,y,z+h*.79,w*.9,d*.82,h*.07)
   for sx in [-1,1]:structure.box(x+sx*w*.25,y,z+h*.83,w*.14,d*.58,h*.17)
   fac=[(x,y,w*.76,d*.86,z,h*.77)]
  else:
   structure.box(x,y,z,w*.84,d,h*.86)
   for side in [-1,1]:structure.box(x+side*w*.46,y,z,w*.08,d*.9,h)
   structure.box(x,y,z+h*.86,w*.70,d*.70,h*.14);fac=[(x,y,w*.84,d,z,h*.81)]
  for face in fac:facade(*face,industrial=f in [1,5],side_width=w if f==5 else None,omit_right=f==2,hero=f in [1,5,6,9])
  if f==2:
   facade(x+w*.31,y,w*.38,d*.86,z,h*.63,omit_left=True)
  # Mechanical penthouse screens inset between projecting end returns.
  cap={0:(.62,.68,.90),1:(1,.94,.91),3:(.50,.60,.87),5:(.70,.70,.86),6:(.78,.82,.97)}
  if f in cap:
   cw,cd,start=cap[f]
   for axis in (0,1):
    length=(d*cd if axis else w*cw)*.64
    reach=(w*cw if axis else d*cd)*.5
    high=h*(1-start)*.65
    for sign in (-1,1):
     def grille(batch,u,depth,zz,ll,hh):
      v=sign*(reach+depth*.38)
      box(batch,x+(v if axis else u),y+(u if axis else v),
          z+h*(start+.19*(1-start))+zz,depth if axis else ll,ll if axis else depth,hh)
     grille(dark,0,.45,0,length+.22,high)
     for r in range(1,5):
      grille(white,0,.86,high*r/5,length,high*.056)
     for r in (-2,-1,0,1,2):
      grille(white,length*r*.252,1.14,-.35,.78,high+.7)
  # Express the vertical bays between ribbon windows and end piers.
  for fx,fy,fw,fd,fz,fh in fac:
   for side in [-1,1]:
    if t["label"]=="B" and j==1 and side==-1:continue
    for a in ([-.43,-.267,.267,.43] if f in [1,6,7,12] else [-.43,.43]):
     box(white,fx+a*fw,fy+side*(fd/2+.44),fz+1.2,1.1,1.45,fh-1.4)
    if f in [0,3,6,7,12]:
     for a in [-.38,.38]:
      box(white,fx+side*(fw/2+.38),fy+a*fd,fz+.7,1.3,1.6,fh-.9)
  def mast(mx,my,level,length):
   if length>=12 or f in [6,9]:
    t.setdefault('beacons',[]).append([mx,my,level+1.3+length+.42])
    cyl(dark,mx,my,level+1.25+length,.65,.46,8)
   box(dark,mx,my,level-.6,2.6,2.6,2.1)
   cyl(white,mx,my,level+1.35,.91,length*.53,8)
   cyl(white,mx,my,level+1.3+length*.52,.48,length*.48,8)
  if f in [7,8,12]:
   for side in [-1,1]:
    mast(x+side*w*{7:.25,8:.2,12:.28}[f],y+d*(.26 if f==12 else .12),z+h,12 if side>0 else 7)
  elif f==9:
   for side in [-1,1]:
    mast(x+side*w*.43,y+d*.43,roofz(d*.43),10)
    beam(white,(x+side*w*.43,y-d*.43,z+.71*h),(x+side*w*.43,y+d*.43,roofz(d*.43)-2),2.3,2.1)
  elif f==10:
   mast(x-.41*w,y,z+h*.991,14)
  if f==9:
   # Lattice below the tilted ring. Leave the central bay open.
   for side in [-1,1]:
    xx=x+side*w*.42
    beam(dark,(xx,y-d*.43,roofz(-d*.43)-11),(xx,y+d*.43,roofz(d*.43)-11),1.45,1.5)
    for k in range(8):
     a=d*(-.43+.86*k/8);b2=d*(-.43+.86*(k+1)/8)
     beam(white,(xx,y+a,roofz(a)-3-8*(k%2)),(xx,y+b2,roofz(b2)-3-8*((k+1)%2)),1.25,1.3)
   # Recessed skylight cross beams and side cheek vanes below the open ring.
   for q in (-.21,0,.21):
    beam(dark,(x+w*q,y-d*.33,roofz(-d*.33)-2),(x+w*q,y+d*.33,roofz(d*.33)-2),1.65,2.2)
   for side in (-1,1):
    for i in range(5):
     yy=d*(i-2)*.125
     box(white,x+side*w*.437,y+yy,z+h*.745,2.3,1.6,roofz(yy)-z-h*.745-2)
  if f==6:
   for side in (-1,1):
    # Staggered crown cheeks, vent pockets and twin shoulder galleries.
    for i in range(5):
     yy=y+d*(i-2)*.116
     top=4+2.4*(i if j else 4-i)
     box(white,x+side*w*.383,yy,z+h-16,w*.061,d*.112,16+top)
     box(dark,x+side*w*.414,yy,z+h-12,.36,d*.071,9+top)
    for i in range(4):
     box(dark,x+side*w*.50,y,z+h*.287+i*1.85,.65,d*.77,1)
  # Plant rooms fit between the crown fins or under the open roof.
  if f in [7,8,9,12]:
   if f in [7,8,12]:
    for side in (-1,1):
     xx=x+side*w*{7:.25,8:.2,12:.28}[f];yy=y-d*(.26 if f==12 else .17)
     box(white,xx,yy,z+h-.27,w*.09,d*.10,4.2)
     cyl(dark,xx,yy,z+h+3.84,1.25,2,10)
     cyl(white,xx,yy,z+h+5.72,.67,15 if side<0 else 5,8)
   level=z+h*{7:.86,8:.93,9:.77,12:.88}[f]
   box(dark,x,y,level-.2,w*.19,d*.45,3.4)
   for k in range(7):box(white,x,y+(k-3)*d*.061,level+3.1,w*.18,.5,.55)
  if f==10:
   for dy in (-.32,.32):
    beam(dark,(x-w*.4,y+d*dy,z+h*.992),(x+w*.4,y+d*dy,z+h*.879),1.1,1.8)
  # Service crown and roof fans, supported on the actual highest mass.
  if f in [7,8,9,10,12]:continue
  crown=t['buildings'][j].get('crown')
  if crown:
   style,rise=crown
   aw,ad={0:(.62,.68),1:(1,.94),2:(.62,1),3:(.50,.60),4:(.42,1),5:(.70,.70)}[f]
   W,D=w*aw,d*ad;Z=z+h
   def slab(batch,u,v,bottom,ww,dd,height):
    box(batch,roofx+u*W,roofy+v*D,Z+bottom,W*ww,D*dd,height)
   def fin(u,thick,profile):
    sides=[[(roofx+W*(u+s*thick/2),roofy+v*D,Z+k) for v,k in profile] for s in (-1,1)]
    l,r=sides;white.face(l[::-1]);white.face(r)
    for k in range(len(l)):white.face([l[k-1],l[k],r[k],r[k-1]])
   slab(dark,0,0,-.12,.96,.96,.55)
   for s in (-1,1):
    slab(white,0,s*.473,-.16,.94,.045,2.25)
   if style=='sail':
    # Long chamfered high cheek and shorter opposite cheek frame a recessed deck.
    for s in (-1,1):
     high=rise*(1 if s==1 else .57)
     fin(s*.442,.058,[(-.455,-1),(.455,-1),(.455,high),(.26,high),(.16,high*.81),(-.455,high*.31)])
     mast(roofx+s*.442*W,roofy+.35*D,Z+high,27 if s==1 else 13)
    slab(white,0,.34,.18,.82,.18,rise*.48)
    slab(dark,0,.245,2,.66,.018,rise*.36)
    for k in range(7):slab(white,(k-3)*.098,.237,1,.025,.033,rise*.4)
    # Vertical return ribs tie the crown to the upper facade.
    for s in (-1,1):
     for v in (-.31,.30):
      slab(white,s*.496,v,-h*.115,.04,.055,h*.115+rise*.16)
   elif style=='rack':
    # Three open steel arches; their longitudinal ties form a raised roof cage.
    for v in [-.36,0,.36]:
     for s in (-1,1):
      slab(white,s*.426,v,-.17,.06,.045,10)
      beam(white,(roofx+s*.426*W,roofy+v*D,Z+9.4),(roofx,roofy+v*D,Z+rise),1.4,1.35)
    for u in [-.426,0,.426]:
     slab(white,u,0,9.1 if u else rise-.55,.032,.756,1.25)
    for s in (-1,1):
     for v in [-.36,0]:
      beam(white,(roofx+s*.426*W,roofy+v*D,Z+1),(roofx+s*.426*W,roofy+(v+.36)*D,Z+9.45),1.1,.9)
    mast(roofx-.426*W,roofy+D*.36,Z+10.17,18)
   elif style=='step':
    for k in range(3):
     high=rise*(.46+.27*k)
     slab(white,(k-1)*.28,.29,.14,.275,.29,high)
     slab(dark,(k-1)*.28,.14,1,.16,.02,high*.73)
    mast(roofx+.28*W,roofy+.29*D,Z+rise,17)
   elif style=='comb':
    for k in range(4):
     high=rise*(.7+.1*k)
     fin((k-1.5)*.235,.075,[(.05,.15),(.43,.15),(.43,high),(.32,high),(.05,2)])
    mast(roofx+.3525*W,roofy+.37*D,Z+rise,12)
   else:
    slab(white,0,.27,.18,.78,.27,rise*.65)
    for s in (-1,1):mast(roofx+s*W*.26,roofy+D*.27,Z+rise*.65,15 if s==1 else 8)
   # Staggered exhaust housings, recessed fan wells, pipe stacks and service ribs.
   for k in (-1,0,1):
    high=3.5+(k+1)*1.55
    slab(white,k*.23,-.22,.25,.193,.31,high)
    slab(dark,k*.23,-.22,high+.16,.162,.28,.36)
    rad=min(W*.069,D*.095)
    cx,cy=roofx+k*.23*W,roofy-.22*D
    cyl(white,cx,cy,Z+high+.46,rad,.82,16)
    cyl(dark,cx,cy,Z+high+1.21,rad*.79,.18,16)
    cyl(white,cx,cy,Z+high+1.32,rad*.26,.3,10)
   if f==4:
    for q in [-1,1]:box(dark,x+w*.29,y+q*d*.23,z+.82*h-.12,w*.30,d*.29,4)
   for k in (-1,1):
    cyl(white,roofx+k*.34*W,roofy,Z+.29,min(1,W*.035),7+2*k,10)
   continue
  rw=min(14,w*.24);rd=min(20,d*.28)
  box(dark,roofx,roofy,z+h-.08,rw,rd,3.2)
  for oy in [-rd*.24,rd*.24]:
   cyl(white,roofx,roofy+oy,z+h+3.08,min(2.9,rw*.25,rd*.20),.7,16)
   cyl(dark,roofx,roofy+oy,z+h+3.7,min(2.45,rw*.21,rd*.17),.18,16)
  # Crown ledges have positive overlap with the mass, not floating roof caps.
  box(white,roofx,roofy,z+h-.25,max(9,w*.36),max(10,d*.40),.85)
  aw,ad={0:(.62,.68),1:(1,.94),2:(.62,1),3:(.50,.60),4:(.42,1),5:(.70,.70),6:(.78,.82)}[f]
  a,b=w*aw/2-1.1,d*ad/2-1.1
  for side in [-1,1]:
   box(white,roofx+side*a,roofy,z+h-.12,1.35,2*b+1.35,2.5)
   box(white,roofx,roofy+side*b,z+h-.12,2*a-1.35,1.35,2.35)
  level=z+h
  # Inset dark deck, louvered end house, return ducts and paired pipe racks.
  box(dark,roofx,roofy,level-.11,2*a-1.5,2*b-1.5,.35)
  if a>9 and b>rd*.5+6:
   cy=roofy-b*.72
   box(white,roofx,cy,level+.15,a*1.13,b*.3,5.5)
   box(dark,roofx,cy,level+5.55,a*1.08,b*.27,.35)
   for k in range(9):
    box(white,roofx+(k-4)*a*.115,cy,level+5.84,.38,b*.245,.47)
   for side in [-1,1]:
    box(white,roofx+side*rw*.29,roofy-b*.42,level+.35,1.35,b*.43,1.48)
  if a>rw*.5+6:
   for side in [-1,1]:
    xx=roofx+side*a*.72
    for k in [-1,0,1]:box(white,xx,roofy+k*b*.4,level+.17,3.8,.74,1.2)
    for k in [-1,1]:box(white,xx+k*.92,roofy,level+1.29,1.1,b*1.02,1.15)
   # Raised maintenance walkway with alternating transverse treads.
   box(white,roofx,roofy+b*.57,level+.14,a*1.16,2.5,.89)
   for k in range(11):box(dark,roofx+(k-5)*a*.104,roofy+b*.57,level+.99,.22,2.35,.13)
  if f in [1,6] or j%3==0:
   for side in [-1,1]:
    mast(roofx+side*a*.72,roofy+b*.71,z+h, (21 if f==6 else 14) if side==1 else 9)
  if f in [0,1,5,6] and a>14:
   # Recessed service decks with braced raised perimeter trusses.
   for side in [-1,1]:
    xx=roofx+side*a
    box(white,xx,roofy,z+h+6.15,1.1,2*b,1.1)
    for k in range(6):
     beam(white,(xx,roofy-b+k*b/3,z+h+2+4.6*(k%2)),(xx,roofy-b+(k+1)*b/3,z+h+2+4.6*((k+1)%2)),.95,.95)
  if f==6:
   # Crown spires on raised corner pylons, leaving the paired tower profiles flat.
   for s in (-1,1):
    xx=roofx+s*a*.74;yy=roofy-b*.72
    box(white,xx,yy,level+.12,5.5,6.4,7.8)
    box(dark,xx,yy,level+7.8,4.4,5.4,1.1)
    mast(xx,yy,level+8.85,24 if (s>0)==(j==0) else 13)
   for k in range(6):
    box(white,roofx+(k-2.5)*4,roofy+b*.86,level+.16,1.3,3.4,6.2)
  # Banded service cabinets at street level add human-scale geometry.
  if j==0:
   for ox in [-w*.25,w*.25]:box(dark,x+ox,y-d/2-.3,.05,6,1,5)
 lots=annexes(t);t['annexCount']=len(lots)
 for j,lot in enumerate(lots):annex(t['id'],j,lot,white,dark,glass,cyl)
 body=structure.mesh(f'SM_Lift_Tower_{t["id"]:02}',1,'04',(t['x'],t['y'],650))
 bevel=body.modifiers.new('Architectural_Edge_Chamfer','BEVEL');bevel.width=.22;bevel.segments=2;bevel.limit_method='ANGLE';bevel.use_clamp_overlap=True
 bpy.context.view_layer.update();evaluated=body.evaluated_get(bpy.context.evaluated_depsgraph_get());beveled=bpy.data.meshes.new_from_object(evaluated);body.modifiers.clear();old=body.data;body.data=beveled
 # Dissolve microscopic bevel slivers where several stepped cell edges meet.
 clean=bmesh.new();clean.from_mesh(body.data);bmesh.ops.remove_doubles(clean,verts=list(clean.verts),dist=.0001);bmesh.ops.dissolve_degenerate(clean,edges=list(clean.edges),dist=.0001);bmesh.ops.recalc_face_normals(clean,faces=clean.faces);clean.to_mesh(body.data);clean.free()
 if old.users==0:bpy.data.meshes.remove(old)
 # Append the separately editable procedural trim to the same white material batch.
 mesh=body.data;verts=[tuple(v.co) for v in mesh.vertices];faces=[tuple(p.vertices) for p in mesh.polygons];offset=len(verts)
 verts.extend(white.v);faces.extend(tuple(offset+i for i in f) for f in white.f)
 # Verify every moving vertex against the chamfered shaft and vertical travel.
 for vx,vy,vz in verts+dark.v+glass.v:
  dx=t['openingW']/2-abs(vx);dy=t['openingD']/2-abs(vy)
  assert min(dx,dy)>1 and dx+dy>25,(t['label'],vx,vy)
 assert max(v[2] for v in verts+dark.v+glass.v)<=t['height'],t['label']
 mesh.clear_geometry();mesh.from_pydata(verts,[],faces);mesh.update()
 # Every primitive is closed; recalculate winding without merging independent trim edges.
 bm=bmesh.new();bm.from_mesh(mesh);bmesh.ops.recalc_face_normals(bm,faces=bm.faces);bm.to_mesh(mesh);bm.free()
 detail=dark.mesh(f'SM_Central_Facade_Mechanics_{t["id"]:02}',8,'04')
 detail.parent=body
 glass.mesh(f"SM_Lift_Glass_{t['id']:02}",len(mats)-1,"04").parent=body
 body.rotation_euler.z=t['angle']
 body['building_count']=len(t['buildings']);body['height_m']=t['height'];body['travel_m']=t['travel'];body['role']='miniature-matched socket topology; inferred building dimensions'
 return body,detail
