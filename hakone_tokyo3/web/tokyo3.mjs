import {morningCrossing} from './morning_crossing.mjs?v=airbus-wake7';
import {armorDust} from './armor_dust.mjs';
import {fitSocketCorners} from './socket_corners.mjs';
import {installJunctionIslands} from './junction_islands.mjs';
import {installHInfill} from './h_infill.mjs';
import {replaceG2} from './g2_tower.mjs';
import {installWestTowers} from './west_towers.mjs';
import {oldShoreFacades,oldShoreLights} from './shore_housing.mjs';
import {trimParkCars,parkFleet} from './park_fleet.mjs';
import {constructionYard} from './construction_yard.mjs?v=yard-frontage2';
import {centralSubway} from './central_subway.mjs';
import {cutParkRoad,seatDrivePiers} from './park_road_cut.mjs?v=ridge-roads2';
import {hakoneSunDay} from './hakone_sun.mjs';
import {skyBirds} from './sky_birds.mjs';
import {plantBakedWoodland,loadWoodland,seatWoodland} from './woodland_forms.mjs';
import {railBuildings} from './city_rail.mjs';

import {optics} from './camera_optics.mjs?v=dawn-focus2';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {retractionSound} from './retraction_sound.mjs?v=launch1';
import {waterfrontWorkshop} from './waterfront_workshop.mjs?v=ground-drop2';
import {shoreHousing} from './shore_housing.mjs';
import {shoreRoofs} from './shore_roofs.mjs';
import {setDisplayDirection} from './display_direction.mjs';
import {equipmentConsole} from './equipment_console.mjs?v=city-demos2';
import {angelDisplay} from './angel.mjs?v=show-preload1';
import {schoolMarket,ridgeWorks} from './school_market.mjs';
import {rebuildReiEstate} from './rei_estate.mjs';
import {removeOldApartment} from './misato_home.mjs';
import {districtGround,commuterDistrict} from './commuter_district.mjs';
import {registerBench,raiseBenchGeometry,residentialStation,stationLots} from './residential_station.mjs';
import {schoolLane} from './school_lane.mjs';
import {finishPierFootings} from './pier_foot.mjs';
import {schoolPoint,gradeSchoolDistrict,orientCampus,campusTurn,removeSchoolIncline} from './school_grade.mjs';
import {schoolStreet,schoolStreetTerrain,schoolStreetTrees} from './school_street.mjs';
import {residentialLookout} from './residential_lookout.mjs';
import {neighborhoodPark,northStreetPlanting} from './neighborhood_park.mjs';
import {areaMap} from './area_map.mjs?v=049';
import {refineDistantPeak} from './fuji.mjs';
import {landscape} from './landscape.mjs?v=036b';
import {markPlots} from './eva_plots.mjs?v=036';
import {stitchGround} from './ground_seam.mjs?v=033b';
import {finishCity} from './city_finish.mjs?v=shared-glass1';
import {transit} from './civic.mjs?v=043';
import {cityLife} from './city_life.mjs?v=old-shops1';
import {schoolSlope} from './school_slope.mjs?v=actor-shadow1';
import {centralStage} from './central_stage.mjs?v=launch1';
import {loadUnit01,stageUnitPosition} from './unit01.mjs?v=actor-shadow1';
let updateSubway,updateFuji,updateCommute,updateStage,updateSlope,updateLife,updateMap,updateFinish,updateTransit;
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {DRACOLoader} from 'three/addons/loaders/DRACOLoader.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {installRidgeLine} from './ridge_power.mjs?v=terrain-feet1';
import {installFacadeNumbers} from './facade_numbers.mjs';
import {batchLiftGeometry} from './moving_city.mjs?v=thick-armor1';
import {installCollectors} from './solar.mjs';
import {collectorSkyline} from './collector_skyline.mjs?v=central-paving2';
import {placeCollectorDistrict} from './collector_district.mjs?v=plaza-tone2';
import {addLakeMist} from './lake_mist.mjs?v=open-water4';
import {extendLakeInlet} from './lake_inlet.mjs';
import {dawnSample} from './dawn_demo.mjs';
import {stagedRise,clamp,liftSample,constrainCamera,groundAt} from './lift.mjs?v=041';
import {vaults} from './vaults.mjs?v=041';
import {perimeter} from './perimeter.mjs?v=display-well5';
import {pedestrians} from './life_people.mjs?v=037';
import {terraceFigure} from './terrace_figures.mjs';
import {separateProps} from './civilian_props.mjs?v=043';
const civilians=new THREE.Group(),students=new THREE.Group();
students.name='School students';civilians.add(students);
import {hillScene,clearings} from './hill_scene.mjs?v=ground-drop2';
let shownApproach=null;
let updateBirds,updateWharf,updateHill,updateVaults,updatePerimeter;

const $=s=>document.querySelector(s),qa=new URLSearchParams(location.search);
const state={eva:0,evaGoal:null,perimeter:0,lang:window.SkylinePortal.getStoredLang(),p:clamp(Number(qa.get('lift')||0)),goal:null,speed:1,tod:'day',preset:'park',labels:true,ready:false};
const SHOTS={
 hillside:{zh:'金时山侧 · 俯瞰',en:'Kintoki hillside',p:[2484,1223,704],t:[318,808,50],mm:47,n:['从北侧山坡看仙石原盆地，城市以群山为背景展开。','Look south across the Sengokuhara basin from the northern hillside.']},
 lower:{zh:'坡道 · 城市入画',en:'Lower overlook',p:[-1700,1050,-1430],t:[20,790,-60],mm:45,n:['降低观察高度，山脊、旧街和升降楼群叠在同一画面。','A lower view layers the ridge, old streets and retractable skyline.']},
 boulevard:{zh:'中央街道 · 通学天桥',en:'Central avenue',p:[233,655,167],t:[206.5,655.5,131.5],mm:30,n:['沿中央大道看行人过桥。最后一批行人离开桥面后，中央跨升起再落下。','The center span lifts after the last pedestrian has crossed.']},
 mechanism:{zh:'升降井 · 近景',en:'Lift socket detail',p:[750,960,720],t:[248,710,492],mm:36,n:['楼群下沉，井壁警灯旋转。87% 查看铁丝网，92.5% 查看合金板，最后左右装甲闭合。','The tower enters a real socket; armor closes only after the roof clears.']},
 skyline:{zh:'双塔 · 长焦',en:'Telephoto towers',p:[940,810,-1470],t:[-30,850,45],mm:65,n:['压缩楼群与背后山形的距离，观察高低体量关系。','Compress the skyline against the mountain backdrop.']},
 reverse:{zh:'南侧 · 回望盆地',en:'Southern panorama',p:[1300,1450,2350],t:[0,790,-30],mm:40,n:['从南侧回望金时山一带，确认整个盆地的空间关系。','A reverse view toward Kintoki checks the basin and skyline together.']},
 plan:{zh:'九井与路口分流岛 · 鸟瞰',en:'City structure',p:[-350,2350,800],t:[0,650,0],mm:35,n:['俯看两条相交主轴上的九个大井口，及地块间的固定菱形分流岛。','Read nine large sockets along two intersecting axes and fixed diamond islands at the junctions.']},
 lake:{zh:'芦之湖侧 · 远望',en:'Lake Ashi side',p:[-1400,1630,3550],t:[-40,750,0],mm:45,n:['沿芦之湖北侧方向回看盆地；地形保持原始高程。','Look toward the basin from the northern Lake Ashi side; terrain uses actual elevation.']},
 residential:{zh:'06 · 绫波旧公寓',en:'Rei',p:[1176, 849, -243],t:[1364, 725, -443],mm:28,n:['山坡外廊住宅。可在摄影机位中查看 402 门牌。','Inferred miniature study.']},
 school:{zh:'03 · 中学',en:'School',p:[964, 1038, -1160],t:[1066, 907, -1418],mm:27,n:['中央北 → 山麓换乘斜轨 → 学校前。收纳后段，操场西侧岩坡下沉，竖门打开，平台分段伸出。线路、出口与动作均为推演。','Inferred miniature study.']},
 park:{zh:'04 · 公园展望台',en:'04 · Park terrace',p:[2205,1119.8,326],t:[2075,1096.4,294.8],mm:45,n:['从盘山公路终点看过展望平台，中央区在山下。','Inferred park ridge and elevated terrace view.']},
 miniature:{zh:'沙盘 · 远眺',en:'04 · Park / Miniature match',p:[2812,1500,437],t:[-80,760,60],mm:45,n:['从东南侧丘之上公园向西北看：左侧南部固定低城，右后北部升降核心，固定菱形分流岛位于升降地块间的路口。','Look W/NW from area 4: permanent southern low city at left, northern lift core at right/rear, fixed traffic islands between lift blocks.']},
 misato:{zh:'05 · 美里公寓',en:'Misato',p:[1210, 746, 263],t:[1311, 693, 22],mm:39,n:['橙色退台、斜隔板与入口门厅。','Inferred miniature study.']},
 newcity:{zh:'07 · 集光大楼',en:'07 · Solar collectors',p:[-1410,1160,2090],t:[-1935,819,2730],mm:42,n:['六座集光楼位于湖岸台地，右侧是下沉方场，远处圆顶属于 08 半水上都市。岸线参考 OSM，建筑位置为推演。','Collector terrace beside the lake terminal. Layout inferred.']},
 watercity:{zh:'08 · 半水上都市',en:'08 · Semi-aquatic study',p:[-2325,987,3650],t:[-2050,825,2970],mm:34,n:['湖上平台与岸线关系的白模。平台和建筑为推演，不是现实箱根设施，也非已核实的电影精确位置。','A lake-platform study. Buildings and placement are inferred, not real Hakone structures or verified film coordinates.']},
 oldtown:{zh:'02 · 湖东南旧市区',en:'02 · Old town',p:[1030,1040,8775],t:[1470,735,8410],mm:54,n:['芦之湖东南岸，按 OSM 路网和建筑轮廓建模。屋顶、楼高和具体取景点为推演。','OSM shore streets and footprints with inferred roofs.']},
 collectors:{zh:'集光楼 · 反射与追日',en:'Collectors · Sun tracking',p:[-1350,927,3140],t:[-1861,845,2738],mm:49,n:['后方六座集光楼，随日照改变朝向。可打开光路示意观察镜面中心向基座入射口反射；尺寸为推演。','Six collectors track daylight. Enable the center-ray guide toward the base inlets; dimensions are inferred.']}
};
SHOTS.collectorSunrise={zh:'箱根日出 · 集光楼',en:'Hakone sunrise · collectors',p:[0,0,0],t:[0,0,0],mm:28,n:['沿箱根日出方位越过集光楼看向外轮山。','Watch the sun clear the Hakone ridge behind the collectors.']};
SHOTS.collector_base={zh:'集光楼 · 下凹收集盘',en:'Receiver bowl',p:[-1644,802,2714],t:[-1792,752,2636],mm:41,n:['日出演示中镜楼沿环轨转向，盘底透镜逐渐亮起。','Rotating blade and recessed lens array.']};
SHOTS.collector_detail={zh:'集光楼 · 镜板近景',en:'Collector surface detail',p:[-1640,1000,3020],t:[-1822,944,2840],mm:49,n:['看直立镜板绕竖轴转向，以及基座的入光口阵列。光路仅为理想化曲面聚光示意。','Inspect upright panels turning in azimuth and the base inlet array. Rays illustrate idealized curved-surface focusing.']};
SHOTS.edge={zh:'山麓 · 全城鸟瞰',en:'Foothill panorama',p:[1970,2740,860],t:[0,650,0],mm:23,n:['查看街区与山麓林带的过渡。','Urban fringe and foothills.']};
SHOTS.film={zh:'山腰 · 动画日景',en:'04 · Day panorama',p:[1940,998,245],t:[-95,650,66],mm:44,n:['按动画日景收紧取景。','Tighter daytime composition.']};
SHOTS.evening={zh:'04 · 夕照栏杆',en:'04 · Evening terrace',p:[2202,1121.18,325],t:[-90,706,-282],mm:35,n:['从展望台北端斜看双塔。','Oblique view from the north end.']};
SHOTS.facade={zh:'三角基座楼 · 近景',en:'Central facade detail',p:[775,940,-155],t:[259,793,-239],mm:50,n:['上部是完整竖直楼身，下部以三角斜撑承托；多道斜撑之间保留真实通透空间。','Read recessed facades, floor bands and exposed supports; buildings within a large socket move together.']};
SHOTS.neighborhood={zh:'固定街区 · 屋顶与林带',en:'Neighborhood roofs',p:[1220,910,536],t:[717,670,271],mm:49,n:['前景固定街区，楼顶与林带按画面推演。','Foreground roof and grove study.']};
SHOTS.westcrowns={zh:'左翼楼群 · 桁架',en:'Western roof trusses',p:[770,1030,710],t:[230,793,457],mm:48,n:['左翼升降楼的开放桁架。','Open roof trusses.']};
SHOTS.crowns={zh:'右侧楼群 · 楼冠',en:'Eastern crowns',p:[1080,1055,-210],t:[478,835,-434],mm:53,n:['查看斜切楼冠、开放桁架和分层设备。','Roof silhouette study.']};
SHOTS.roof={zh:'双塔 · 退台肩部',en:'Central roof equipment',p:[285,1220,115],t:[-100,1005,-80],mm:64,n:['近看退台屋顶、设备箱与风机。楼体高度和设备尺度仍是建模推演。','Inspect stepped crowns, service cabinets and roof fans. Dimensions remain an architectural study.']};
SHOTS.basinRidge={zh:'山脊 · 盆地远眺',en:'Basin ridge panorama',p:[2812,1330,437],t:[-80,895,-710],mm:43,n:['从金时山侧越过近坡，向盆地左侧的中央楼群远眺。','Look across the near ridge toward the towers on the left of the basin.']};
SHOTS.park_lake={zh:'04 · 湖岸广角',en:'Park and lake',p:[2202,1121.34,350],t:[-80,784,585],mm:27,n:['左侧为湖岸集光楼，右侧为中央楼群。','Lake district and central skyline.']};
SHOTS.oldstreet={zh:'旧街望新城 · 构图推演',en:'Old street skyline',p:[-363,655.2,1062],t:[-335,791,52],mm:92,n:['按动画构图重建中央区边缘街道，与湖东南岸 02 分开。','Inferred street at the central district edge, separate from Area 02.']};
SHOTS.annex={zh:'G · 附楼与平台近景',en:'Lift terrace details',p:[-9,806,-109],t:[84,661,-196],mm:43,n:['切角、错层屋顶与平台分缝。','Chamfered annexes and deck panels.']};
SHOTS.rowG={zh:'G · 临街楼收容',en:'G · Street row',p:[111,1250,-218],t:[85,653,-192],mm:66,n:['临街十一栋小楼随 G 平台收容。拖动进度可查看井口与盖板。','Eleven street buildings move with platform G.']};
SHOTS.reiDoor={zh:'06 · 402 室',en:'402',p:[1396, 789, -487],t:[1399, 788, -489],mm:51,n:['四层外廊，按动画门牌推演。','Inferred miniature study.']};
SHOTS.schoolLaunch={zh:'03 · 校旁山坡出击口',en:'School hillside launch',p:[1006,959,-1291],t:[960,938,-1404],mm:32,n:['从校舍一侧望向林间双轨。','Twin inclined tracks beside the school.']};
SHOTS.schoolStreet={...SHOTS.school,zh:'03 · 校前商街',en:'03 · School shopping street'};
SHOTS.schoolRoof={zh:'03 · 校舍天台',en:'School rooftop',p:[1180, 921, -1438],t:[1191, 917.5, -1466],mm:36,n:['围网、楼梯间与校舍。','Inferred miniature study.']};
SHOTS.bridge={zh:'山脚 · 高架桥',en:'Viaduct',p:[1420, 762, 305],t:[1548, 693, 193],mm:34,n:['环路至公园的推演路线。','Inferred miniature study.']};
SHOTS.uphill={zh:'开车 · 上山',en:'Drive up',p:[1084, 655, 236],t:[1500, 697, 192],mm:30,n:['左侧通行。拖动滑块跳到任意路段。','Inferred miniature study.']};
SHOTS.downhill={zh:'开车 · 下山',en:'Drive down',p:[2287, 1120, 350],t:[2287, 1117, 412],mm:30,n:['从山顶沿另一侧车道返回。','Inferred miniature study.']};
SHOTS.arrival={zh:'04 · 展望台后场',en:'Arrival',p:[2333, 1160, 410],t:[2246, 1117, 350],mm:29,n:['从入口看坡道与观景平台。','Inferred miniature study.']};
SHOTS.terrace={zh:'04 · 夕阳栏杆',en:'Sunset railing',p:[2201, 1119, 343],t:[2080, 1105, 321],mm:29,n:['住宅坡肩观景台的栏杆与落日。','Inferred miniature study.']};
SHOTS.mountain={zh:'山路 · 全览',en:'Mountain',p:[995, 1490, 1830],t:[2150, 860, 395],mm:31,n:['双向盘山线与林坡短隧道。','Inferred miniature study.']};
SHOTS.hairpins={zh:'山顶 · 六连发卡弯',en:'Park switchbacks',p:[2100,2380,680],t:[2110,865,465],mm:32,n:['沿山腰六次折返，经短隧道抵达展望台。路线为创作推演。','Six switchbacks to the overlook.']};
if(new URLSearchParams(location.search).has('street'))Object.assign(SHOTS.oldstreet,{p:[-360,653,1024],t:[-360,653,993],mm:26});
if(new URLSearchParams(location.search).has('platform'))Object.assign(SHOTS.boulevard,{p:[-252,673,-790],t:[-287,669,-819],mm:31,zh:'中央北 · 站台',en:'Platform',n:['站台与站前小店。','Platform kiosk.']});
if(new URLSearchParams(location.search).has('commute'))Object.assign(SHOTS.school,{p:[1033,909,-1332],t:[1064,903,-1335],mm:32});

