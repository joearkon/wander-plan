"""Local reconstruction. The school incline and two-stop commuter shuttle are inferred."""
import math
from foundation_layout import prism
def civic(Batch,h,mat,mats):
 B=[Batch() for _ in range(12)]
 C,M,W,R,G,A,Y,F,Blu,T,L,E=range(12)
 def box(m,x,y,z,w,d,H):B[m].box(x,y,z,w,d,H)
 def tube(m,x,y,z,r,H):
  prism(B[m],[(x+r*math.cos(k*math.pi/12),y+r*math.sin(k*math.pi/12)) for k in range(24)],z,H)
 def ramp(m,x,a,b,z,Z,w,H):
  n=len(B[m].v);box(m,x,(a+b)/2,z,w,abs(b-a),H)
  for i in range(n,len(B[m].v)):
   u,v,k=B[m].v[i];B[m].v[i]=(u,v,k+(v-a)*(Z-z)/(b-a))
 signs=[]
 def sign(text,x,y,z,w,d,bg='#284559'):
  signs.append([text,x,z,-y,w,d,bg])
 def canopy(x,y,z,w,d):
  for u in (-1,1):
   for v in (-1,1):box(M,x+u*(w/2-.5),y+v*(d/2-.45),z,.22,.22,3.35)
  box(F,x,y,z+3.32,w,d,.34)
  box(W,x,y,z+3.24,w-.16,d-.1,.09)
 def vendor(x,y,z,m):
  box(m,x,y,z,1.16,.78,1.87)
  box(G,x,y-.392,z+.78,.94,.035,.96)
  for j in range(3):
   for i in range(7):box([Y,Blu,W,R][(i+j)%4],x-.39+i*.13,y-.416,z+.9+j*.26,.075,.02,.16)
  box(M,x,y-.4,z+.22,.83,.06,.18)
 def person(x,y,z,k):
  for a in (-1,1):box(M,x+a*.09,y,z,.13,.19,.74)
  box(W if k%3 else Blu,x,y,z+.71,.39,.23,.58)
  tube(E,x,y,z+1.28,.13,.25);tube(M,x,y,z+1.46,.14,.12)
  for a in (-1,1):
   box(M,x+a*.09,y-.04,z,.145,.26,.095)
   box(W,x+a*.227,y,z+.96,.084,.15,.27)
   box(E,x+a*.23,y,z+.71,.075,.09,.27)
  box(T,x+.26,y,z+.65,.17,.26,.42)
 def shop(x,y,z,w,title,m):
  box(C,x,y,z-3,w,8,7)
  box(G,x,y-4.04,z+.25,w-.56,.12,2.65)
  for k in range(9):box(W,x-w*.46+k*w*.115,y-4.13,z+.22,.07,.09,2.72)
  box(m,x,y-4.5,z+2.93,w+.38,1.34,.99)
  box(M,x,y,z+4,w+.4,8.4,.28)
  box(C,x+w*.24,y,z+4.28,2,2,1)
  sign(title,x,y-5.19,z+3.44,w*.84,.86,'#1974a3' if m==Blu else '#83432b')
  vendor(x+w*.38,y-5.1,z,R)
 # Elevated local line stays outside the nine moving plots.
 box(C,352,813,663.5,1384,5.5,1.92)
 box(A,352,813,665.42,1384,4,.37)
 for s in (-1,1):
  box(M,352,813+s*.71,665.8,1384,.1,.2)
  box(C,352,813+s*2.62,665.4,1220,.19,1.5)
 for x in range(-338,1042,2):box(T,x,813,665.75,.26,2.5,.1)
 for x in range(-336,1043,32):
  z=min(650,h(x,813))-1
  box(C,x,813,z,2.5,2.3,663.55-z)
  box(M,x,810.45,665.4,.19,.19,6.7)
  box(M,x,812,671.87,.13,3.2,.15)
  box(M,x,813,671.34,.055,.055,.54)
 box(M,352,813,671.31,1384,.045,.05)
 for x,title in [(-301,'中央北'),(1006,'山麓  ｜  学校方面')]:
  box(C,x,818,663,74,6.94,4)
  box(Y,x,815.12,667,72,.36,.035)
  canopy(x-5,818,667,48,5)
  sign(title,x-5,815.45,670,10,.88)
  for j in range(12):person(x-24+j*3.85,816.5+j%3*.47,667,j)
  # Street entrance at outer end, beyond the buffer stop.
  sx=x+(-44 if x<0 else 44)
  box(C,(sx+x)/2,819,666,50,3.8,1)
  foot=h(sx,780)+.12
  for k in range(114):box(C,sx,780+(k+.5)*38/114,foot-1,3.8,38/114,1+(667-foot)*(k+1)/114)
  for a in (-1,1):ramp(M,sx+a*1.8,780,818,foot+.98,667.98,.09,.1)
 # Incline, side stair and level transfer halls.
 box(C,1025,828,664,22,14,3)
 def level(y):return 666+(y-835)*233/480
 ramp(C,1020,835,1315,664,897,4.6,1.84)
 for s in (-1,0,1):ramp(M,1020+s*.7,835,1315,665.84,898.84,.09,.16)
 ramp(C,1025,835,1315,665,898,3.4,1.97)
 for k in range(1440):
  y=835+k/3
  box(C,1025,y+1/6,level(y)+.94,3.4,1/3,.23)
 for x in [1023.38,1026.62,1017.78]:
  ramp(M,x,835,1315,667.98,900.98,.08,.095)
  for y in range(835,1316,4):box(M,x,y,level(y)-.2,.07,.07,2.24)
 for y in range(835,1316,16):
  z=h(1020,y)-2
  box(C,1022,y,z,7,1.25,max(.1,level(y)-z-1))
  box(M,1027,y,level(y),.14,.14,4.1)
  box(W,1026.7,y,level(y)+4,.8,.27,.17)
 # Service mains and expansion collars beneath the incline.
 for x in (1017.52,1017.1):
  ramp(F,x,835,1315,664.85,897.85,.32,.34)
  for y in range(837,1315,9):box(M,x,y,level(y)-1.24,.4,.11,.48)
 for y in [835,1303]:
  ramp(C,1022.35,y,y+12,level(y)+.3,level(y+12)+.3,1.75,.71)
  ramp(Y,1021.68,y,y+12,level(y)+1.01,level(y+12)+1.01,.2,.025)
 box(C,1093,1335,892,166,40,8)
 canopy(1023,1321,900,20,11)
 sign('学校前  ｜  03',1023,1315.43,903,9,1)
 box(A,1098,1335,900,152,7,.05)
 for x in range(1034,1172,8):box(W,x,1335,900.055,4,.11,.016)
 for x in [1030,1158]:
  for j in range(8):box(W,x,1332+j*.84,900.056,3,.45,.023)
 for x,w,title,m in [(1103,14,"野沢金属",T),(1047,18,'LAWSON',Blu),(1067,13,'箱根ベーカリー',T),(1084,13,'文具 ・ 書籍',R)]:
  shop(x,1346,900,w,title,m)
 for j in range(24):person(1025+5.5*j,1330-j%3*.6,900,j)
 # School gate, lane to the main entrance, clock, ventilation and tank.
 for x in (1153,1163):box(C,x,1355,900,.85,.92,2.52)
 box(M,1148,1355,900,9,.44,1.91)
 sign('第３新東京市立第壱中学校',1148,1354.74,901.23,8,.79)
 box(C,1158,1428,900,7,145,.16)
 canopy(1158,1502,900.2,13,7)
 for k in range(4):box(W,1140,1506.3,903.2+k*3.8,161,.62,.19)
 for x in range(1061,1219,12):box(C,x,1506.21,900,.32,.6,15.6)
 sign('CLOCK',1158,1505.8,912.35,3.45,3.45)
 for x in (1184,1206):
  for y in range(1412,1499,14):tube(M,x,y,900,.084,15.84)
 for x in (1190,1200):
  for j in range(3):
   y=1411+j*4
   box(C,x,y,915.82,2,2.4,1.26)
   tube(M,x,y,917.08,.78,.1)
   for k in range(7):box(W,x-.6+k*.2,y,917.18,.043,1.3,.04)
 for x in (1192,1196):
  for y in (1473,1477):box(M,x,y,915.8,.25,.25,2.7)
 tube(C,1194,1475,918.4,3.12,4)
 for z in (918.4,920.4,922.4):tube(M,1194,1475,z,3.18,.14)
 tube(F,1197.25,1475,915.7,.135,6.88)
 box(F,1197.25,1481,915.85,.25,12,.24)
 for j in range(14):person(1157+j%3,1361+j*7,900.16,j)
 # Roof access and maintenance details.
 for j,(x,y) in enumerate([(1186,1459),(1187,1460),(1188,1458),(1191,1483)]):person(x,y,915.81,j+1)
 for x in (1193.64,1194.36):box(M,x,1471.72,915.8,.055,.065,7.15)
 for k in range(23):box(M,1194,1471.72,916+k*.3,.75,.04,.042)
 for y in range(1410,1502,5):box(C,1195,y,915.809,21,.045,.011)
 box(F,1195,1485.52,918.51,3.42,1.16,.14)
 sign('屋 上',1195,1485.88,918.98,1.2,.41)
 for x in (1190,1200):
  box(M,x,1485.9,917.12,1.3,.14,.94)
  for j in range(6):box(C,x,1485.8,917.14+j*.15,1.35,.12,.04)
 box(M,1195,1490,919.98,.1,.1,5)
 box(M,1195,1490,924.1,3.1,.06,.06)
 for j in range(9):box(M,1193.62+j*.33,1490,924.14,.04,1.3-j*.08,.04)
 # Covered bicycle racks beside the entry path.
 canopy(1146,1399,900,6,27)
 for j in range(23):
  y=1387+j
  for x in (1145.4,1146.5):
   n=len(B[M].v);tube(M,x,y,900,.34,.045)
   for k in range(n,len(B[M].v)):
    a,b,z=B[M].v[k];B[M].v[k]=(a,y+900-z,900.34+b-y)
  box(F,1146,y,900.44,1.16,.07,.13)
  box(M,1145.4,y,900.32,.05,.05,.72)
  box(M,1145.4,y,901.02,.04,.5,.04)
  box(M,1146.32,y,900.72,.28,.16,.08)
 # Local distribution poles and sagging lines.
 for j in range(6):
  x=1033+j*26
  tube(C,x,1326,900,.14,9)
  box(M,x,1326,908.6,.18,2.4,.13)
  tube(M,x+.34,1326,906.8,.31,1.12)
  for y in (1325,1326,1327):
   tube(W,x,y,908.71,.075,.23)
   if j<5:
    for k in range(12):
     n=len(B[M].v);box(M,x+(k+.5)*26/12,y,908.93,26/12,.033,.033)
     for i in range(n,len(B[M].v)):
      a,b,z=B[M].v[i];B[M].v[i]=(a,b,z-.59*math.sin((a-x)*math.pi/26))
 # Terrace: shelter, drinks stand, borders and retaining-wall ribs.
 shop(2244,-324,1116,12,'展望茶屋',T)
 for x in range(2194,2309,5):
  if 2261<x<2303:continue
  z=h(x,-388)-1
  box(C,x,-388,z,.46,.7,1116-z+1)
  if x<2258:box(M,x+2.5,-388,1117,5,.07,.08)
 for y in (-379,-347,-332):
  box(C,2257,y,1116,4,9,.55)
  box(L,2257,y,1116.55,3.72,8.7,.81)
 for k in [0,1,4,5,7,9,12,14]:
  x=2267;y=-371.5+3*k;z=1116.16
  body=[W,Blu,R,M,W][k%5]
  box(body,x,y,z+.31,4.24,1.72,.64)
  box(G,x,y,z+.93,2.65,1.52,.57)
  box(body,x,y,z+1.5,2.59,1.51,.09)
  for a in (-1,1):
   box(M,x+a*1.31,y,z,.57,1.82,.53)
   box(W,x+2.13,y+a*.56,z+.65,.05,.38,.18)
 for j in range(10):box(W,2270+j*1.32,-324,1116.15,.7,3,.014)
 for y in (-382,-318):
  for x in (2219,2232,2254):
   tube(M,x,y,1116,.09,3.7)
   tube(W,x,y,1119.66,.24,.38)
   tube(M,x,y,1120,.29,.085)
 vendor(2251,-328,1116,Blu)
 for i,c in enumerate([(.28,.31,.31),(.042,.058,.072),(.8,.77,.66),(.53,.025,.017),(.029,.098,.16),(.051,.064,.072),(.82,.46,.06),(.044,.21,.19),(.02,.22,.45),(.25,.093,.038),(.047,.127,.035),(.51,.272,.15)]):
  mats.append(mat('M_Civic_'+str(i),c));B[i].mesh('SM_Civic_'+str(i),len(mats)-1,'02')
 return signs
