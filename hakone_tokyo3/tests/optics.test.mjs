import test from 'node:test';import assert from 'node:assert/strict';
import {collectorNormal,reflect} from '../web/solar_math.mjs';
test('collector center reflects sunlight toward its light inlet',()=>{
 for(const sun of [[-2300,4200,1900],[2600,1800,-1800],[-3300,1850,1200]]){
  const r=collectorNormal(sun,[0,850,1180],[0,654,1247]);
  const out=reflect(r.toSun.map(x=>-x),r.normal);
  assert.ok(Math.hypot(...out.map((v,i)=>v-r.toReceiver[i]))<1e-8);
  assert.ok(Math.abs(Math.hypot(...r.normal)-1)<1e-8);
 }
});