if(new URLSearchParams(location.search).has('station'))Object.assign(SHOTS.misato,{p:[1451,729,84],t:[1383,693,-20],mm:33});
if(new URLSearchParams(location.search).has('garden'))Object.assign(SHOTS.misato,{p:[1160,755,218],t:[1022,652,75],mm:36});
if(new URLSearchParams(location.search).has('ridge'))Object.assign(SHOTS.school,{p:[982,991,-1165],t:[966,939,-1390],mm:39});
if(new URLSearchParams(location.search).has('stage'))Object.assign(SHOTS.mechanism,{p:[-313,760,-75],t:[-387,679,-152],mm:31,zh:'中央区 · 隐藏升降台',n:['拖动初号机进度查看。18% 金属网 · 31% 装甲板 · 47% 空井 · 64% 后置导轨就位 · 100% 初号机到达地面。','Scrub Unit 01 to inspect the stage.']});
if(new URLSearchParams(location.search).has('vault'))Object.assign(SHOTS.mechanism,{p:[589,1060,642],t:[248,652,492],mm:28});
if(new URLSearchParams(location.search).has('perimeter'))Object.assign(SHOTS.mechanism,{p:[-133,711,-149],t:[-226,674,-201],mm:34,zh:'中央区 · 防御塔列',n:['装甲闭合后，吊架与两批塔列依次展开。点都市展开反向收回。','Perimeter scenery deploys after sealing.']});
if(new URLSearchParams(location.search).has('front'))Object.assign(SHOTS.mechanism,{p:[214,787,475],t:[337,666,638],mm:31,zh:'H／08 · 山脚塔列'});
if(new URLSearchParams(location.search).has('hill'))Object.assign(SHOTS.terrace,{p:[2199,1082,701],t:[2247,1002,588],mm:40,zh:"山顶 · 南侧坡肩",n:["山脊车辆位置为推演。","Inferred ridge scenery."]});
SHOTS.misatoDepot={zh:'美里 · 列车检修库',en:'Misato · Train depot',p:[1600,790,-200],t:[1600,780,-235],mm:41,n:['从库口前看红白与橙银编组、跨座导梁和检修走道。','Stabled trains, guide beams and the workshop gangway.']};
SHOTS.cityRail={zh:'桃源台中央站 · 进站',en:'Tougendai Chūō · Approach',p:[-56,680,1017],t:[1,671,1024],mm:40,n:['列车沿高架环线依次停靠山麓、中央北、西通、桃源台中央和东口。','Trains circle the city, calling at five stations.']};
SHOTS.maintenance={zh:'中央区 · 临街检修架',en:'Central maintenance street',p:[0,680,0],t:[0,660,20],mm:36,n:['沿街楼体的检修层和屋顶吊臂。','Facade access decks and roof davits.']};
for(const [id,zh,en] of [['northSouth','中央地下 · 南北线','Central subway · north–south'],['eastWest','中央地下 · 东西线','Central subway · east–west']]){
 SHOTS[id]={zh,en,p:[0,0,0],t:[0,0,0],mm:32,n:['两线分层穿过中央区。','Grade-separated straddle monorail beneath the central district.']};
}
SHOTS.depotCourt={...SHOTS.misatoDepot,zh:'美里 · 下层装卸街',en:'Misato · Service court',n:['从坡道路口看向装卸车位和库内作业区。','Loading bays and workshop from the access street.']};
SHOTS.misatoPortal={...SHOTS.misatoDepot,zh:'美里 · 山洞入口',en:'Misato · tunnel mouth',mm:38,n:['沿双向跨座导梁看向山体隧道。','Twin guide beams entering the hillside.']};
SHOTS.reiCorridor={...SHOTS.reiDoor,zh:'06 · 四层外廊',en:'Fourth-floor gallery'};
SHOTS.oldtownMap={...SHOTS.oldtown,p:[1250,1530,8680],zh:'02 · 旧市区鸟瞰',en:'02 · Old town map'};
const districtViews=['hillside','park','misato','residential','school','newcity','watercity','oldtown','collectors'];
const MOODS={day:{zh:'日间',en:'Day',sky:'#9bc9e4',fog:23500,sun:'#fff8ec',power:3.15,hemi:1.95,exp:1.0,pos:[-2300,4200,1900]},dawn:{zh:'清晨',en:'Early morning',sky:'#aacbdc',fog:21000,sun:'#ffdbab',power:3.3,hemi:1.45,exp:1.0,pos:[3100,1600,250]},sunset:{zh:'夕照',en:'Sunset',sky:'#b15337',fog:11500,sun:'#ffac50',power:6.2,hemi:.84,exp:.98,pos:[-2150,1068,708]},blue:{zh:'蓝调',en:'Blue',sky:'#5b7488',fog:11000,sun:'#c1d2f5',power:1.3,hemi:1.8,exp:.94,pos:[-2300,2900,1800]},midnight:{zh:'深夜',en:'Midnight',sky:'#091522',fog:8200,sun:'#93b9d9',power:.28,hemi:.28,exp:.75,pos:[-2300,1900,-1800]},night:{zh:'夜晚',en:'Night',sky:'#263d51',fog:10000,sun:'#aec7e2',power:.53,hemi:.68,exp:.94,pos:[-2300,3500,1800]}};
const renderer=new THREE.WebGLRenderer({antialias:true,logarithmicDepthBuffer:true,preserveDrawingBuffer:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));renderer.setSize(innerWidth,innerHeight);renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;$('#canvas-wrap').append(renderer.domElement);
const scene=new THREE.Scene();const camera=new THREE.PerspectiveCamera(42,innerWidth/innerHeight,1,28000);
const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.dampingFactor=.085;controls.minDistance=35;controls.maxDistance=5200;controls.maxPolarAngle=Math.PI*.485;controls.zoomSpeed=.7;controls.panSpeed=.7;
// Composite additive lights in linear color before the same output transform in every focus mode.
const composer=new EffectComposer(renderer);
for(const target of [composer.renderTarget1,composer.renderTarget2])target.samples=Math.min(2,renderer.capabilities.maxSamples);
composer.addPass(new RenderPass(scene,camera));
const lens=optics(composer,camera,controls,renderer,factor=>{
 transition=null;openingSweep=null;
 const offset=camera.position.clone().sub(controls.target);
 const distance=THREE.MathUtils.clamp(offset.length()*factor,controls.minDistance,controls.maxDistance);
 camera.position.copy(controls.target).add(offset.setLength(distance));controls.update();
});
const silhouetteGrade=new ShaderPass({
 uniforms:{tDiffuse:{value:null},sunUV:{value:new THREE.Vector2()},riseGain:{value:0},preDawn:{value:0},strength:{value:1},wakeClock:{value:-1},wakeAspect:{value:1},exhaust:{value:[new THREE.Vector4(),new THREE.Vector4()]}},
 vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`uniform sampler2D tDiffuse;uniform vec2 sunUV;uniform float riseGain,preDawn,strength,wakeClock,wakeAspect;uniform vec4 exhaust[2];varying vec2 vUv;
 void main(){
  vec2 sampleUV=vUv;
  if(wakeClock>=0.){
   vec2 metric=vec2(wakeAspect,1.);
   for(int i=0;i<2;i++){
    vec2 axis=(exhaust[i].zw-exhaust[i].xy)*metric;
    vec2 d=(vUv-exhaust[i].xy)*metric;
    float t=clamp(dot(d,axis)/max(dot(axis,axis),.000001),0.,1.);
    float radius=clamp(.11*length(axis)+.002,.002,.011)*mix(.65,1.15,t);
    float mask=1.-smoothstep(.12,1.,length(d-axis*t)/radius);
    vec2 ripple=vec2(sin(d.y*820.-wakeClock*19.+sin(d.x*620.)),cos(d.x*740.+wakeClock*16.));
    sampleUV+=mask*ripple*radius*.08*(1.-smoothstep(.55,1.,t))/metric;
   }
  }
  vec3 scene=texture2D(tDiffuse,sampleUV).rgb;
  float l=dot(scene,vec3(.2126,.7152,.0722));
  vec3 graded=mix(scene,vec3(l),.55)*vec3(.46,.38,.82)+vec3(.009,.004,.022);
  graded=mix(graded,graded*vec3(.62,.96,1.22)+vec3(.002,.009,.025)*(1.-vUv.y),preDawn);
  vec2 d=vUv-sunUV;
  float visible=smoothstep(.42,.84,texture2D(tDiffuse,sunUV).r);
  float glow=.45*exp(-25.*length(d))+.37*exp(-abs(d.y)*180.-abs(d.x)*5.);
  gl_FragColor=vec4(mix(scene,graded,strength)+vec3(1.,.64,.72)*visible*riseGain*(glow+1.8*exp(-dot(d*vec2(1.78,1.),d*vec2(1.78,1.))*23000.)),1.);
 }`
});
silhouetteGrade.enabled=false;composer.addPass(silhouetteGrade);
composer.addPass(new OutputPass());
const hemi=new THREE.HemisphereLight('#eaf3f7','#6f736b',2.2);scene.add(hemi);
const sun=new THREE.DirectionalLight('#fff4dc',3.2);sun.castShadow=true;sun.shadow.mapSize.set(3072,3072);sun.shadow.camera.left=-1650;sun.shadow.camera.right=1650;sun.shadow.camera.top=1600;sun.shadow.camera.bottom=-1600;sun.shadow.camera.near=100;sun.shadow.camera.far=10000;sun.shadow.bias=-.0005;sun.shadow.normalBias=2.4;sun.target.position.set(0,650,0);scene.add(sun,sun.target);
const sunsetBounce=new THREE.DirectionalLight('#ffa552',.76);
sunsetBounce.position.set(-.22,.17,.96);
sunsetBounce.visible=false;scene.add(sunsetBounce);
// Inferred low western sun for the park sunset composition.
const sunsetSky=new THREE.Mesh(new THREE.SphereGeometry(21000,48,24),new THREE.ShaderMaterial({
 side:THREE.BackSide,depthWrite:false,depthTest:false,uniforms:{settingSun:{value:new THREE.Vector3(...MOODS.sunset.pos)}},
 vertexShader:`varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec3 ray;uniform vec3 settingSun;void main(){
 vec3 d=normalize(ray);float a=distance(d,normalize(settingSun-cameraPosition));
 vec3 c=mix(vec3(.69,.169,.035),vec3(.42,.094,.035),smoothstep(.01,.32,d.y));
 c+=vec3(1.75,.23,.014)*exp(-a*9.)+vec3(3.2,1.1,.09)*exp(-a*45.)+vec3(7.,4.8,1.8)*(1.-smoothstep(.011,.013,a));
 gl_FragColor=vec4(c,1.);}`
}));
import {homeType,roomGrid,litHomes,lightLevel,homeLight,centralRetraction,roomDensityScale,roomDensity} from './home_lights.mjs?v=ridge-sunset1';
import {clouds} from './clouds.mjs?v=ridge-sunset3';

