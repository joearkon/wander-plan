"""Inferred foothill bypass and shared setback mask. Units are scene meters."""
import math
def smooth_loop(points):
 # Corner cutting keeps bends within the control hull.
 for _ in range(3):
  points=[tuple(x*(1-t)+y*t for x,y in zip(a,b))
          for a,b in zip(points,points[1:]+points[:1]) for t in (.25,.75)]
 return points+points[:1]

RING=smooth_loop([(-1175,-912),(-1140,-1145),(-840,-1130),(-585,-1040),
 (-310,-1085),(65,-950),(440,-960),(740,-866),(1035,-816),
 (1040,-590),(1027,-402),(1102,-204),(1070,120),(1070,340),
 (1025,535),(883,716),(622,766),(308,917),(78,908),(-210,927),
 (-495,952),(-702,892),(-989,716),(-1002,478),(-1120,261),
 (-1050,5),(-1193,-331),(-1132,-584)])
def nearest(y):return min(RING,key=lambda p:math.dist((1070,y),p))
paths=[RING,[nearest(120),(1250,124),(1430,158),(1472,195),(1479,260),(1450,300),(1370,324),nearest(340)]]
# Two ranks of parallel gallery blocks with a common cross street.
HOUSING=[(1264+k*42,449+j*101+(k%2)*3,14,78,0,8+(k+j)%2) for j in range(2) for k in range(7)]
paths += [[(x-22,y-48),(x-22,y+54)] for x,y,*_ in HOUSING]
paths += [[(1242,501),(1540,501)],[(1242,402),(1494,402)],[(1370,324),(1368,402)],
          [nearest(-85),(1172,-83),(1206,-83)]]
paths += [[(1203,-32),(1164,-29),(1154,8),(1179,46),(1437,81),(1455,104),(1430,158)],
 [(1337,-32),(1381,-35),(1417,-18),(1437,81)],
 [(1203,-117),(1198,-138),(1221,-148),(1320,-146),(1374,-130),(1381,-35)],
 [(1337,-117),(1339,-141)],[(1250,124),(1162,176),(1159,201),(1192,218),(1479,260)],
 [(1450,300),(1531,326),(1550,360),(1540,501),(1540,603),(1242,603)],
 [(1242,402),(1165,384),(1139,365),(1150,336)],[(1494,402),(1546,402)],
 [(1242,501),(1175,505),(1165,384)],[(1175,505),(1193,586),(1242,603)]]
paths.append([(904.046875,675.921875),(991,709),(1050,780)])
bins={}
for path in paths:
 for a,b in zip(path,path[1:]):
  n=max(1,math.ceil(math.dist(a,b)/6))
  for i in range(n+1):
   x,y=(p+(q-p)*i/n for p,q in zip(a,b))
   bins.setdefault((int(x//100),int(y//100)),[]).append((x,y))
def near_road(x,y,r):
 r+=10
 for i in range(int((x-r)//100),int((x+r)//100)+1):
  for j in range(int((y-r)//100),int((y+r)//100)+1):
   if any((x-a)**2+(y-b)**2<r*r for a,b in bins.get((i,j),())):return True
 return False

def fringe(x,y):
 # Irregular fingers of woodland extend into the old town.
 d=((abs(x)/1040)**3+(abs(y+92)/927)**3)**(1/3)
 return d+.055*math.sin(y/95+x/120)+.044*math.cos(x/73-y/153)
