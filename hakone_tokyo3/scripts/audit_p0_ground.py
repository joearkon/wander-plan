"""Play both drive directions and inspect world-space tree roots in the running scene."""
from pathlib import Path
import json, math
from playwright.sync_api import sync_playwright
from PIL import Image

OUT=Path("qa/p0-ground")
OUT.mkdir(exist_ok=True)
with sync_playwright() as pw:
 browser=pw.chromium.launch(channel="msedge",args=["--use-angle=d3d11"])
 page=browser.new_page(viewport={"width":960,"height":600},reduced_motion="reduce")
 page.on("pageerror",lambda error: print(error,flush=True))
 def instrument(route):
  name=route.request.url.split("/")[-1].split("?")[0]
  code=(Path("web")/name).read_text(encoding="utf8")
  if name=="woodland_forms.mjs":
   code=code.replace("const handled=new Set();","""const handled=new Set();
    window.auditSoil=height;window.treeAudit={instances:0,missing:0,before:0,after:0,school:0,misato:0,maxBefore:0};
    const q=treeAudit;let best=Infinity;window.districtTargets={};
    """).replace("if(y===undefined)continue;","""q.instances++;
    if(y===undefined){q.missing++;q.examples??={};const k=tree.name+tree.parent.name;q.examples[k]??=[];if(q.examples[k].length<3)q.examples[k].push(point.toArray());continue;}
    for(const [id,X,Z] of [['schoolRoots',1208,-921],['misatoRoots',1390,104]]){
     const distance=Math.hypot(point.x-X,point.z-Z);
     if(distance<(districtTargets[id]?.distance??Infinity))districtTargets[id]={distance,p:[point.x,y+2,point.z]};
    }
    const gap=point.y-y;
    if(gap>.25){q.before++;q.maxBefore=Math.max(q.maxBefore,gap);}
    if(point.x>560&&point.x<1700&&point.z< -635&&point.z> -1800)q.school++;
    if(point.x>1050&&point.x<1700&&point.z>-380&&point.z<290)q.misato++;
    if(tree.parent.name.includes('Park hillside')){
      const error=Math.hypot(point.x-2180,point.z-580);
      if(error<best){best=error;window.auditSlope=[point.x,y+3,point.z];window.auditTile=tree;}
    }
    """).replace("tree.setMatrixAt(i,matrix);","""tree.setMatrixAt(i,matrix);
     tree.getMatrixAt(i,matrix);point.setFromMatrixPosition(matrix).applyMatrix4(tree.matrixWorld);if(point.y-y>.02)q.after++;""")
  if name=="pier_foot.mjs":
   code=code.replace("  const feet=corners.map", "  window.pierExtensions??=[];pierExtensions.push({corners,bottom});const feet=corners.map")
   code=code.replace(" return base-.35;", """window.pierSamples??=[];pierSamples.push({x,z,width,depth,yaw,foot:base-.35,graded:!!window.afterGrade});return base-.35;""")
  if name=="park_road_cut.mjs":
   code=code.replace(" return columns;", """const footing=[];
    for(const corners of columns.values()){
     const vertices=[...corners.values()];
     if(vertices.length!==4)continue;
     const gaps=vertices.map(p=>{const pair=bottoms.get(corner(p.x,p.z));return pair?pair[1]-ground(p.x,p.z):null;});
     footing.push({x:vertices[0].x,z:vertices[0].z,gaps});
    }window.pierAudit=footing;return columns;""")
  if name=="commuter_district.mjs":
   code=code.replace("const approach=new T.CubicBezierCurve3", "window.switchAudit=[];const approach=new T.CubicBezierCurve3")
   code=code.replace("beam(aa,zz,1.12,1.25,concrete);","window.switchAudit.push([aa.toArray(),zz.toArray(),.625]);beam(aa,zz,1.12,1.25,concrete);")
   code=code.replace("for(let j=0;j<8;j++)beam(turnout", "for(let j=0;j<8;j++)window.switchAudit.push([turnout.getPoint(j/8).toArray(),turnout.getPoint((j+1)/8).toArray(),.625]);for(let j=0;j<8;j++)beam(turnout")
  if name=="city_rail.mjs":
   code=code.replace("const dir=b.clone().sub(a);\n    box(a.lerp", "window.loopSwitch??=[];window.loopSwitch.push([a.toArray(),b.toArray(),1.025]);const dir=b.clone().sub(a);\n    box(a.lerp")
  if name=="drive.mjs":
   code=code.replace("return {select,lighting,tick(dt,p){","""const api={select,lighting,tick(dt,p){""")
   ix=code.rindex(" }};")
   code=code[:ix]+code[ix:].replace(" }};", """ }};
 window.roadSweep=()=>{
 const runs=[];
 for(const id of ['uphill','downhill']){
  select(id);let worst=0,n=0,uncovered=0,where,segments=Array(dist.length-1).fill(0);
  do{
   api.tick(.035,0);car.updateMatrixWorld(true);n++;
   let index=0,high=dist.length-1;while(high-index>1){const mid=(high+index)>>1;if(dist[mid]>travel)high=mid;else index=mid;}
   for(const wheel of car.userData.wheels){
    const foot=wheel.position.clone().applyMatrix4(car.matrixWorld),road=roadHeight?.(foot.x,foot.z);
    if(road===undefined){uncovered++;continue;}
    let minGap=Infinity;
    for(const side of [-.1075,.1075])for(const angle of [-Math.PI/12,0,Math.PI/12]){
     const toe=new T.Vector3(side,.307*(1-Math.cos(angle)),.307*Math.sin(angle)).add(wheel.position).applyMatrix4(car.matrixWorld);
     const pavement=roadHeight(toe.x,toe.z);if(pavement!==undefined)minGap=Math.min(minGap,toe.y-pavement);
    }
    const error=Math.abs(minGap);
    segments[index]=Math.max(segments[index],error);
    if(error>worst){worst=error;where={travel,index,x:foot.x,z:foot.z};}
   }
  }while(travel>12&&travel<end);
  runs.push({id,n,uncovered,worst,where,segments});
 }select('');return runs;
 };return api;""",1)
  if name=="tokyo3.mjs":
   code="import {schoolPoint as auditPoint} from './school_grade.mjs';\n"+code
   code=code.replace("  const exhibits={","  window.afterGrade=true;window.gradeProbe=auditPoint;const exhibits={")
   code=code.replace("  finishPierFootings(scene,plantSurface);","""  finishPierFootings(scene,plantSurface);
    window.viewCheck=()=>({eye:camera.position.toArray(),distance:camera.position.distanceTo(new THREE.Vector3(...auditSlope)),geometry:auditTile.geometry.uuid});
    window.districtEye=id=>{const [x,y,z]=districtTargets[id].p;shot('park',false,{p:[x-15,y+13,z+23],t:[x,y,z],equipmentDetail:true,mm:45,zh:'树根',en:'Roots',n:['','']})};
    window.slopeEye=d=>{const [x,y,z]=auditSlope;shot('park',false,{p:[x+d*.66,y+d*.64,z+d*.39],t:[x,y,z],mm:41,equipmentDetail:true,zh:'山坡',en:'Slope',n:['','']})};
   """)
  if name=="woodland_forms.mjs":
   code=code.replace(" soils.forEach(g=>g.dispose());","""let hits=0,checked=0;
    for(const tree of trees){
     if(!tree.geometry.boundingBox)tree.geometry.computeBoundingBox();
     const bb=new T.Box3();
     for(let i=0;i<tree.count;i++){
      tree.getMatrixAt(i,matrix);matrix.premultiply(tree.matrixWorld);
      point.setFromMatrixPosition(matrix);
      if(point.x< -360||point.x>1065||Math.abs(point.z+813)>65)continue;
      bb.copy(tree.geometry.boundingBox).applyMatrix4(matrix);checked++;
      if(bb.max.x> -340&&bb.min.x<1044&&bb.min.y<672&&bb.max.y>666&&bb.min.z< -811.4&&bb.max.z> -814.6)hits++;
     }
    }q.windowEnvelope={checked,hits};soils.forEach(g=>g.dispose());""")
  route.fulfill(body=code,content_type="text/javascript")
 for module in ["woodland_forms","drive","tokyo3","park_road_cut","commuter_district","city_rail","pier_foot"]:
  page.route("**/"+module+".mjs*",instrument)
 page.goto("http://127.0.0.1:8780/tokyo3?scene=1&preset=school&tod=day",wait_until="domcontentloaded")
 page.wait_for_function("window.Tokyo3?.state.ready",timeout=165000)
 page.keyboard.press("h")
 report={"trees":page.evaluate("treeAudit"),"slope":page.evaluate("auditSlope"),"piers":page.evaluate("pierAudit"),"depot_switch":page.evaluate("switchAudit"),"loop_switch":page.evaluate("window.loopSwitch??[]"),"road":page.evaluate("roadSweep()")}
 report["rail_feet"]=page.evaluate("""pierSamples.map(({x,z,foot,yaw,width,depth,graded})=>{
   let largest=-Infinity;const added=(window.pierExtensions??[]).find(e=>Math.hypot(e.corners[0][0]-(graded?x:gradeProbe([x,foot,z])[0]),e.corners[0][2]-(graded?z:gradeProbe([x,foot,z])[2]))<Math.hypot(width,depth)*.8);
   for(const u of [-width/2,width/2])for(const v of [-depth/2,depth/2]){
    const xyz=[x+Math.cos(yaw)*u+Math.sin(yaw)*v,foot,z-Math.sin(yaw)*u+Math.cos(yaw)*v];
    const [X,Y,Z]=graded?xyz:gradeProbe(xyz),soil=auditSoil(X,Z);
    if(soil!==undefined)largest=Math.max(largest,Math.min(Y,added?.bottom??Y)-soil);
   }return {x,z,gap:largest,extended:!!added,graded,width,depth};
 })""")
 (OUT/"report.json").write_text(json.dumps(report),encoding="utf8")
 print(report["trees"],[{k:v for k,v in run.items() if k!="segments"} for run in report["road"]],flush=True)
 for label,command in [("school","Tokyo3.shot('school',false)"),("misato","Tokyo3.shot('misato',false)"),("school-roots","districtEye('schoolRoots')"),("misato-roots","districtEye('misatoRoots')")]+[(tag,f"slopeEye({d})") for tag,d in [("far",560),("mid",210),("near",32)]]:
  page.evaluate(command);page.wait_for_timeout(850);page.screenshot(path=str(OUT/(label+".jpg")),type="jpeg",quality=88)
  if label in ("far","mid","near"):report.setdefault("views",{})[label]=page.evaluate("viewCheck()")
 (OUT/"report.json").write_text(json.dumps(report),encoding="utf8")
 strip=Image.new("RGB",(1200,250))
 for i,key in enumerate(["far","mid","near"]):
  with Image.open(OUT/(key+".jpg")) as image:strip.paste(image.resize((400,250)),(400*i,0))
 strip.save(OUT/"slope.jpg",quality=90)
 browser.close()
 assert report["trees"]["missing"]==report["trees"]["after"]==report["trees"]["windowEnvelope"]["hits"]==0
 assert len({v["geometry"] for v in report["views"].values()}) == 1
 assert all(run["uncovered"]==0 and run["worst"]<.01 for run in report["road"])
 assert len(report["piers"]) and all(v is not None and v<=0 for p in report["piers"] for v in p["gaps"])
 assert len(report["rail_feet"]) and all(p["gap"] is not None and p["gap"]<=0 for p in report["rail_feet"])
 depot=report["depot_switch"]
 branches=[report["loop_switch"],depot[:22]]+[depot[i:i+8] for i in range(22,len(depot),8)]
 assert [len(b) for b in branches]==[66,22,8,8,8,8]
 assert all(math.dist(a[1],b[0])<.001 for branch in branches for a,b in zip(branch,branch[1:]))