const sunDay=hakoneSunDay();
const skyDirection=new THREE.Vector3();
function aimSun(moodId,minutes=sunDay[moodId==='day'?'noon':moodId]){
 if(moodId!=='sunset' && Number.isFinite(minutes))skyDirection.fromArray(sunDay.direction(minutes));
 else skyDirection.fromArray(MOODS[moodId].pos).sub(new THREE.Vector3(0,650,0)).normalize();
 sun.position.copy(sun.target.position).addScaledVector(skyDirection,4800);
}
const cloudSky=clouds(renderer,scene,camera,sun,MOODS.sunset.pos);
const streetSky=new THREE.Mesh(sunsetSky.geometry,new THREE.ShaderMaterial({
 side:THREE.BackSide,depthWrite:false,vertexShader:sunsetSky.material.vertexShader,
 fragmentShader:`varying vec3 ray;
 float hash(vec2 p){return fract(sin(dot(p,vec2(37.2,95.7)))*4271.13);}
 float noise2(vec2 p){vec2 i=floor(p),u=smoothstep(0.,1.,fract(p));return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+1.),u.x),u.y);}
 void main(){vec3 d=normalize(ray);vec2 p=d.xz/(.25+max(0.,d.y))*4.;
 float f=0.,a=.5;for(int i=0;i<6;i++){f+=noise2(p)*a;p=p*2.04+5.;a*=.5;}
 vec3 sky=mix(vec3(.86,.91,.92),vec3(.26,.69,.85),smoothstep(.01,.29,d.y));
 gl_FragColor=vec4(mix(sky,vec3(.96,.96,.92),smoothstep(.49,.68,f)*.78),1.);}`
}));streetSky.renderOrder=-999;scene.add(streetSky);
sunsetSky.renderOrder=-1000;scene.add(sunsetSky);
const groundGrid=new THREE.GridHelper(2240,28,'#37474c','#7d8989');groundGrid.position.set(0,650.08,0);groundGrid.material.opacity=.06;groundGrid.material.transparent=true;groundGrid.visible=false;scene.add(groundGrid);
let dust;
let meta,dem,city,facadeNumbers=[],transition=null,liftMeshes=[],hatchMesh,hatchBatch=null,hatchMatrices=[],labelItems=[],liftBatch=null,solar=null,dawnRun=null;
const equipment=equipmentConsole(document.querySelector('#lift-panel'),([x,z,y,yaw=0],id,i,label)=>{
 const flying=id==='air'||id==='carrier';
 const h=y??groundAt(dem,x,z)+4,close=id==='naval'||id==='ridge',reach=id==='air'?32:id==='parked'?16:id==='fixedArray'?42:id==='parkRail'?22:id==='fixedMount'?75:close?27:128;
 const gatling=id==='gatling';
 const title=label+' '+(equipment.group[id].pins[i]?.[4]??String(i+1).padStart(2,'0'));
 const ridgeView=id==='fixedMount'||id==='fixedArray';
 const px=x+(gatling?Math.sin(yaw+.40)*23:id==='tower'?11:id==='parkRail'?-14:id==='naval'?Math.sin(yaw+.88)*15:reach*.6),pz=z+(gatling?Math.cos(yaw+.40)*23:id==='tower'?19:ridgeView?-reach:id==='naval'?Math.cos(yaw+.88)*15:reach);
 shot('mechanism',!flying,{p:[px,Math.max(h+(gatling?8:id==='tower'?83:id==='naval'?18:reach*.66),groundAt(dem,px,pz)+8),pz],t:[x,h,z],
  equipmentDetail:gatling||close||id==='parkRail'||flying||id==='parked',mm:id==='naval'?24:35,zh:title,en:title,n:['拖动环绕展件，滚轮可观察装甲和涂装。','Orbit or zoom to inspect the miniature finish.']});
});
const battlePanel=$('#equipment-console');
battlePanel.prepend($('#eva-go').parentElement,$('#eva-seek'));
const soundSettings=document.createElement('details');
soundSettings.className='battle-settings';
soundSettings.innerHTML='<summary data-zh="设置" data-en="Settings">设置</summary>';
soundSettings.append($('#lift-sound-enabled').closest('label'));battlePanel.append(soundSettings);
const angel=angelDisplay(scene,$('#equipment-console'),()=>meta?.towers,()=>state.evaRoute==='school');
let activePreview;
let filmTime=null,filmPaused=false;
const areaNumbers={hillside:'01',school:'03',park:'04',misato:'05',residential:'06',newcity:'07',watercity:'08',oldtown:'02'};
// Units count completed startup tasks. Transfer bytes describe only the main GLB.
const loadingSteps=[
 ['读取地形与街区数据','Reading terrain and districts',2],
 ['载入城市、车辆与角色模型','Loading city, traffic and character models',5],
 ['构建地貌与街区','Building terrain and districts',1],
 ['组装升降楼群','Assembling lift buildings',1],
 ['组装地面设施','Assembling surface facilities',1],
 ['合并场景网格','Batching scene geometry',1],
 ['配置材质、交通与机位','Preparing materials, traffic and cameras',1],
 ['绘制第一帧','Rendering first frame',1]
];
const loadingTotal=loadingSteps.reduce((sum,step)=>sum+step[2],0);
let loadingStep=0,completedUnits=0,stepUnits=0,transferBytes=0,transferTotal=0,loadError='';
function showLoading(){
 const zh=state.lang==='zh',step=loadingSteps[loadingStep];
 if(loadError){$('#load-msg').textContent=(zh?'加载失败，可刷新重试：':'Load failed, refresh to retry: ')+loadError;return;}
 const percent=Math.floor(100*(completedUnits+stepUnits)/loadingTotal);
 $('#load-bar').style.width=percent+'%';
 $('#load-progress').textContent=percent+'%';
 let message=step?step[zh?0:1]:(zh?'场景就绪':'Scene ready');
 if(step?.[2]>1)message+=' · '+stepUnits+'/'+step[2];
 if(loadingStep===1 && transferBytes){
  const mib=n=>(n/1048576).toFixed(1);
  message+=(zh?' · 主模型 ':' · City model ')+mib(transferBytes)+(transferTotal?' / '+mib(transferTotal):'')+' MiB';
 }
 $('#load-msg').textContent=message;
}
async function loadedTask(promise){
 const result=await promise;
 stepUnits++;showLoading();return result;
}
function finishLoadingStep(){
 completedUnits+=loadingSteps[loadingStep++][2];stepUnits=0;showLoading();
}
function paintLoading(){
 return new Promise(resolve=>document.hidden?setTimeout(resolve,0):requestAnimationFrame(()=>setTimeout(resolve,0)));
}
async function nextLoadingStep(){
 finishLoadingStep();await paintLoading();
}
const portal=window.SkylinePortal.init({city:'tokyo3',mount:'.hud-top',insertBefore:'.top-actions',introMount:'#intro',onEnterCity:enterCity,musicPos:'bottom-left',getCurrentTod:()=>state.tod,onLangChange:applyLang});
const player=document.getElementById('sp-music-player');
function fitCameraPanel(){
 if(!player)return;
 const panel=$('#camera-panel');
 const space=player.getBoundingClientRect().top-panel.getBoundingClientRect().top-14;
 panel.style.setProperty('--above-player',Math.max(0,space)+'px');
}
if(player)new ResizeObserver(fitCameraPanel).observe(player);
window.addEventListener('resize',fitCameraPanel);
fitCameraPanel();
if(innerWidth<1000)$('#sp-m-fold')?.click();
function applyLang(lang){
 state.lang=lang;document.documentElement.lang=lang==='zh'?'zh-CN':'en';document.title=lang==='zh'?'漫游计划 | 第三新东京市 · 箱根迎击要塞':'Wander Plan | Tokyo-III · Hakone Fortress City';
 document.querySelectorAll('[data-zh][data-en]').forEach(el=>el.textContent=el.dataset[lang].replace(/\\n/g,'\n'));
 const menu=$('#camera-select');
 menu.replaceChildren(...districtViews.map(id=>new Option(SHOTS[id][lang],id)));
 menu.value=state.preset;

 document.querySelectorAll('[data-shot]').forEach(b=>b.textContent=SHOTS[b.dataset.shot][lang]);
 document.querySelectorAll('[data-mood]').forEach(b=>b.textContent=MOODS[b.dataset.mood][lang]);
 showLoading();
 updateNote();updateLiftUI();labelItems.forEach(l=>l.el.textContent=l[lang]);
}
function updateNote(){
 const s=activePreview||SHOTS[state.preset],number=areaNumbers[state.preset]||(state.preset.startsWith('collector')?'07':null);
 $('#shot-note').textContent=s.n[state.lang==='zh'?0:1];
 const label=s[state.lang].replace(/^\d{2}\s*[·/]?\s*/,'');
 $('#scene-kicker').textContent=number?number+' / '+label:label;
 $('#camera-panel .panel-heading small').textContent=number?number+' / HAKONE':'HAKONE';
}
import {parkDrive} from './drive.mjs?v=043';
let drive,openingSweep;
function miniatureOpening(depot,windowView){
 const keys=[
  [0,[1216,765.2,114],[1242.5,750.3,81],65],
  [3.73,[1216,765.2,114],[1242.5,750.3,81],65],
  [3.93,[1173,778,220],[1244,756,93],45],
  [6,[1179.3,778.9,225.8],[1244.9,756,92.9],45.35],
  [9,[1260,783,212],[1301,747,41],33],
  [12,[1352,768,130],[1372,743,-35],36],
  [14,[1408,778,53],[1454,758,-55],34],
  [16,[1539,771,54],[1484,754,-33],43],
  [20,[1546,762,-4],[1504,747,-29],43],
  [24,[1652,768,74],[1623,739,-10],30],
  [29,[1754,800,-145],[410,719,50],32],
  [33,[1765,800,-176],[-80,717,-10],38],
  [35.4,[1768,797,-186],[-300,716,-20],40],
  [37,depot.p,depot.t,depot.mm],
  [41,depot.p,depot.t,depot.mm],
  [46,depot.tiers.p,depot.tiers.t,depot.tiers.mm],
  [49,depot.tiers.p,depot.tiers.t,depot.tiers.mm],
  [53,[1522,782,-304],[1493,775,-470],37],
  [59,[1528,786,-303],[1504,773,-478],32],
  [61,windowView.p,windowView.t,50],
  [72,[1518,772,-330],[1490,770,-467],51],
  [78,[1638,799,-351],[1535,767,-467],32],
  [80,[1276,825,-1086],[1324,764,-752],31],
  [83,[1128,841,-1208],[1196,778,-940],27],
  [85,[1030,829,-1255],[1124,784,-1052],30],
  [88,[1025,825,-1260],[1134,785,-1078],33]
 ];
 let start;
 return now=>{
  start??=now;
  const end=keys[keys.length-1][0];
  const fixed=qa.has('frame'),time=fixed?clamp(Number(qa.get('frame'))||0,0,end):Math.min(end,(now-start)/1000);
  const district=time>=82?'school':time>=50?'residential':'misato';
  if(district!==state.preset){
   activePreview=null;
   state.preset=district;
   showSelection(SHOTS[district].mm);
  }
  if(time>=35.4&&time<37.5&&depot.trainClose){
   const close=depot.trainClose;camera.position.fromArray(close.p);controls.target.fromArray(close.t);
   camera.fov=THREE.MathUtils.radToDeg(2*Math.atan(12/close.mm));camera.updateProjectionMatrix();return;
  }
  let j=1;while(j<keys.length-1&&time>keys[j][0])j++;
  const [a,b]=[keys[j-1],keys[j]],f=THREE.MathUtils.smoothstep(time,a[0],b[0]);
  const mix=(u,v)=>u.map((x,i)=>THREE.MathUtils.lerp(x,v[i],f));
  camera.position.fromArray(mix(a[1],b[1]));controls.target.fromArray(mix(a[2],b[2]));
  camera.fov=THREE.MathUtils.radToDeg(2*Math.atan(12/THREE.MathUtils.lerp(a[3],b[3],f)));camera.updateProjectionMatrix();
  if(!fixed&&time>=end)openingSweep=null;
 };
}
function shot(id,animate=true,preview=null){
 if(dawnRun)stopDawn();
 equipment.stopTracking();activePreview=preview;
 openingSweep=null;drive?.select(id);transition=null;
 if(id==='terrace'&&!qa.has('hill'))mood('sunset');
 controls.minDistance=preview?.equipmentDetail?8:['misatoPortal','northSouth','eastWest','boulevard','school','schoolStreet','schoolRoof','arrival','reiCorridor','reiDoor','terrace','uphill','downhill'].includes(id)?1.5:35;
 if(!controls.enabled)animate=false;
 if(['collector_base','collectorSunrise'].includes(id)&&!state.demo)mood('dawn');if(id==="evening")mood("sunset");if(id==="film")mood("day");
 const s=preview||SHOTS[id]||SHOTS.hillside;state.preset=id in SHOTS?id:'hillside';
 controls.maxPolarAngle=Math.PI*(["boulevard","oldstreet","school","schoolStreet"].includes(id)||id==='misato'&&preview&&qa.has('balconyView')?.63:.485);
 const p=new THREE.Vector3(...s.p),t=new THREE.Vector3(...s.t);
 if(id==='collector_detail' && state.tod==='sunset' && meta?.collectors?.length){
  const bearing=skyDirection.clone();bearing.y=0;bearing.normalize();
  const facing=meta.collectors.reduce((best,site)=>
   bearing.x*(site.pivot[0]-best.pivot[0])+bearing.z*(site.pivot[2]-best.pivot[2])>0?site:best);
  t.fromArray(facing.pivot).addScaledVector(bearing,-facing.orbit);t.y+=56*facing.scale;
  p.copy(t).addScaledVector(bearing,209);p.y+=12;
 }
 if(state.preset.startsWith('collector')&&dem){
  let height=p.y;for(let j=1;j<40;j++){const a=j/40,x=THREE.MathUtils.lerp(p.x,t.x,a),z=THREE.MathUtils.lerp(p.z,t.z,a);height=Math.max(height,(groundAt(dem,x,z)+18-a*t.y)/(1-a));}p.y=Math.min(2850,height);
 }
 sun.target.position.set(t.x,650,t.z);sun.position.copy(sun.target.position).addScaledVector(skyDirection,4800);
 // Preserve a horizontal view of the subject in portrait, instead of cropping a fixed vertical FOV.
 const mm=s.mm;const vf=THREE.MathUtils.radToDeg(2*Math.atan(24/(2*mm)));
 const portrait=innerWidth/innerHeight<.85;
 if(id==='school'&&!(preview&&(qa.has('ridge')||qa.has('commute')||qa.has('campus')))&&!portrait)camera.setViewOffset(innerWidth,innerHeight,0,innerHeight*.14,innerWidth,innerHeight);
 else camera.clearViewOffset();
 const fov=portrait?61:vf;
 if(portrait&&!areaNumbers[id]&&id!=='collectors')p.sub(t).multiplyScalar(1.22).add(t);
 if(animate&&!matchMedia('(prefers-reduced-motion: reduce)').matches)transition={start:performance.now(),p0:camera.position.clone(),t0:controls.target.clone(),f0:camera.fov,p1:p,t1:t,f1:fov};
 else{camera.position.copy(p);controls.target.copy(t);camera.fov=fov;camera.updateProjectionMatrix();controls.update();}
 showSelection(mm);
}
function selectLandmark(id){
 endFilm();shot(id);
}
function showSelection(mm){
 $('#camera-select').value=state.preset;document.querySelectorAll('[data-shot]').forEach(b=>b.classList.toggle('active',b.dataset.shot===state.preset));updateNote();
}
let signals;
function buildSignals(towers){
 // Seat the mid-height lights on the finished facades, including their setbacks.
 const tallest=towers.flatMap((tower,i)=>tower.buildings.map(building=>({building,i})))
  .sort((a,b)=>b.building.height-a.building.height).slice(0,2);
 const ray=new THREE.Raycaster();
 for(const {building:b,i} of tallest){
  const root=liftMeshes[i],level=b.height*2/3;
  const center=root.localToWorld(new THREE.Vector3(b.x,level,-b.y));
  for(const sx of [-1,1])for(const sz of [-1,1]){
   const origin=root.localToWorld(new THREE.Vector3(b.x+sx*b.w*.58,level,-b.y+sz*b.d*.58));
   const direction=center.clone().sub(origin);
   ray.far=direction.length();ray.set(origin,direction.normalize());
   const hit=ray.intersectObject(root,true)[0];
   if(!hit)continue;
   const mount=root.worldToLocal(hit.point.addScaledVector(direction,-.5));
   towers[i].beacons.push([mount.x,-mount.z,mount.y]);
  }
 }
 const lamps=towers.flatMap((t,i)=>(t.beacons||[]).map(([x,y,z])=>{
  const c=Math.cos(t.angle),s=Math.sin(t.angle);
  return {i,x:t.x+x*c-y*s,y:t.base+z,z:-t.y-x*s-y*c};
 }));
 const positions=new THREE.Float32BufferAttribute(new Float32Array(lamps.length*3),3);
 const geometry=new THREE.BufferGeometry().setAttribute('position',positions);
 const uniforms={clock:{value:0},night:{value:0},strength:{value:1},ratio:{value:1}};
 const material=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms,
 vertexShader:`uniform float strength,ratio,clock,night; varying float flash;
#include <common>
#include <logdepthbuf_pars_vertex>
 void main(){
 vec4 eye=modelViewMatrix*vec4(position,1.);
 float phase=clock*.48+floor(position.x/155.)*.17+floor(position.z/155.)*.11;
 flash=mix(1.,smoothstep(.12,.75,cos(6.283185*phase)),night);
 eye.z+=0.65;
 gl_Position=projectionMatrix*eye;
#include <logdepthbuf_vertex>
 gl_PointSize=ratio*clamp(7.+strength*8.+3100./max(60.,-eye.z),7.,40.);
 }`,
 fragmentShader:`varying float flash;uniform float strength;
#include <logdepthbuf_pars_fragment>
 void main(){
#include <logdepthbuf_fragment>
 float r=length(gl_PointCoord-0.5)*2.;
 float core=1.-smoothstep(.09,.24,r);
 vec3 color=mix(vec3(1.,.07,.04),vec3(1.,.82,.58),strength*(1.-smoothstep(.02,.14,r)));
 gl_FragColor=vec4(color,flash*min(1.,core+strength*.7*exp(-5.*r*r)));
 }`});
 const points=new THREE.Points(geometry,material);
 points.frustumCulled=false;scene.add(points);
 const beaconMaterials=new Set();
 let lastDaylight;
 return {count:lamps.length,update(){
  const daylight=state.tod==='day';
  if(daylight!==lastDaylight){
   if(lastDaylight===undefined)scene.traverse(object=>{
    const material=object.material;
    if(material && ['Red beacon','Red obstruction lights'].includes(material.name))beaconMaterials.add(material);
   });
   for(const material of beaconMaterials)material.visible=!daylight;
   points.visible=!daylight;
   lastDaylight=daylight;
  }
  if(daylight){this.above=0;return;}
  let n=0;
  for(const b of lamps){
   const y=b.y+liftBatch.offsets[b.i];
   if(y>650.5)positions.setXYZ(n++,b.x,y,b.z);
  }
  positions.needsUpdate=true;geometry.setDrawRange(0,n);this.above=n;
  uniforms.ratio.value=renderer.getPixelRatio();
  uniforms.clock.value=performance.now()/1000%2500;
  uniforms.night.value=state.tod==='sunset'||state.tod==='midnight'||state.tod==='night'||state.tod==='blue'?1:0;
  uniforms.strength.value=THREE.MathUtils.clamp((2.2-hemi.intensity)/1.1,.08,1);
 }};
}
function mood(id){cloudSky.blend=null;stopDawn();const m=MOODS[id]||MOODS.day;state.tod=id in MOODS?id:'day';scene.background=new THREE.Color(m.sky);scene.fog=new THREE.Fog(m.sky,5000,m.fog);sun.color.set(m.sun);sun.intensity=m.power;aimSun(state.tod);hemi.intensity=m.hemi;renderer.toneMappingExposure=m.exp;document.querySelectorAll('[data-mood]').forEach(b=>b.classList.toggle('active',b.dataset.mood===state.tod));solar?.update(id==='midnight'?'night':state.tod,m.sky);}
function updateLiftUI(){
 equipment.sync(state.p,state.goal,state.demo,state.lang);
 angel.sync(state.ready||state.p===1,state.lang);
 const count=$('#central-count');if(count)count.textContent=meta?(state.lang==='zh'?`${meta.towers.length}地块 · ${meta.centralBuildingCount||16}栋`:`${meta.towers.length} BLOCKS · ${meta.centralBuildingCount||16} BLDGS`):'16 / LIFT BLOCKS';
 $('#lift-panel').classList.toggle('retract-alert',state.goal===1||state.p>0);
 const p=state.p;$('#lift-value').textContent=Math.round(p*100)+'%';$('#lift-seek').value=Math.round(p*1000);
 let zh,en;if(state.demo){zh=state.demoPaused?'演示暂停':'日出展开演示';en=state.demoPaused?'Demo paused':'Sunrise deployment';}else if(p===0){zh='日常状态';en='City deployed';}else if(p===1){zh='战斗状态';en='City retracted';}else if(state.goal===null){zh='动作暂停';en='Motion paused';}else if(state.goal===0){zh=p>.824?'装甲开启':'都市展开';en=p>.824?'Armor opening':'City deploying';}else{zh=p<.08?'居民疏散':p<.824?'楼体收纳':'装甲闭合';en=p<.08?'Standby':p<.824?'Buildings descending':'Armor sealing';}
 if(p>0&&p<.08&&state.goal!==null)zh=state.goal===1?'居民进入地下避难所':'街道恢复通行';
 if(p===1&&!state.demo&&state.perimeter<1){
  zh=state.goal===0?'设施收回':state.goal===null?'设施暂停':state.perimeter<.43?'吊架展开': '塔列展开';
  en=state.goal===0?'Retracting':state.goal===null?'Paused':'Deploying perimeter';
 }
 $('#status').textContent=state.lang==='zh'?zh:en;$('#status-led').classList.toggle('moving',state.goal!==null||state.demo);$('#btn-pause').textContent=state.goal===null?(state.lang==='zh'?'继续':'Resume'):(state.lang==='zh'?'暂停':'Pause');
 $('#btn-dawn').textContent=state.demo?(state.lang==='zh'?'停止演示':'Stop demo'):(state.lang==='zh'?'日出 · 都市展开演示':'Sunrise · City deployment');
 if(filmTime!==null)$('#btn-pause').textContent=filmPaused?(state.lang==='zh'?'继续':'Resume'):(state.lang==='zh'?'暂停':'Pause');
 if(state.demo)$('#btn-pause').textContent=state.demoPaused?(state.lang==='zh'?'继续':'Resume'):(state.lang==='zh'?'暂停':'Pause');
 const note=$('#lift-panel .status-line + p');
 if(note)note.textContent=p===1?(state.lang==='zh'?'中央区及第一至第七管区收容完毕。':'Central area and districts 1–7 secured.'):(state.lang==='zh'?note.dataset.zh:note.dataset.en);
 const phase=p<.08?0:p<.824?1:2;$('#phase-list').querySelectorAll('li').forEach((el,i)=>el.classList.toggle('active',i===phase&&p>0));
}
function setLift(p,progressForDistrict){
 state.p=clamp(p);
 if(state.p<1||state.demo)state.perimeter=0;
 else if(state.goal===null&&state.perimeter<1)state.goal=1;
 updatePerimeter?.(state.perimeter);civilians.visible=state.p<.068;
 liftMeshes.forEach((m,i)=>{const t=meta.towers[i],s=liftSample(progressForDistrict?.(t)??state.p,i,meta.towers.length,t.height);m.position.y=t.base+s.offset;if(facadeNumbers[i])facadeNumbers[i].position.y=m.position.y;if(liftBatch)liftBatch.offsets[i]=s.offset;});
 if(hatchBatch)hatchMatrices.forEach((g,i)=>{const t=meta.towers[g.index],sample=liftSample(progressForDistrict?.(t)??state.p,g.index,meta.towers.length,t.height);hatchBatch.offsets[i]=sample.doorOpen;if(g.side===1)dust?.motion(g.index,sample.doorOpen,g.width);});
 updateLiftUI();
}
function label(p,zh,en,view){const el=document.createElement('button');el.className='landmark';el.textContent=state.lang==='zh'?zh:en;el.onclick=()=>shot(view);$('#landmark-layer').append(el);labelItems.push({p:new THREE.Vector3(...p),zh,en,el});}
for(const id of districtViews){const s=SHOTS[id],b=document.createElement('button');b.dataset.shot=id;b.textContent=s[state.lang];b.onclick=()=>selectLandmark(id);$('#shot-grid').append(b);}
for(const [id,m] of Object.entries(MOODS)){const b=document.createElement('button');b.dataset.mood=id;b.textContent=m[state.lang];b.onclick=()=>mood(id);$('#mood-grid').append(b);}
let dawnStreet;
function sequenceCamera(active){
 const panel=$('#camera-panel');
 panel.inert=active;
 controls.enabled=!active;
 lens.reset();
 if(active){
  transition=null;openingSweep=null;
  camera.clearViewOffset();
 }
 lens.frame(1);
}
function stopDawn(completed=false){if(dawnRun){leaveShow(completed);civilians.visible=state.p<.068;updateTransit?.leaveWindow();sequenceCamera(false);}dawnStreet?.hide();silhouetteGrade.enabled=false;dawnRun=null;state.demo=false;state.demoPaused=false;$('#btn-dawn')?.classList.remove('active');}
const dawnLiftTimes={B:[37,58],D:[16.4,55],F:[39,58],H:[15,55]};
const facadeCut=67.17,dawnEnd=facadeCut+7.5;
const morningCuts=[
 [0,'cityWide',44],[7,'towerSilhouette',34],[15,'collector_detail',74],[19,'mirrorRow',48],[23,'collector_base',52],
 [27,'worksFacades',45],[31,'metroWindow',29],[41,'riseWide',44],[49,'shoppingStreetRise',63],
 [55,'planeClose',34],[60,'planeDeparture',43],[facadeCut,'sunlitFacades',58]
];
function morningCamera(t){
 const i=morningCuts.findLastIndex(c=>c[0]<=t),[start,id,mm]=morningCuts[Math.max(0,i)];
 const fraction=THREE.MathUtils.clamp((t-start)/((morningCuts[i+1]?.[0]??dawnEnd)-start),0,1);
 const s=SHOTS[id]??SHOTS.boulevard,p=new THREE.Vector3(...s.p),target=new THREE.Vector3(...s.t);
 dawnStreet.hide();
 if(id!=='metroWindow')updateTransit.leaveWindow();
 if(id==='cityWide'){p.set(810,949,1340);target.set(-100,952,-80);
 }else if(id==='sunlitFacades'){
  // Slide across the sun-facing crowns, easing into a final one-second hold.
  const drift=THREE.MathUtils.smoothstep(t-start,0,6.5);
  p.set(650-15*drift,960+drift,340+19*drift);
  target.set(-60-3*drift,916,-150+4*drift);
 }else if(id==='mirrorRow'){
  const center=meta.collectors.reduce((v,c)=>v.add(new THREE.Vector3(...c.pivot)),new THREE.Vector3()).divideScalar(meta.collectors.length);
  target.copy(center);target.y+=18;
  const toward=new THREE.Vector3(skyDirection.x,0,skyDirection.z).normalize();
  p.copy(target).addScaledVector(toward,690).addScaledVector(new THREE.Vector3(-toward.z,0,toward.x),220+10*fraction);
  p.y+=12;
 }else if(id==='lakeshore'){p.set(-1960+fraction*11,743,2800);target.set(-1870,780,2450);
 }else if(id==='metroWindow'){
  updateTransit.windowPosition(t-start,p);
  target.set(-100,785+20*fraction,-30);
 }else if(id==='riseWide'){
  p.set(810,918,1340);target.set(-100,812,-80);
 }else if(id==='planeClose'||id==='planeDeparture'){
  dawnStreet.flyby(p,target,t-55,id==='planeDeparture');
 }else if(id==='crossingSignal'||id==='overflight'){
  dawnStreet.frame(p,target,id==='overflight',fraction);
 }else if(id==='towerSilhouette'){
  const district=meta.towers.find(t=>t.label==='E'),tower=district.buildings.find(b=>b.id==='E1');
  const rim=new THREE.Vector3().fromArray(sunDay.direction(sunDay.rise+32));
  const heading=rim.clone();heading.y=0;heading.normalize();
  const right=new THREE.Vector3(-heading.z,0,heading.x);
  target.set(tower.x,0,-tower.y).applyAxisAngle(new THREE.Vector3(0,1,0),district.angle);
  target.x+=district.x;target.z-=district.y;
  target.y=liftMeshes[meta.towers.indexOf(district)].position.y+tower.height-77;
  const distance=295,halfWidth=(Math.abs(right.x*Math.cos(district.angle)-right.z*Math.sin(district.angle))*tower.w+
   Math.abs(right.x*Math.sin(district.angle)+right.z*Math.cos(district.angle))*tower.d)/2;
  p.copy(target).addScaledVector(heading,-distance).addScaledVector(right,-halfWidth+8.1+2*fraction);
  p.y-=distance*(rim.y/Math.hypot(rim.x,rim.z)+.067);
 }else if(id==='worksFacades'){
  p.set(967-5*fraction,groundAt(dem,967,1010)+46,1010);
  target.set(729,groundAt(dem,729,700)+47,700);
 }else if(id==='shoppingStreetRise'){
  // Look past the shopping street utility lines toward the retractable skyline.
  p.set(-364,655,1031);target.set(-196,864,-20);
 }else if(id==='halfTower'){
  const angle=31.3*Math.PI/180,along=420-fraction*22;
  const road=(x,y,z)=>new THREE.Vector3(-100+x*Math.cos(angle)+z*Math.sin(angle),650+y,-80-x*Math.sin(angle)+z*Math.cos(angle));
  p.copy(road(149.8,1.72,along));
  const tower=meta.towers[5],lift=liftSample(state.p,5,meta.towers.length,tower.height);
  target.copy(road(55,Math.max(18,(tower.height+lift.offset)*.42),330));
 }else if(id==='trafficBridge'){
  p.set(-100,650,-80);const world=(u,h,v)=>new THREE.Vector3(u,h,v).applyAxisAngle(new THREE.Vector3(0,1,0),31.3*Math.PI/180).add(p);
  target.copy(world(152,1,325-17*fraction));const eye=world(149+3*fraction,8.3,348);p.copy(eye);
 }else if(id==='crosswalk'){
  p.fromArray(SHOTS.boulevard.p);p.y-=2.9;target.copy(p).add(new THREE.Vector3(-5,-.55,-8));
 }
 if(!['metroWindow','planeClose','planeDeparture','shopWalk','shoppingStreetRise','halfTower','crosswalk','trafficBridge','horizon','towerSilhouette','crossingSignal','overflight','stationSwitch','stationTrains','lakeshore'].includes(id)){
  const fixed=constrainCamera(p.toArray(),target.toArray(),dem,id==='oldtown'||id==='oldtownMap');
  p.fromArray(fixed.position);target.fromArray(fixed.target);
 }
 if(!['sunlitFacades','shoppingStreetRise','halfTower','metroWindow','planeClose','planeDeparture'].includes(id))p.lerp(target,.035*fraction);
 if(id!=='metroWindow')p.y=Math.max(p.y,groundAt(dem,p.x,p.z)+1.55);
 camera.position.copy(p);controls.target.copy(target);camera.lookAt(target);
 camera.fov=THREE.MathUtils.radToDeg(2*Math.atan(12/mm));camera.updateProjectionMatrix();
}
function applyDawn(elapsed){
 const pre=elapsed<7,silhouette=elapsed>=7&&elapsed<15;
 const rise=THREE.MathUtils.smoothstep(elapsed,7,15);
 const twilight=elapsed>=27;
 const morningLight=THREE.MathUtils.smoothstep(elapsed,facadeCut,facadeCut+5.5);
 const violet=1-THREE.MathUtils.smoothstep(elapsed,19,27);
 const seconds=pre?elapsed*.65:silhouette?5+rise*7:Math.min(32,12+(elapsed-15)*.45);
 const sample=dawnSample(seconds),a=MOODS[sample.from],b=MOODS[sample.to],f=sample.blend;
 cloudSky.blend=pre?['night','blue',.32]:silhouette?['violetRim','violetRim',0]:twilight?['violetRim','rimDawn',.48+.17*THREE.MathUtils.smoothstep(elapsed,27,67.17)]:['violetRim','rimDawn',1-violet*.52];
 const sky=new THREE.Color(a.sky).lerp(new THREE.Color(b.sky),f);
 scene.background.copy(sky);scene.fog.color.copy(pre?new THREE.Color('#6673ac'):sky);
 scene.fog.far=pre?2900:THREE.MathUtils.lerp(a.fog,b.fog,f);
 sun.color.copy(new THREE.Color(a.sun).lerp(new THREE.Color(b.sun),f));
 sun.intensity=pre?.12:silhouette?.55+1.1*rise:THREE.MathUtils.lerp(a.power,b.power,f);
 hemi.intensity=pre?.46:silhouette?.19:THREE.MathUtils.lerp(a.hemi,b.hemi,f);
 renderer.toneMappingExposure=pre?.78:silhouette?.82:THREE.MathUtils.lerp(a.exp,b.exp,f);
 if(twilight){sun.color.set('#ffc9ab');sun.intensity=1.7;hemi.intensity=1.1;renderer.toneMappingExposure=.90;scene.fog.color.set('#9893ad');scene.fog.near=400;scene.fog.far=6500;}else scene.fog.near=5000;
 if(elapsed>=facadeCut){
  sun.color.set('#ffcfaa');sun.intensity+=1.0*morningLight;
  hemi.intensity+=.23*morningLight;renderer.toneMappingExposure+=.045*morningLight;
 }
 if(silhouette)sun.color.set('#f4c3db');
 sun.target.position.set(controls.target.x,650,controls.target.z);
 const minutes=pre?Math.min(330+elapsed, sunDay.rise-12):silhouette?sunDay.rise-2+34*rise:Math.max(sunDay.rise+32,sunDay.minutesAt(seconds));
 aimSun('dawn',minutes);
 state.tod=pre?'blue':twilight?'dawn':sample.complete?'day':'dawn';state.goal=null;
 // Fully store the four dawn blocks. Reversing the normal lift cycle
 // opens each armor hatch before its buildings reach street level.
 const depth=t=>{
  const times=dawnLiftTimes[t.label];
  return times?1-clamp((elapsed-times[0])/(times[1]-times[0])):0;
 };
 setLift(meta.towers.reduce((sum,t)=>sum+depth(t),0)/meta.towers.length,depth);
 solar?.update(pre?'night':'dawn',sky.getStyle(),true,elapsed<15?seconds:Math.min(32,12+(elapsed-15)*1.1));
 silhouetteGrade.uniforms.preDawn.value=pre?1:0;
 silhouetteGrade.uniforms.riseGain.value=silhouette?rise*1.9:0;
 silhouetteGrade.uniforms.strength.value=twilight?.24*(1-morningLight):Math.max(.24,violet);
 document.querySelectorAll('[data-mood]').forEach(el=>el.classList.toggle('active',el.dataset.mood===state.tod));
 morningCamera(elapsed);
 const flyby=elapsed>=55&&elapsed<facadeCut;
 silhouetteGrade.uniforms.wakeClock.value=flyby?elapsed-55:-1;
 if(flyby){
  silhouetteGrade.uniforms.wakeAspect.value=camera.aspect;
  dawnStreet.projectExhaust(camera,silhouetteGrade.uniforms.exhaust.value);
 }
 if(elapsed>=49&&elapsed<55)civilians.visible=false;
 silhouetteGrade.enabled=true;
 if(elapsed>=31&&elapsed<55)lens.focusFilm(camera.position.distanceTo(controls.target),.12,40);
 else if(elapsed>=55&&lens.depthEnabled)lens.reset();
 if(silhouette){
  camera.updateMatrixWorld();
  const disc=camera.position.clone().addScaledVector(skyDirection,10000).project(camera);
  silhouetteGrade.uniforms.sunUV.value.set(disc.x*.5+.5,disc.y*.5+.5);
 }
 return {...sample,complete:elapsed>=dawnEnd};
}
function resetSequenceScene(){
 dust?.reset();
 endFilm();stopDawn();liftSound.stop();
 angel.reset();equipment.resetSequence();
 state.goal=null;state.evaGoal=null;state.evaRoute='central';setEva(0);setLift(0);
 state.speed=1;$('#btn-speed').textContent='1×';
 solar?.setRays(false);$('#btn-rays').classList.remove('active');$('#btn-rays').setAttribute('aria-pressed','false');
}
function startDawn(){state.demo=true;state.demoPaused=false;shot('collectorSunrise',false);dawnRun={elapsed:0};sequenceCamera(true);$('#btn-dawn').classList.add('active');applyDawn(0);};
$('#btn-rays').onclick=()=>{const on=$('#btn-rays').getAttribute('aria-pressed')!=='true';$('#btn-rays').setAttribute('aria-pressed',String(on));$('#btn-rays').classList.toggle('active',on);solar?.setRays(on);};
for(const button of document.querySelectorAll('[data-camera-step]'))button.onclick=()=>{
 const ids=districtViews, i=ids.indexOf($('#camera-select').value);
 selectLandmark(ids[(Math.max(0,i)+Number(button.dataset.cameraStep)+ids.length)%ids.length]);
};
$('#camera-select').onchange=e=>selectLandmark(e.target.value);
const liftSound=retractionSound();
function startLiftSound(){
 if($('#lift-sound-enabled').checked && state.p<1)liftSound.start();
}
$('#lift-sound-enabled').onchange=e=>{
 if(e.target.checked && state.goal===1)startLiftSound();else liftSound.stop();
};
const faceFill=new THREE.PointLight(0xb4cfee,0,65,2);
scene.add(faceFill);

