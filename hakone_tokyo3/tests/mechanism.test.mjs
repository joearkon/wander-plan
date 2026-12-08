import test from 'node:test';
import assert from 'node:assert/strict';
import {stagedRise,perimeterPose,sealPose,liftSample, groundAt, constrainCamera} from '../web/lift.mjs';

test('all buildings fit completely underground before any full hatch closes',()=>{
 for(let p=0;p<=1;p+=.002) for(let i=0;i<30;i++){
  const s=liftSample(p,i,30,360);
  if(s.doorOpen<.999) assert.ok(s.offset+360<=-2,`unsafe hatch at ${p}, tower ${i}`);
 }
});
test('endpoints and seek/reversal stay physical without hiding or scaling buildings',()=>{
 for(let i=0;i<30;i++){
  assert.equal(liftSample(0,i,30,120).offset,0);
  assert.equal(liftSample(1,i,30,120).offset,-128);
  assert.equal(liftSample(1,i,30,120).doorOpen,0);
  const a=liftSample(.45,i,30,120);liftSample(.9,i,30,120);
  assert.deepEqual(liftSample(.45,i,30,120),a);
  assert.ok(Math.abs(a.offset-liftSample(.45001,i,30,120).offset)<.02);
 }
});
test('bilinear ground sampling respects real altitude and Three north convention',()=>{
 const dem={x0:0,y0:0,step:10,values:[[10,20],[30,40]]};
 assert.equal(groundAt(dem,5,-5),25);
 assert.equal(groundAt(dem,0,-10),30);
});
test('extreme camera pan/zoom cannot leave terrain or go below its surface',()=>{
 const dem={x0:-6000,y0:-6000,step:12000,values:[[650,650],[650,650]]};
 const s=constrainCamera([19000,-40,-18000],[13000,600,-12000],dem);
 assert.ok(Math.hypot(s.position[0],s.position[2])<=5600.01);
 assert.ok(s.position[1]>=653);
 assert.ok(Math.hypot(s.target[0],s.target[2])<=4100.01);
 const d=Math.hypot(...s.position.map((v,i)=>v-s.target[i]));assert.ok(d<=5200.1);
});

test('southern lake camera stays over Area 02',()=>{
 const dem={x0:-9000,y0:-9000,step:18000,values:[[725,725],[725,725]]};
 const position=[1250,1530,8680],target=[1470,735,8410];
 assert.deepEqual(constrainCamera(position,target,dem,true),{position,target});
});

test('inner closures clear the last roof and finish in order, also on reverse',()=>{
 for(let k=0;k<=2000;k++){
  const p=1-Math.abs(1000-k)/1000,{wire,alloy,armor}=sealPose(p);
  if(wire>0)assert.equal(liftSample(p,8,9,420).lower,1);
  if(alloy>0)assert.equal(wire,1);
  if(armor>0)assert.equal(alloy,1);
 }
});

test('perimeter waits for a sealed hold and clears the crane before towers rise',()=>{
 for(let i=0;i<3;i++){
  assert.equal(perimeterPose(.05,i),0);
  assert.equal(perimeterPose(1,i),1);
 }
 assert.equal(perimeterPose(.42,0),1);
 assert.equal(perimeterPose(.42,1),0);
 assert.equal(perimeterPose(.66,2),0);
});


test('stage lifts hold twice, then seat at full travel on their own row clock',()=>{
  for(const [start,end] of [[0,1],[.03,.78],[.31,.99]]){
    const at=t=>stagedRise(start+(end-start)*t,start,end);
    assert.equal(at(0),0);
    assert.equal(at(.21),at(.25));
    assert.equal(at(.67),at(.72));
    assert.ok(at(.60)-at(.35) > at(.99)-at(.74));
    assert.equal(at(1),1);
  }
});
