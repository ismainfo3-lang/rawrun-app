import {advanceMoment,snoozeMoment,shortMoment,canCapture,notificationDue} from '../moment.mjs';
import {pause,resume} from '../run.mjs';
export function register(test,assert){
const r={id:'a',startedAt:1000,activeMs:0,resumeAt:1000,distanceM:0,lastPoint:null,momentAtMs:600000,momentStatus:'waiting'};
test('active time threshold and exact five minute window',()=>{assert.equal(advanceMoment(r,600999),r);const a=advanceMoment(r,601000);assert.equal(a.momentDeadline,901000);assert.ok(canCapture(a,900999));assert.equal(advanceMoment(a,901000).momentStatus,'expired');assert.equal(advanceMoment(r,901000).momentStatus,'expired');});
test('pause reschedules threshold',()=>{const p=pause(r,101000);assert.equal(notificationDue(p,200000),null);const v=resume(p,301000);assert.equal(notificationDue(v,301000),801000);assert.equal(advanceMoment(v,800999),v);});
test('one snooze, original deadline remains',()=>{const a=advanceMoment(r,601000),b=snoozeMoment(a,602000);assert.equal(b.momentStatus,'snoozed');assert.equal(b.momentDeadline,a.momentDeadline);const c=advanceMoment(b,782000);assert.equal(c.momentStatus,'offered');assert.equal(snoozeMoment(c,782001),c);});
test('short run capture only after pause and before ten minutes',()=>{assert.equal(shortMoment(r,2000),r);const a=shortMoment(pause(r,101000),102000);assert.equal(a.momentStatus,'offered');assert.ok(a.momentShort);assert.equal(snoozeMoment(a,102000),a);});
test('one replacement requires reservation and unexpired window',()=>{const a={...advanceMoment(r,601000),momentStatus:'captured',momentRetakes:1};assert.ok(canCapture(a,602000,true));assert.ok(!canCapture(a,602000));assert.ok(!canCapture({...a,momentReplaced:true},602000,true));});

}