const filmFace=new THREE.Vector3(),filmSubject=new THREE.Vector3();
const filmButton=$('#btn-midnight-film');
const moonCanvas=document.createElement('canvas');moonCanvas.width=moonCanvas.height=256;
const moonPen=moonCanvas.getContext('2d'),halo=moonPen.createRadialGradient(128,128,40,128,128,128);
halo.addColorStop(0,'#adbfd766');halo.addColorStop(.45,'#9db6df19');halo.addColorStop(1,'#99baff00');
moonPen.fillStyle=halo;moonPen.fillRect(0,0,256,256);
moonPen.fillStyle='#d8e3ee';moonPen.beginPath();moonPen.arc(128,128,41,0,Math.PI*2);moonPen.fill();
for(const [x,y,r] of [[115,116,10],[125,123,7],[137,147,8],[145,114,5]]){
 moonPen.fillStyle='#a3b0be55';moonPen.beginPath();moonPen.arc(x,y,r,0,Math.PI*2);moonPen.fill();
}
const moon=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(moonCanvas),transparent:true,depthWrite:false,fog:false,toneMapped:false}));
moon.scale.setScalar(950);moon.visible=false;scene.add(moon);
function endFilm(completed=false){
 if(filmTime===null)return;
 leaveShow(completed);updateTransit.leaveWindow();
 sequenceCamera(false);
 setEva(state.eva);faceFill.intensity=0;filmTime=null;filmPaused=false;filmButton.setAttribute('aria-pressed','false');
 liftSound.stop();state.goal=state.p===1&&state.perimeter<1?1:null;state.evaGoal=null;updateLiftUI();
}
function startInvasion(){
 shot('mechanism',false);mood('midnight');
 angel.startFilm();filmTime=0;filmPaused=false;sequenceCamera(true);filmButton.setAttribute('aria-pressed','true');
 if($('#lift-sound-enabled').checked)liftSound.start();
};
const showLoad=$('#show-load'), showStatus=showLoad.querySelector('span'), showCancel=showLoad.querySelector('button');
let showSession=null;
function leaveShow(completed=false){
 const session=showSession;
 if(!session)return;
 showSession=null;session.controller.abort();showLoad.hidden=true;
 document.body.classList.remove('show-with-music');
 if(!completed)portal.music.restoreShowTrack();
 document.body.classList.toggle('clean-ui',session.wasClean);
}
function cancelShow(){
 if(filmTime!==null)endFilm();
 else if(dawnRun){stopDawn();updateLiftUI();}
 else leaveShow();
}
showCancel.onclick=cancelShow;
async function enterShow(kind){
 if(!state.ready)return;
 if(showSession?.kind===kind){cancelShow();return;}
 cancelShow();resetSequenceScene();
 const session={kind,controller:new AbortController(),wasClean:document.body.classList.contains('clean-ui')};
 showSession=session;
 portal.music.startShowTrack(kind);
 const zh=state.lang==='zh';
 showStatus.textContent=kind==='invasion'?(zh?'正在准备使徒入侵演出…':'Preparing the Angel sequence…'):(zh?'正在准备日出演出…':'Preparing the sunrise sequence…');
 showCancel.textContent=zh?'取消':'Cancel';
 showLoad.classList.remove('failed');showLoad.hidden=false;
 document.body.classList.add('clean-ui');
 try{
  await paintLoading();
  if(showSession!==session)return;
  if(kind==='invasion')await angel.preload();
  if(showSession!==session)return;
  if(kind==='invasion'){startInvasion();filmFrame(0);}else startDawn();
  // Keep the overlay through the first composed frame, including shader compilation.
  await paintLoading();
  if(showSession===session){showLoad.hidden=true;document.body.classList.add('show-with-music');}
 }catch(error){
  if(showSession!==session)return;
  console.error(error);showLoad.classList.add('failed');
  showStatus.textContent=zh?'演出加载失败，请返回后重试。':'Could not load the sequence. Go back to retry.';
  showCancel.textContent=zh?'返回':'Back';
 }
}
filmButton.onclick=()=>enterShow('invasion');
$('#btn-dawn').onclick=()=>enterShow('sunrise');
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&showSession)cancelShow();});
document.addEventListener('click',e=>{
 const control=e.target.closest('button,select');
 if(filmTime!==null&&control&&control!==filmButton&&!control.matches('#btn-pause,#btn-hide,#btn-restore-ui,#mobile-hide,#battle-open,#battle-close'))endFilm();
},true);
document.addEventListener('input',e=>{if(filmTime!==null&&e.target.matches('select,input'))endFilm();},true);
document.addEventListener('keydown',e=>{if(e.key==='Escape')endFilm();});
const fp=new THREE.Vector3(),ft=new THREE.Vector3();
const arrivalFraction=(()=>{
 let lo=0,hi=1;
 for(let i=0;i<24;i++){const mid=(lo+hi)/2;if(.02+.98*stagedRise(mid)<.735)lo=mid;else hi=mid;}
 return hi;
})();
function filmFrame(dt){
 filmTime+=dt;
 const openingEnd=4,windowEnd=9+3/24;
 const extraWindowTime=2;
 // Stretch the building motion inside the carriage, then shift all later cuts together.
 const windowFraction=clamp((filmTime-openingEnd)/(windowEnd-openingEnd+extraWindowTime));
 const showTime=filmTime-extraWindowTime*windowFraction;
 const closeStart=9+15*(.933-.24)/.76;
 const extra=5;
 const clock=showTime<closeStart?showTime:showTime<24+extra?
  closeStart+(showTime-closeStart)*(24-closeStart)/(24+extra-closeStart):showTime-extra;
 const deployment=clock-24;
 const emerging=clock-Math.min(16,Math.max(0,deployment));
 // Play the ten-second elevator choreography over 24 seconds, keeping
 // the moving camera and its close-ups on the same clock as the platform.
 const extraRiseTime=14;
 const t=emerging-extraRiseTime*clamp((emerging-25.7)/(10+extraRiseTime));
 const arrivalAge=(emerging-25.7)-24*arrivalFraction;
 const portraitSeconds=3.2,reverseSeconds=2.1;
 const finaleTime=arrivalAge-portraitSeconds-reverseSeconds;
 const site=meta.evaSites.find(s=>s.id==='C'),cos=Math.cos(site.angle),sin=Math.sin(site.angle);
 const local=(v,x,y,z)=>v.set(site.x+x*cos+z*sin,site.y+y,site.z-x*sin+z*cos);
 let mm=32;
 if(t>=windowEnd)updateTransit.leaveWindow();
 if(t<24){
  const previous=state.p;
  // Hold the skyline for the push-in. Retraction starts at the train cut.
  const wideProgress=.24+.76*7/15;
  const p=t<openingEnd?0:
   t<windowEnd?.42*(t-openingEnd)/(windowEnd-openingEnd):
   t<16?THREE.MathUtils.lerp(.42,wideProgress,(t-windowEnd)/(16-windowEnd)):.24+.76*(t-9)/15;
  state.goal=t<openingEnd?null:1;setLift(p);liftSound.step(previous,p);
  if(t<openingEnd){
   const travel=THREE.MathUtils.smoothstep(t,0,openingEnd);
   fp.set(1260-105*travel,1120-12*travel,300-18*travel);
   ft.set(10,859-9*travel,-170);
   mm=52;lens.focusFilm(fp.distanceTo(ft));
  }else if(t<windowEnd){
   const windowTime=filmTime-openingEnd;
   updateTransit.windowPosition(windowTime,fp);
   ft.set(-100,789-35*p,-30);mm=29;
   // Pull focus in diopters from the window surround to the central skyline.
   const pull=THREE.MathUtils.smoothstep(windowTime,.35,1.85);
   lens.focusFilm(1/THREE.MathUtils.lerp(1/2.25,1/fp.distanceTo(ft),pull),1);
  }else if(t<16){
   if(lens.depthEnabled)lens.reset();
   fp.set(475,744,735);ft.set(-170,790-65*p,-105);mm=44;
  }else{
   fp.set(410,738,755);ft.set(-110,705-40*p,-80);mm=35;
  }
 }else{
  if(state.p<1){liftSound.step(state.p,1);state.goal=1;setLift(1);}
  if(deployment<16){
   state.perimeter=clamp(deployment/16);updatePerimeter(state.perimeter);
   updatePerimeter.deploymentShot(deployment,fp,ft);
   mm=deployment<5?30:deployment<13?43:38;
   faceFill.position.copy(fp);faceFill.position.y+=7;faceFill.intensity=deployment<5?5400:2100;
   lens.focusFilm(fp.distanceTo(ft));
  }else{
  if(state.perimeter<1){state.perimeter=1;updatePerimeter(1);}
  // Hold on the lit, closed NERV hatch before the leaves start to travel.
  const progress=.02+.98*stagedRise(t,25.7,35.7);
  // stagePose finishes the deck stroke at .735. Measure the following beat
  // in playback seconds, independent of the stretched choreography clock.
  if(arrivalAge>=0&&arrivalAge<dt&&$('#lift-sound-enabled').checked)liftSound.lock();
  setEva(progress,arrivalAge);
  // Complete the elevator move and Unit-01 portrait before the reverse close-up.
  if(arrivalAge>=portraitSeconds&&finaleTime<0){
   const subject=angel.subject(filmSubject);
   const yaw=Math.atan2(site.x-subject.x,site.z-subject.z)-.29;
   const beat=THREE.MathUtils.smootherstep(arrivalAge,portraitSeconds,portraitSeconds+reverseSeconds);
   const distance=54-1.2*beat;
   fp.set(subject.x+Math.sin(yaw)*distance,subject.y-24,subject.z+Math.cos(yaw)*distance);
   ft.copy(subject);ft.y+=18+.8*beat;
   mm=43;
   lens.focusFilm(fp.distanceTo(ft));
   faceFill.position.copy(fp);faceFill.position.y+=15;faceFill.intensity=2600;
  }else if(finaleTime<0){
   const lower=THREE.MathUtils.smoothstep(t,26.6,31.7);
   const portraitShot=arrivalAge>=0;
   local(fp,10-3*lower,77-70*lower,50-9*lower);
   local(ft,0,0,-1-7*lower);
   stageUnitPosition(false,filmFace);
   filmFace.x+=sin*2.3;filmFace.y+=46.1;filmFace.z+=cos*2.3;
   const emerges=THREE.MathUtils.smoothstep(filmFace.y-site.y,-1,7);
   filmFace.y=Math.max(site.y,filmFace.y);
   ft.lerp(filmFace,emerges);
   if(portraitShot){
    local(fp,-15,26,27);
    ft.y=Math.max(site.y+1,filmFace.y-4);
   }
   // Shoulder-camera drift follows playback time so a paused shot stays still.
   if(portraitShot&&!reduceOpeningMotion.matches){
    const weight=1-THREE.MathUtils.smoothstep(arrivalAge,portraitSeconds-.35,portraitSeconds);
    const dx=ft.x-fp.x,dz=ft.z-fp.z,span=Math.hypot(dx,dz);
    const distance=fp.distanceTo(ft),sec=filmTime;
    const sway=weight*distance*(.0048*Math.sin(2.3*sec)+.0023*Math.sin(4.1*sec+.8));
    const breath=.0036*Math.sin(1.9*sec+.6)+.0016*Math.sin(4.7*sec);
    const settle=arrivalAge>=0?.009*Math.exp(-5*arrivalAge)*Math.sin(15*arrivalAge):0;
    ft.x-=sway*dz/span;ft.z+=sway*dx/span;
    ft.y+=weight*distance*(breath-settle);
   }
   mm=portraitShot?43:32-6*lower;
   lens.focusFilm(fp.distanceTo(ft));
   const portrait=THREE.MathUtils.smoothstep(arrivalAge,.15,1.5);
   local(faceFill.position,-7,3+41*portrait,9);
   faceFill.intensity=emerges*(420+3100*(1-portrait));
  }else{
   faceFill.intensity=0;
   const pan=THREE.MathUtils.smoothstep(finaleTime,.5,7.5);
   const subject=angel.subject(filmSubject);
   const base=stageUnitPosition(false,filmFace)||local(filmFace,0,0,-11.7);
   const dx=subject.x-base.x,dz=subject.z-base.z,length=Math.hypot(dx,dz);
   const ux=dx/length,uz=dz/length;
   const side=20+10*pan;
   fp.set(base.x-ux*65+uz*side,base.y+32,base.z-uz*65-ux*side);
   ft.set(base.x,base.y+35,base.z).lerp(subject,.10+.90*pan);
   mm=32+6*pan;
   const axis=ft.clone().sub(fp).normalize();
   const focus=subject.clone().sub(fp).dot(axis);
   lens.focusFilm(THREE.MathUtils.lerp(90,focus,THREE.MathUtils.smoothstep(finaleTime,1,5)));
  }
 }
 }
 camera.fov=THREE.MathUtils.radToDeg(2*Math.atan(12/mm));camera.updateProjectionMatrix();
 camera.position.copy(fp);controls.target.copy(ft);camera.lookAt(ft);
 if(finaleTime>=11)endFilm(true);
}
// Both city commands share the same view beyond the terrace railing.
const parkLiftView={...SHOTS.park,p:[1430,1280,610],t:[-50,786,-55],mm:34};
function commandCity(retract){
 endFilm();stopDawn();
 if(retract)startLiftSound();else liftSound.stop();
 lens.reset();shot('park',false,parkLiftView);mood(retract?'sunset':'day');
 state.goal=retract?1:0;updateLiftUI();
}
$('#btn-store').onclick=()=>commandCity(true);
$('#btn-deploy').onclick=()=>commandCity(false);

