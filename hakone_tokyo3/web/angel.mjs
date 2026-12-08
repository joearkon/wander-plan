import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {stageUnitPosition} from './unit01.mjs?v=actor-shadow1';

export function angelDisplay(scene,panel,getWells,isSchool){
 const ui=document.createElement('div'),title=document.createElement('small');
 const mode=document.createElement('select'),site=document.createElement('select'),facing=document.createElement('select'),status=document.createElement('small');
 mode.id='angel-mode';site.id='angel-site';facing.id='angel-facing';status.setAttribute('role','status');
 for(const value of ['off','static','show'])mode.add(new Option('',value));
 for(const value of ['site','eva','reverse'])facing.add(new Option('',value));
 for(let i=0;i<9;i++)site.add(new Option(String.fromCharCode(65+i)+' / '+String(i+1).padStart(2,'0'),String(i)));
 site.value='0';facing.value='eva';ui.append(title,mode,site,facing,status);panel.append(ui);
 const actor=new T.Group(),target=new T.Vector3();
 actor.name='Zeruel';actor.visible=false;scene.add(actor);
 let asset=null,pending=null,elapsed=0,ready=false,lang='',error=false;
 function labels(){
  const zh=lang==='zh';
  title.textContent=zh?'使徒 · 力天使':'Angel · Zeruel';
  const names=zh?['不摆放','静态摆放','出场演出']:['Hidden','Place model','Entrance'];
  const directions=zh?['场地默认朝向','朝向初号机','反向摆放']:['Site heading','Face Unit-01','Reverse heading'];
  names.forEach((s,i)=>mode.options[i].text=s);directions.forEach((s,i)=>facing.options[i].text=s);
  mode.setAttribute('aria-label',title.textContent);site.setAttribute('aria-label',zh?'使徒摆放位置':'Angel location');
  facing.setAttribute('aria-label',zh?'力天使朝向':'Angel facing');
  site.hidden=mode.value==='off';facing.hidden=mode.value==='off';
  status.textContent=mode.value==='off'?'':error?(zh?'加载失败，请重新选择。':'Load failed. Select again.') : !asset?(zh?'正在载入力天使…':'Loading Zeruel…'):'';
 }
 function preload(){
  if(asset)return Promise.resolve();
    pending??=new GLTFLoader().loadAsync('/models/angel.glb').then(({scene:model})=>{
     const box=new T.Box3().setFromObject(model),center=box.getCenter(new T.Vector3()),scale=66/(box.max.y-box.min.y);
     model.scale.setScalar(scale);model.position.set(-center.x*scale,-box.min.y*scale,-center.z*scale);
     model.traverse(part=>{if(part.isMesh)part.castShadow=part.receiveShadow=true;});
     actor.add(model);asset=model;
    }).finally(()=>{pending=null});
  return pending;
 }
 async function activate(){
  elapsed=0;error=false;tick(0);labels();
  if(!ready||mode.value==='off')return;
  if(!asset){
   try{
    await preload();
   }catch{error=true;labels();return}
  }
  labels();tick(0);
 }
 mode.onchange=site.onchange=activate;
 facing.onchange=()=>tick(0);
 function tick(dt){
  const active=ready&&asset&&mode.value!=='off',t=active&&getWells()?.find(w=>w.id===Number(site.value));
  actor.visible=Boolean(t);
  if(!t)return;
  elapsed+=dt;
  const approach=mode.value==='show'?1-T.MathUtils.smoothstep(elapsed,0,4):0;
  actor.position.set(t.x,t.base+.75+approach*30,-t.y+approach*48);
  const eva=stageUnitPosition(isSchool(),target);
  const heading=eva?Math.atan2(eva.x-actor.position.x,eva.z-actor.position.z):t.angle;
  // The angel asset looks along local +X. Unit-01 has been normalized to +Z.
  actor.rotation.y=facing.value==='eva'?heading-Math.PI/2:t.angle+Math.PI/2+approach*.48+(facing.value==='reverse'?Math.PI:0);
 }
 return {tick,preload,reset(){mode.value='off';site.value='0';facing.value='eva';activate();},startFilm(){
  site.value='0';facing.value='eva';mode.value='static';activate();
 },subject(out){
  const well=getWells()?.find(w=>w.id===Number(site.value));
  if(!well)return null;
  return out.set(well.x,well.base+33.75,-well.y);
 },sync(enabled,language){
  if(enabled===ready&&lang===language)return;
  ready=enabled;lang=language;ui.hidden=!ready;
  if(!ready){mode.value='off';elapsed=0;tick(0)}labels();
 }};
}
