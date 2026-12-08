"""Source topology and physical clearances before Blender export."""
import unittest,sys,pathlib,math
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parents[1]/'scripts'))
from central_layout import central_layout
from foundation_layout import plot_outline,clip,world,SQUARE_UV

def area(p):return abs(sum(a[0]*b[1]-a[1]*b[0] for a,b in zip(p,p[1:]+p[:1])))/2 if p else 0

class LayoutTest(unittest.TestCase):
 def test_sculpted_profiles_keep_lift_clearance(self):
  from lift_architecture import PROFILES
  from central_layout import central_layout
  seen=set()
  for t in central_layout():
   for b in t['buildings']:
    if b['id'] not in PROFILES:continue
    seen.add(b['id'])
    shoulder,width,side=PROFILES[b['id']]
    self.assertLess((shoulder+.115)*b['height'],b['height']-5)
    self.assertLess(b['height']+26.1,t['height'])
    self.assertLess(width,.94)
  self.assertEqual(seen,set(PROFILES))

 def test_all_street_rows_move_inside_sockets(self):
  import json
  from pathlib import Path
  from central_layout import annexes
  for t in json.loads((Path(__file__).resolve().parents[1]/'web/models/city.json').read_text(encoding='utf8'))['towers']:
   row=t['edgeRow'];self.assertEqual(len(row),11)
   lots=annexes(t)
   self.assertTrue(all(a in lots for a in row))
   for a in row:
    x,y,w,d,H=a
    dx=t['openingW']/2-abs(x)-w/2;dy=t['openingD']/2-abs(y)-d/2
    self.assertGreater(min(dx,dy),4)
    self.assertGreater(dx+dy,28)
    self.assertLess(H+4,t['height'])
    for b in lots:
     if a==b:continue
     self.assertTrue(abs(x-b[0])>(w+b[2])/2+1 or abs(y-b[1])>(d+b[3])/2+1)

 def test_lakeside_adjacency(self):
  import json,math
  from pathlib import Path
  from shapely.geometry import Polygon,Point
  from solar_collectors import CENTERS
  data=Path(__file__).resolve().parents[1]/'data'
  lat,lon=json.loads((data/'terrain.json').read_text(encoding='utf8'))['origin']
  lake=next(e for e in json.loads((data/'osm.json').read_text(encoding='utf8'))['elements'] if e.get('tags',{}).get('name')=='芦ノ湖')
  water=Polygon([((g['lon']-lon)*111320*math.cos(math.radians(lat)),(g['lat']-lat)*110540) for g in lake['geometry']])
  dome=Point(-2090,-3070)
  self.assertTrue(water.contains(dome))
  self.assertLess(dome.distance(water.boundary),81)
  for c in CENTERS:
   self.assertGreater(water.distance(Point(*c)),39)
   self.assertLess(dome.distance(Point(*c)),600)
 def test_nine_sockets_follow_two_intersecting_reference_axes(self):
  sites={s['label']:s for s in central_layout()};self.assertEqual(set(sites),set('ABCDEFGHI'))
  for axis in ['ABEGI','CDEFH']:
   a,b=sites[axis[0]],sites[axis[-1]]
   for label in axis:
    p=sites[label];cross=(p['x']-a['x'])*(b['y']-a['y'])-(p['y']-a['y'])*(b['x']-a['x'])
    self.assertAlmostEqual(cross,0,places=6)

 def test_sockets_are_disjoint_inside_real_ground_patch(self):
  sites=central_layout()
  for t in sites:self.assertTrue(all(-1080<x<1080 and -840<y<840 for x,y in plot_outline(t)),t['label'])
  for i,t in enumerate(sites):
   for other in sites[i+1:]:
    p=plot_outline(t);q=plot_outline(other)
    for a,b in zip(q,q[1:]+q[:1]):p=clip(p,a,b)
    self.assertLess(area(p),1e-5,f"{t['label']} overlaps {other['label']}")

 def test_fixed_square_is_outside_moving_sockets_and_east_of_twins(self):
  x,y=world(*SQUARE_UV);sites=central_layout();e=next(t for t in sites if t['label']=='E')
  self.assertGreater(x,e['x'])
  for t in sites:self.assertGreater(math.hypot(x-t['x'],y-t['y']),230)
  heights=sorted(b['relativeHeight'] for t in sites for b in t['buildings'])
  self.assertEqual(heights[-2:],[.92,1.0]);self.assertLessEqual(heights[-3],.65)

 def test_four_fixed_recesses_are_disjoint_from_lift_sockets(self):
  from foundation_layout import COURTS_UV
  from fixed_basins import court_polygon,TOP,BOTTOM,DEPTH,width,RIM
  self.assertEqual(len(COURTS_UV),4);self.assertLess(BOTTOM,TOP);self.assertGreater(DEPTH,0)
  for u,v in COURTS_UV:
   q=court_polygon(u,v,width(u,v)+2*RIM)
   from foundation_layout import ANGLE,ANCHOR,rotated
   for x,y in q:
    a,b=rotated(x-ANCHOR[0],y-ANCHOR[1],-ANGLE)
    self.assertGreater(min(a,-b),163)
   self.assertTrue(all(-1080<x<1080 and -840<y<840 for x,y in q))
   for t in central_layout():
    p=plot_outline(t)
    for a,b in zip(q,q[1:]+q[:1]):p=clip(p,a,b)
    self.assertLess(area(p),1e-5)

 def test_three_inner_courts_border_lift_district(self):
  from foundation_layout import COURTS_UV
  from fixed_basins import court_polygon,width,RIM
  from shapely.geometry import Polygon
  self.assertEqual(COURTS_UV[0],(715,715))
  self.assertEqual([width(*p) for p in COURTS_UV],[140,108,160,140])
  for uv in COURTS_UV[1:]:
   rim=Polygon(court_polygon(*uv,width(*uv)+2*RIM))
   distance=min(rim.distance(Polygon(plot_outline(t))) for t in central_layout())
   self.assertTrue(22<distance<40)

 def test_street_reservations(self):
  from streets import blocked
  self.assertTrue(blocked(455,300,15,15))
  self.assertTrue(blocked(-400,-260,10,10))
  self.assertFalse(blocked(315,315,210,210))

 def test_hillside_housing_clear_of_lanes(self):
  from urban_edge import HOUSING,paths
  from shapely.geometry import LineString,box
  from shapely.affinity import rotate,translate
  for x,y,w,d,a,n in HOUSING:
   plot=translate(rotate(box(-w/2-5,-d/2,w/2+5,d/2),a),x,y)
   for path in paths:self.assertGreater(plot.distance(LineString(path)),7)

 def test_collector_orbits(self):
  from solar_collectors import CENTERS, opening
  from urban_edge import RING
  from shapely.geometry import Point,LineString
  for i,(x,y) in enumerate(CENTERS):
   self.assertTrue(all(abs(a+1920)<300 and abs(b+2700)<240 for a,b in opening(x,y)))
   self.assertGreater(Point(x,y).distance(LineString(RING)),45)
   for a,b in CENTERS[:i]:self.assertGreater(math.hypot(x-a,y-b),78)
 def test_gate_pockets_and_annexes(self):
  from central_layout import annexes
  from shapely.geometry import box
  from shapely.affinity import rotate,translate
  envelopes=[]
  for t in central_layout():
   W,D=t['openingW']/2,t['openingD']/2
   self.assertLess(W/10+1,19)
   self.assertLess(.68+9*.49,5.5)
   env=translate(rotate(box(-W-19,-D,W+19,D),t['angle'],use_radians=True),t['x'],t['y'])
   for other in envelopes:self.assertTrue(env.disjoint(other))
   envelopes.append(env)
   self.assertTrue(annexes(t))
   for x,y,w,d,H in annexes(t):
    self.assertGreater(min(W-abs(x)-w/2,D-abs(y)-d/2),4)
    self.assertGreater(W+D-abs(x)-abs(y)-(w+d)/2,24)
    self.assertLess(H+4,t['height'])

 def test_foothill_loop(self):
  from urban_edge import RING,near_road
  from shapely.geometry import LinearRing,Polygon
  from fixed_basins import court_polygon
  from foundation_layout import COURTS_UV
  road=LinearRing(RING)
  self.assertTrue(road.is_simple)
  self.assertTrue(all(near_road(x,y,0) for x,y in RING))
  for hole in [plot_outline(t) for t in central_layout()]+[court_polygon(*p) for p in COURTS_UV]:
   self.assertGreater(road.distance(Polygon(hole)),12)

 def test_streets_clear_openings(self):
  from streets import streets
  from fixed_basins import court_polygon
  from foundation_layout import COURTS_UV
  from shapely.geometry import Polygon
  from shapely.ops import unary_union
  sites=central_layout()
  from fixed_basins import width,RIM
  from solar_collectors import CENTERS,opening
  holes=unary_union([Polygon(opening(*p)) for p in CENTERS]+[Polygon(plot_outline(t)) for t in sites]+[Polygon(court_polygon(*uv,width(*uv)+2*RIM)) for uv in COURTS_UV])
  class Surface:
   def mesh(self,*args):pass
   def face(self,points):
    shape=Polygon([(x,y) for x,y,z in points])
    if shape.intersection(holes).area>1e-5:raise AssertionError(points)
  from streets import DIVIDERS
  from foundation_layout import world
  from shapely.geometry import LineString
  class Roads(Surface):
   def face(self,points):
    super().face(points)
    surfaces.append(Polygon([(x,y) for x,y,z in points]))
  surfaces=[]
  streets(Surface,Roads(),sites,650)
  street_area=unary_union(surfaces).buffer(.001)
  for axis,k,l,r,w in DIVIDERS:
   ends=[world(k,p) if axis else world(p,k) for p in (l,r)]
   self.assertTrue(street_area.covers(LineString(ends).buffer(w/2-2,cap_style=2)))

 def test_roofs_clear_armor_and_buildings_fit_platform(self):
  for t in central_layout():
   self.assertEqual(t['travel'],t['height']+8)
   for b in t['buildings']:
    self.assertLessEqual(abs(b['x'])+b['w']/2,t['w']/2-2)
    self.assertLessEqual(abs(b['y'])+b['d']/2,t['d']/2-2)
    self.assertLessEqual(.15+b['height'],t['height'])
if __name__=='__main__':unittest.main()