let previousGoal=1;$('#btn-pause').onclick=()=>{if(filmTime!==null){filmPaused=!filmPaused;if(filmPaused)portal.music.pause();else portal.music.play();if(filmPaused)liftSound.stop();else if(state.p<1)startLiftSound();updateLiftUI();return;}if(state.demo){state.demoPaused=!state.demoPaused;if(state.demoPaused)portal.music.pause();else portal.music.play();updateLiftUI();return;}if(state.goal===null){state.goal=previousGoal;if(state.goal===1)startLiftSound();}else{liftSound.stop();previousGoal=state.goal;state.goal=null;}updateLiftUI();};
$('#lift-seek').oninput=e=>{liftSound.stop();stopDawn();state.goal=null;setLift(Number(e.target.value)/1000);};
function setEva(p,arrivalAge=-1){
 state.eva=clamp(p);updateStage?.(state.evaRoute==='school'?0:state.eva,arrivalAge);updateSlope?.(state.evaRoute==='school'?state.eva:0);$('#eva-seek').value=Math.round(state.eva*1000);
}
$('#eva-seek').oninput=e=>{state.evaGoal=null;state.evaRoute=['school','schoolRoof','schoolLaunch'].includes(state.preset)?'school':'central';setEva(+e.target.value/1000)};
$('#eva-go').onclick=()=>{
 const route=['school','schoolRoof','schoolLaunch'].includes(state.preset)?'school':'central';
 if(route!==state.evaRoute)setEva(0);
 state.evaRoute=route;
 const old=SHOTS.mechanism;
 SHOTS.mechanism={...old,p:[-313,760,-75],t:[-387,679,-152],mm:31,zh:'初号机 · 独立演出',n:['使用初号机滑杆单独查看。','Independent Unit 01 sequence.']};
 if(route!=='school')shot('mechanism',false);SHOTS.mechanism=old;
 if(state.eva===1)setEva(0);
 state.evaGoal=1;
};
$('#eva-back').onclick=()=>state.evaGoal=0;
$('#btn-reset').onclick=()=>{liftSound.stop();state.evaGoal=null;setEva(0);state.goal=null;setLift(0);shot('park');mood('sunset');};
$('#btn-speed').onclick=()=>{state.speed=state.speed===1?2:state.speed===2?.5:1;$('#btn-speed').textContent=state.speed+'×';};
function toggleUI(){document.body.classList.toggle('clean-ui');}$('#btn-hide').onclick=$('#btn-restore-ui').onclick=$('#mobile-hide').onclick=toggleUI;
$('#btn-labels').onclick=()=>{state.labels=!state.labels;$('#landmark-layer').hidden=!state.labels;};
document.querySelectorAll('[data-panel]').forEach(b=>b.onclick=()=>{const target=$('#'+b.dataset.panel),open=target.classList.contains('mobile-open');document.querySelectorAll('.panel').forEach(el=>el.classList.remove('mobile-open'));target.classList.toggle('mobile-open',!open);});
let restoreSurfaceEntry=null,openingEpoch=0,lastSurfaceFrame=0;
const reduceOpeningMotion=matchMedia("(prefers-reduced-motion: reduce)");
function enterCity(){ if(restoreSurfaceEntry){restoreSurfaceEntry();restoreSurfaceEntry=null;} $('#intro').classList.add('hidden'); portal.music.play(true); }
if(portal.arrivalParams||qa.get('scene')==='1'||qa.get('model')==='1')enterCity();
document.addEventListener('keydown',e=>{if(e.repeat||/INPUT|SELECT/.test(e.target.tagName))return;if(e.code==='KeyH')toggleUI();if(e.code==='Space'){$('#btn-pause').click();e.preventDefault();}});
controls.addEventListener('start',()=>{transition=null;openingSweep=null;equipment.stopTracking();});
window.addEventListener('resize',()=>{
 camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();
 renderer.setSize(innerWidth,innerHeight);composer.setSize(innerWidth,innerHeight);
 if(innerWidth<1000&&!$('#sp-music-player')?.classList.contains('collapsed'))$('#sp-m-fold')?.click();
});
let firstCityFrame=true;
async function init(){
 try{
  [meta,dem]=await Promise.all(['/models/city.json?v=036','/models/terrain.json?v=036'].map(u=>loadedTask(fetch(u).then(r=>{if(!r.ok)throw Error(u+' '+r.status);return r.json();}))));await nextLoadingStep();
  const draco=new DRACOLoader();draco.setDecoderPath('/vendor/three/examples/jsm/libs/draco/gltf/');
  const loader=new GLTFLoader().setDRACOLoader(draco);
  const [traffic,gltf,plants]=await Promise.all([loader.loadAsync('/models/morning-traffic.glb'),loader.loadAsync('/models/tokyo3-runtime.glb',e=>{transferBytes=e.loaded;transferTotal=e.lengthComputable?e.total:0;showLoading();}),fetch('/models/hillside-plants.bin').then(r=>{if(!r.ok)throw Error('Missing tree layout');return r.arrayBuffer()}),loadUnit01(),loadWoodland(loader)].map(loadedTask));
  await nextLoadingStep();
  await landscape(gltf.scene);
  updateFuji=refineDistantPeak(gltf.scene,scene);
  const shoreOffset=SHOTS.newcity.p.slice();
  placeCollectorDistrict(gltf.scene,meta,dem,SHOTS);
  shoreHousing(gltf.scene,dem);
  const collectorDefault=structuredClone(SHOTS.newcity);
  if(qa.has('shore')){
    const delta=collectorDefault.p.map((v,i)=>v-shoreOffset[i]);
    const shifted=p=>p.map((v,i)=>v+delta[i]);
    Object.assign(SHOTS.newcity,{p:shifted([-2260,1250,2110]),t:shifted([-1610,795,3780]),mm:39});
  }
  extendLakeInlet(gltf.scene,scene,dem,meta,SHOTS);
  addLakeMist(gltf.scene.getObjectByName('SM_OSM_Lake_Ashi'),scene,state,cloudSky);
  updateWharf=waterfrontWorkshop(scene,meta.inletOutline,dem,qa.has("wharf")?SHOTS.watercity:null,qa.get("wharf")==="ground",equipment);updateWharf(0);
  registerBench(dem,meta,SHOTS,qa.has('garden'));
  const parkCut=cutParkRoad(gltf.scene,meta.drive,dem);
  const [homeX,homeY,homeZ]=meta.districts.misato;
  const homeView={p:[homeX-90.7,homeY+58.86,homeZ+145.8],t:[homeX-25.1,homeY+35.96,homeZ+12.9],mm:45.35};
  if(!qa.has('station')&&!qa.has('garden'))Object.assign(SHOTS.misato,homeView);
  const {estateView,windowView}=rebuildReiEstate(gltf.scene,scene,dem,SHOTS,qa,meta);
  const residentialLine=residentialStation(scene,dem,meta);equipment.pins('parked',residentialLine.parkedPins);Object.assign(SHOTS.misatoPortal,residentialLine.portalView);

  const schoolPreview=structuredClone(SHOTS.school);
  schoolStreet(scene,SHOTS,true);
  SHOTS.schoolStreet=structuredClone(SHOTS.school);
  SHOTS.schoolDefault=schoolPreview;
  if(qa.has('ridge')||qa.has('commute'))Object.assign(SHOTS.school,schoolPreview);
  let hillMaterial;
  gltf.scene.traverse(o=>{if(o.material?.name==='M_Chalk_Terrain')hillMaterial=o.material;});
  residentialLookout(scene,hillMaterial,residentialLine.surface);
  const groundMeshes=[];
  gltf.scene.updateMatrixWorld(true);
  gltf.scene.traverse(o=>{
   if(!o.isMesh||!/^SM_(GSI_Hakone_Terrain|Study_District_Retaining_Plinths)/.test(o.name))return;
   const g=o.geometry.clone().applyMatrix4(o.matrixWorld);
   schoolStreetTerrain(g,o.name);raiseBenchGeometry(g,o.name);
   groundMeshes.push(g);
  });
  const civilSurface=districtGround(groundMeshes,null);
  installRidgeLine(scene,civilSurface);
  updateCommute=commuterDistrict(scene,dem,SHOTS,residentialLine.curve,qa,civilSurface);
  groundMeshes.forEach(g=>g.dispose());
  gltf.scene.traverse(o=>{
   if(!o.isMesh||!/^SM_Study_(East_Hillside_Residential|District_Retaining_Plinths)/.test(o.name))return;
   const m=o.material=o.material.clone();
   m.onBeforeCompile=s=>{
    const v='varying vec3 concreteP;\n';
    s.vertexShader=v+s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n concreteP=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader=v+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
     if(concreteP.z < -390. && concreteP.z > -610. && concreteP.x>1230.){
      float u=concreteP.x+concreteP.z;
      float stain=pow(.5+.5*sin(u*8.9+sin(u*3.7)*3.+concreteP.y*.16),5.);
      float mottling=.06*sin(u*.83+sin(concreteP.y*.68))+.04*cos(concreteP.y*1.3+u*.41);
      diffuseColor.rgb*=vec3(.40,.43,.46)*(.94+mottling-.23*stain/(1.+fwidth(u)*6.));
     }`);
   };
  });
  const sign=document.createElement('canvas');sign.width=240;sign.height=864;
  const ctx=sign.getContext('2d');ctx.fillStyle='#183353';ctx.fillRect(0,0,240,864);
  ctx.strokeStyle='#c5ac79';ctx.lineWidth=5;ctx.strokeRect(9,9,222,846);
  ctx.fillStyle='#ffedc7';ctx.textAlign='center';ctx.font='130px serif';
  [...'外石金融'].forEach((c,i)=>ctx.fillText(c,120,157+i*154));ctx.font='bold 106px sans-serif';ctx.fillText('3F',120,800);
  const tex=new THREE.CanvasTexture(sign);tex.colorSpace=THREE.SRGBColorSpace;
  const placard=new THREE.Mesh(new THREE.PlaneGeometry(1.78,6.53),new THREE.MeshBasicMaterial({map:tex}));placard.position.set(-352.96,661.37,993.31);scene.add(placard);
  const lower=sign.cloneNode(),g=lower.getContext('2d');g.fillStyle='#ebe1c5';g.fillRect(0,0,240,864);
  g.fillStyle='#302c32';g.font='bold 155px serif';g.textAlign='center';
  [...'石河商店'].forEach((c,i)=>g.fillText(c,120,185+i*205));
  const ink=new THREE.CanvasTexture(lower);ink.colorSpace=THREE.SRGBColorSpace;
  const shop=new THREE.Mesh(new THREE.PlaneGeometry(1.38,3.47),new THREE.MeshBasicMaterial({map:ink}));
  shop.position.set(-352.96,656.12,993.26);scene.add(shop);
  city=gltf.scene;city.traverse(o=>{if(o.material?.name==="M_District_Clay")o.material.color.set("#9c6952");});scene.add(city);neighborhoodPark(city,scene);
  city.traverse(o=>{
   if(o.isMesh&&o.name.startsWith('SM_Collector_District_Dome')){
    o.material=o.material.clone();o.material.color.set('#b5c2c7');
    o.material.metalness=.36;o.material.roughness=.37;
   }
   if(o.isMesh&&o.name.startsWith("SM_Study_East_Hillside_Residential")){
    o.material=o.material.clone();o.material.color.set("#bdb6a7");
    o.material.onBeforeCompile=s=>{
     s.vertexShader="varying vec3 plaster;\n"+s.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\n plaster=position;");
     s.fragmentShader="varying vec3 plaster;\n"+s.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
      float streak=sin(plaster.x*8.+plaster.z*5.1)+sin(plaster.z*2.13+plaster.y*.16);
      diffuseColor.rgb*=1.-.21*smoothstep(.7,1.9,streak);`);
    };
   }
   if(o.isMesh&&o.name.startsWith("SM_Approach_")){
   o.material=o.material.clone();o.material.color.multiply(new THREE.Color(.32,.34,.41));
  }});city.updateMatrixWorld(true);
  city.traverse(o=>{if(o.isMesh){o.castShadow=!o.name.startsWith('SM_GSI');o.receiveShadow=true;o.frustumCulled=true;if(o.name.includes('Vault_Walls'))o.material.side=THREE.DoubleSide;if(o.name.includes('Lake_Ashi')){o.castShadow=false;o.receiveShadow=false;o.material=o.material.clone();o.material.color.set('#396484');o.material.roughness=.26;}}});
  // Polygon armor retains the chamfered socket shape; one translated material batch.
  fitSocketCorners(city,meta.towers);
  const gates=[];city.traverse(o=>{if(o.isMesh&&o.name.startsWith('SM_Hatch_'))gates.push(o);});
  gates.sort((a,b)=>a.name.localeCompare(b.name)).forEach(g=>hatchMatrices.push({index:Number(g.name.match(/Hatch_(\d+)/)[1]),side:g.name.endsWith('_L')?-1:1}));
  dust=armorDust(scene,meta.towers);
  const a=meta.towers[0].angle||0;hatchBatch=batchLiftGeometry(scene,gates,[Math.cos(a),0,-Math.sin(a)],hatchMatrices.map((g,i)=>{const t=meta.towers[g.index];g.width=gates[i].userData.armorWidth??t.openingW;return {side:g.side,base:t.base,width:g.width,depth:t.openingD,chamfer:t.chamfer,ring:t.socketRing,x:t.x,z:-t.y};}));
  liftMeshes=meta.towers.map(t=>city.getObjectByName(`SM_Lift_Tower_${String(t.id).padStart(2,'0')}`));
  if(liftMeshes.some(x=>!x))throw Error('Missing lift meshes');
  const dawnHeading=new THREE.Vector3().fromArray(sunDay.direction(sunDay.dawn));
  dawnHeading.y=0;dawnHeading.normalize();
  const center=new THREE.Vector3().fromArray(meta.collectors[0].pivot);
  const sunriseEye=center.clone().addScaledVector(dawnHeading,-850);
  sunriseEye.y=Math.max(center.y+85,groundAt(dem,sunriseEye.x,sunriseEye.z)+30);
  SHOTS.collectorSunrise.p=sunriseEye.toArray();
  SHOTS.collectorSunrise.t=center.toArray();
  solar=installCollectors(scene,city,meta,renderer,sun,cloudSky);
  await nextLoadingStep();
  const mounts=await fetch("/models/facade-mounts.json").then(r=>r.json());
  const wi=meta.towers.findIndex(t=>t.label==='A');
  const west=await loader.loadAsync('/models/west-towers.glb');
  collectorSkyline(scene,(x,z)=>groundAt(dem,x,z),west.scene,meta.collectors);
  installWestTowers(liftMeshes[wi],meta.towers[wi],west.scene,mounts[wi]);
  const hi=meta.towers.findIndex(t=>t.label==='H');
  installHInfill(liftMeshes[hi],meta.towers[hi],mounts[hi]);
  meta.centralBuildingCount=meta.towers.reduce((sum,t)=>sum+t.buildings.length,0);
  facadeNumbers=installFacadeNumbers(scene,meta.towers,mounts,renderer);
  const gi=meta.towers.findIndex(t=>t.label==='G');
  const g2=await loader.loadAsync('/models/g2-tower.glb');
  replaceG2(liftMeshes[gi],meta.towers[gi],g2.scene,facadeNumbers[gi]);
  liftBatch=batchLiftGeometry(scene,liftMeshes);signals=buildSignals(meta.towers);
  // Batch stationary objects by material and shadow flags. Moving groups keep their
  // own material batches, so density is identical on desktop and mobile.
  installJunctionIslands(city,meta.square,meta.towers);
  const moving=new Set();liftMeshes.forEach(o=>o.traverse(c=>moving.add(c)));
  oldShoreLights(scene,(x,z)=>groundAt(dem,x,z));parkFleet(scene,traffic.scene);plantBakedWoodland(scene,new Float32Array(plants));ridgeWorks(scene,city);updateSlope=schoolSlope(city,scene);updateSlope(0);
  const oldPlot=[];city.traverse(o=>{if(o.name.startsWith('SM_Eva_C_'))oldPlot.push(o)});
  oldPlot.forEach(o=>o.removeFromParent());
  await nextLoadingStep();
  updatePerimeter=await perimeter(scene,equipment);updateHill=hillScene(scene,city,dem,groundAt,equipment);updateVaults=vaults(scene,meta.towers);
  const terracePeople=city.getObjectByName('SM_Terrace_Visitors');
  terracePeople?.removeFromParent();
  scene.add(terraceFigure(true),terraceFigure(false));
  scene.add(civilians);updateStage=centralStage(scene,meta.evaSites.find(p=>p.id==='C'));
  updateStage(state.eva);const windowTrees=northStreetPlanting(),buildings=railBuildings(),trimStationLots=stationLots(city);const sidewalks=[];city.updateMatrixWorld(true);city.traverse(o=>{if(o.isMesh&&o.name.startsWith("SM_Street_Sidewalks"))sidewalks.push(new THREE.Mesh(o.geometry.clone().applyMatrix4(o.matrixWorld),o.material));});const soilName=/^SM_(GSI_Hakone_Terrain|Study_District_Retaining_Plinths|School_Rock_Ridge|Tunnel_Berm|Engineered_Ground_With_Actual_Vault_Openings)/;let driveSurface;const parkFinish = await loader.loadAsync('/models/park-terrace.glb?v=2');
  parkFinish.scene.traverse(mesh => {
    if (!mesh.isMesh) return;
    city.getObjectByName(mesh.name)?.removeFromParent();
    mesh.castShadow = mesh.receiveShadow = true;
    if (mesh.material.map) mesh.material.map.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  });
  scene.add(parkFinish.scene);
  // Mapped roads share asphalt with city props. Give the mountain roads their own finish.
  const mappedRoads = city.getObjectByName('SM_OSM_Hakone_Roads');
  if (mappedRoads) {
    mappedRoads.material = mappedRoads.material.clone();
    mappedRoads.material.name = 'Hakone mapped road asphalt';
  }
  await nextLoadingStep();
  const staticBatches=new Map();city.traverse(o=>{if(!o.isMesh||o.name.includes('Lake_Ashi')||/^SM_Eva_[SC]_Cover_/.test(o.name)||moving.has(o)||Array.isArray(o.material))return;
   const key=`${soilName.test(o.name)}:${Boolean(homeType(o.name))}:${o.material.uuid}:${o.castShadow}:${o.receiveShadow}`;
   if(!staticBatches.has(key))staticBatches.set(key,[]);staticBatches.get(key).push(o);
  });
  let finishedBatches=0,lastPaint=performance.now();
  for(const objects of staticBatches.values()){
   const first=objects[0],geometries=objects.map(o=>{const g=o.geometry.clone().applyMatrix4(o.matrixWorld);stitchGround(g,o.name);schoolStreetTerrain(g,o.name);raiseBenchGeometry(g,o.name);const flat=removeSchoolIncline(g.index?g.toNonIndexed():g,o.name);orientCampus(flat,o.name);if(o.name.startsWith("SM_Civic_"))trimParkCars(flat);if(homeType(o.name))roomGrid(flat,homeType(o.name));const finished=separateProps(clearings(schoolStreetTrees(trimStationLots(removeOldApartment(flat,o.name,meta.districts.misato),o.name),o.name),o.material),o.name,o.material,civilians,meta.districts.misato[1],students);if(o.name.startsWith("SM_OSM_Context_Footprints"))shoreRoofs(scene,finished);if(/^SM_(02_Inferred_Infill|OSM_Context_Footprints)/.test(o.name))oldShoreFacades(scene,finished);
    if(o.name==='SM_ParkDrive_2')seatDrivePiers(finished,civilSurface);if(o.name==='SM_ParkDrive_3')driveSurface=districtGround([finished],null);windowTrees.capture(finished,o.name);buildings.capture(finished,o.name);return finished;}).filter(Boolean);
   if(!geometries.length){objects.forEach(o=>o.removeFromParent());continue;}
   const geometry=mergeGeometries(geometries,false);if(!geometry)throw Error('Static material batch mismatch');
   const mesh=new THREE.Mesh(geometry,homeType(first.name)?litHomes(first.material):first.material);mesh.userData.plantSoil=soilName.test(first.name);mesh.userData.glass=homeType(first.name)===1;mesh.name='StaticBatch_'+first.material.name;mesh.castShadow=first.castShadow;mesh.receiveShadow=first.receiveShadow;scene.add(mesh);objects.forEach(o=>o.parent.remove(o));geometries.forEach(g=>g.dispose());
   stepUnits=++finishedBatches/staticBatches.size;
   if(performance.now()-lastPaint>65){showLoading();await paintLoading();lastPaint=performance.now();}

  }
  label([-100,1065,-220],'升降中央区','Retractable central district','plan');label(meta.lookout.map((v,i)=>i===1?v+6:v),'金时山侧 · 展望','Kintoki-side lookout','hillside');label([498,760,-584],`${meta.towers.length}组升降地块`,`${meta.towers.length} lift blocks`,'mechanism');
 
  await nextLoadingStep();

  constructionYard(scene,(x,z)=>groundAt(dem,x,z));
  updateFinish=await finishCity(scene,liftBatch,hatchBatch,sun,cloudSky,g2.scene);
  import('./lake.mjs?v=038c').then(({lake})=>lake(city.getObjectByName('SM_OSM_Lake_Ashi'),sun,cloudSky,state)).catch(e=>console.warn('Lake material unavailable',e));
  updateTransit=transit(scene,meta.civic);updateLife=cityLife(scene,camera,sidewalks,traffic.scene,(await loader.loadAsync('/models/hakone-shopfronts.glb')).scene);sidewalks.forEach(m=>m.geometry.dispose());if(scene.userData.maintenanceView)Object.assign(SHOTS.maintenance,scene.userData.maintenanceView);
  markPlots(city,meta.evaSites.filter(p=>p.id==='S'));
  drive=parkDrive(meta,scene,camera,controls,SHOTS,(x,z)=>parkCut.graded(x,z,groundAt(dem,x,z)),parkCut.shoulder,driveSurface);
  if(qa.has('shorePlan')){
    Object.assign(SHOTS.newcity,{p:[4579,2883,-1703],t:[790,651,2],mm:39.2});
  }
  if(qa.has('balconyView')){
    const [x,y,z]=meta.districts.misato;
    const [cx,,cz]=meta.districts.newtown;
    const p=[x-21,y+31.8,z+13.7];
    const dx=cx-p[0],dz=cz-p[2],distance=Math.hypot(dx,dz);
    Object.assign(SHOTS.misato,{p,t:[p[0]+70*dx/distance,p[1]+2,p[2]+70*dz/distance],mm:38});
  }
  for(const key of ["p","t"]){const v=SHOTS.schoolRoof[key];[v[0],v[2]]=campusTurn(v[0],v[2]);}
  gradeSchoolDistrict(scene,dem,meta,SHOTS);
  for(const group of [students,civilians]){
    const spots=Array.from(group.userData.residents?.values()??[],(point,i)=>()=>[point,(i%5-2)*.32,'Idle']);
    if(spots.length)pedestrians(group,null,spots)(0);
  }
  const exhibits={roofMount:[],parkRail:[],cruiser:[]};
  scene.traverse(o=>{
   const id=o.name==='Triple naval turret miniature'?'roofMount':o.name==='04 · 山腹轨道炮展台'?'parkRail':o.name.startsWith('08 · Lake cruiser ')?'cruiser':null;
   if(id){const v=o.getWorldPosition(new THREE.Vector3());exhibits[id].push([v.x,v.z,v.y+2]);}
  });
  for(const [id,pins] of Object.entries(exhibits))equipment.pins(id,pins);
  const lanes=schoolLane(scene,dem);schoolMarket(scene,lanes.ground,lanes.approach);
  const plantSurface=seatWoodland(scene,districtGround);windowTrees.finish(scene);finishPierFootings(scene,plantSurface,schoolPoint);
  updateSubway=centralSubway(scene,SHOTS,(x,z)=>groundAt(dem,x,z));updateTransit.buildLoop((x,z)=>groundAt(dem,x,z),buildings);equipment.terrain(dem);
  finishPierFootings(scene,plantSurface);
  updateBirds=skyBirds(scene,(x,z)=>groundAt(dem,x,z),meta.districts);
  const entryId=qa.get('preset')||'hillside',entryView=structuredClone(SHOTS[entryId]||SHOTS.hillside);
  dawnStreet=await morningCrossing(scene);
  const depotView=structuredClone(SHOTS.misato);
  Object.assign(SHOTS.misato,homeView);
  Object.assign(SHOTS.residential,estateView);
  SHOTS.school=SHOTS.schoolDefault;
  delete SHOTS.schoolDefault;
  SHOTS.newcity=collectorDefault;
  applyLang(state.lang);
  const useEntryView=entryId!=='school'||['ridge','commute','campus'].some(key=>qa.has(key));
  mood(qa.get('tod')||portal.arrivalParams?.tod||(['hillside','park'].includes(entryId)?'sunset':'day'));shot(entryId,false,useEntryView?entryView:null);setLift(state.p);updateMap=areaMap($("#lift-panel"),SHOTS,selectLandmark,meta,equipment);if(!$('#intro').classList.contains('hidden')){
   const startMood=state.tod;
   restoreSurfaceEntry=()=>{mood(startMood);shot(entryId,false,useEntryView?entryView:null);};
   mood('sunset');openingEpoch=performance.now();
   camera.fov=33;camera.updateProjectionMatrix();
  }
  await nextLoadingStep();
  state.ready=true;updateLiftUI();if(qa.has("sweep"))openingSweep=miniatureOpening(depotView,windowView);if(qa.get("demo")==="dawn")$("#btn-dawn").click();
  draco.dispose();
 }catch(error){loadError=error.message||String(error);showLoading();console.error(error);}
}
renderer.info.autoReset=false;
let last=performance.now();const v=new THREE.Vector3();
function animate(now){requestAnimationFrame(animate);renderer.info.reset();const dt=filmPaused?0:Math.min((now-last)/1000,.05);last=now;
 if(!state.ready)return;
 if(restoreSurfaceEntry){
  // Keep the slow opening drift near 30 Hz; city interaction remains display-paced.
  if(!firstCityFrame && (reduceOpeningMotion.matches || document.hidden || $('#sp-intro-bg')?.classList.contains('active') || now-lastSurfaceFrame<32))return;
  lastSurfaceFrame=now;
  const drift=reduceOpeningMotion.matches?0:Math.sin((now-openingEpoch)/14000);
  camera.position.set(680+43*drift,739+2*drift,900-8*drift);
  controls.target.set(-230+8*drift,808,-350);camera.lookAt(controls.target);
 }
 if(transition){const a=clamp((now-transition.start)/1500),e=a*a*(3-2*a);camera.position.lerpVectors(transition.p0,transition.p1,e);controls.target.lerpVectors(transition.t0,transition.t1,e);camera.fov=THREE.MathUtils.lerp(transition.f0,transition.f1,e);camera.updateProjectionMatrix();if(a===1)transition=null;}
 if(state.ready){
  students.visible=state.tod!=='midnight'&&state.tod!=='night'&&state.tod!=='blue';
  updateBirds(dt,state.tod);updateFuji?.(now/1000);angel.tick(dt);
  if(state.evaGoal!==null){
   setEva(state.eva+Math.sign(state.evaGoal-state.eva)*dt/(state.evaRoute==='school'?9:18));
   if(state.eva===state.evaGoal)state.evaGoal=null;
  }
  if(dawnRun&&!state.demoPaused){dawnRun.elapsed+=dt*state.speed;const sample=applyDawn(dawnRun.elapsed);if(sample.complete){stopDawn(true);updateLiftUI();}}
  if(filmTime===null&&state.goal!==null&&state.p===1&&(state.goal===1||state.perimeter>0)){
   state.perimeter=clamp(state.perimeter+(state.goal===1?1:-1)*dt*state.speed/16);
   updatePerimeter(state.perimeter);
   if(state.perimeter===1&&state.goal===1)state.goal=null;
   updateLiftUI();
  }else if(filmTime===null&&state.goal!==null){const before=state.p,dir=Math.sign(state.goal-before);setLift(state.p+dir*dt/(state.p<.08?150:state.p>=.933?96:state.p>=.82?36:14)*state.speed);if(dir>0)liftSound.step(before,state.p);if(state.goal===0&&state.p===0){state.goal=null;updateLiftUI();}}
  if(filmTime!==null){if(!filmPaused)filmFrame(dt);}else if(dawnRun){camera.lookAt(controls.target);}else if(equipment.tracked||['northSouth','eastWest'].includes(state.preset)){controls.update();}else{openingSweep?.(now);controls.update();const bounds=constrainCamera(camera.position.toArray(),controls.target.toArray(),dem,["oldtown","oldtownMap"].includes(state.preset));camera.position.fromArray(bounds.position);controls.target.fromArray(bounds.target);
  // Look at the corrected target after ground/radius constraints.
  camera.lookAt(controls.target);
  drive?.tick(dt,state.p);}
  labelItems.forEach(l=>{v.copy(l.p).project(camera);const x=(v.x*.5+.5)*innerWidth,pad=l.el.offsetWidth/2+8;l.el.style.visibility=(v.z>1||v.z<0||Math.abs(v.x)>.97||Math.abs(v.y)>.9||x<pad||x>innerWidth-pad)?'hidden':'visible';l.el.style.left=x+'px';l.el.style.top=(-v.y*.5+.5)*innerHeight+'px';});
 }
 moon.visible=state.tod==='midnight';
 if(moon.visible)moon.position.set(-6400,2450,-6100).add(camera.position);
 if(state.ready)solar?.tick?.(state.demoPaused?0:dt);sunsetSky.visible=state.tod==='sunset';
 streetSky.visible=state.preset==="oldstreet"&&state.tod==="day";streetSky.position.copy(camera.position);
 sunsetSky.position.copy(camera.position);
 sunsetBounce.visible=sunsetSky.visible;
 hemi.groundColor.set(sunsetSky.visible?'#a16a50':'#6f736b');
 hemi.color.set(sunsetSky.visible?'#e6b79d':'#eaf3f7');
 if(scene.fog){
  scene.fog.near=dawnRun&&dawnRun.elapsed<7?230:state.tod==='sunset'?750:5000;
  if(!state.demo&&!cloudSky.blend){const light=MOODS[state.tod];scene.fog.color.set(light.sky);scene.fog.far=light.fog;}
 }
 roomDensityScale.value=roomDensity(state.tod==='midnight'?'night':state.tod,cloudSky.blend);
 homeLight.value=lightLevel(state.tod==='midnight'?'night':state.tod,cloudSky.blend);centralRetraction.value=state.p;
 drive?.lighting(homeLight.value);
 if(state.ready&&cloudSky.update(now,dt,state.tod)){streetSky.visible=false;sunsetSky.visible=false;}
 if(state.ready&&equipment.approach!==shownApproach){shownApproach=equipment.approach;setDisplayDirection(scene,shownApproach);}
 updatePerimeter?.(state.perimeter,equipment.tick(dt));
 updatePerimeter?.spin(dt);updateWharf?.(equipment.progress(state.perimeter)*equipment.group.shore.value,dt);updateHill?.(equipment.progress(state.perimeter),dt);const pin=equipment.tracked;if(pin&&Number.isFinite(pin[2])){
  const delta=new THREE.Vector3(pin[0],pin[2],pin[1]).sub(controls.target);
  camera.position.add(delta);controls.target.add(delta);camera.lookAt(controls.target);
 }updateMap?.(state,camera,controls.target);updateTransit?.(dt,state.p);updateSubway?.(dt);updateCommute?.(dt,state.p,camera);updateLife?.(dt,state.p,homeLight.value,state.demo);updateVaults?.(state.p,dt,sun.intensity);updateFinish?.(state.tod);signals?.update();if(liftBatch)liftBatch.windowLight.value=(silhouetteGrade.enabled||state.tod==="day"||state.tod==="dawn")?0:state.tod==="sunset"?.27:1.45*(1-THREE.MathUtils.smoothstep(sun.intensity,1,3));dust?.tick(dt,/night|blue/.test(state.tod));lens.frame(1);composer.render();
 if(state.ready && firstCityFrame){
  firstCityFrame=false;
  finishLoadingStep();
  const overlay=$('#loader');
  overlay.classList.add('is-complete');
  setTimeout(()=>{overlay.hidden=true},360);
 }
}
window.Tokyo3={get bakedCount(){return civilians.userData.found?.size},cloudSky,state,shot,mood,seekDawn:t=>{resetSequenceScene();dawnRun={elapsed:t};sequenceCamera(true);state.demo=true;state.demoPaused=true;applyDawn(t);},setLift:p=>{state.goal=null;setLift(p);},get debug(){return {sunDirection:skyDirection.toArray(),railClearance:scene.getObjectByName('City elevated loop')?.userData.clearance,ready:state.ready,signals:[signals?.count,signals?.above],revision:meta?.revision,square:meta?.square,referenceView:meta?.referenceView,projectedAnchors:meta?.towers.map(t=>{const v=new THREE.Vector3(t.x,650,-t.y).project(camera);return {id:t.label,x:(v.x+1)/2,y:(1-v.y)/2};}),collectorState:solar?.debug(),movingBatchCount:liftBatch?.meshes.length,renderedOffsets:liftBatch?Array.from(liftBatch.offsets):[],buildingCount:meta?.centralBuildingCount||16,camera:camera.position.toArray(),target:controls.target.toArray(),calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,towers:liftMeshes.map(o=>({name:o.name,y:o.position.y,scale:o.scale.toArray(),visible:o.visible})),hatches:hatchMatrices.length};}};
applyLang(state.lang);requestAnimationFrame(animate);init();


