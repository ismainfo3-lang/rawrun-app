import {elapsed,pause,resume} from '../run.mjs';
import {makeSimulation,tickSimulation,sampleRoute,expireSimulation,advanceSnooze} from '../devSimulation.mjs';
import {shortMoment,snoozeMoment} from '../moment.mjs';
export function register(test,assert){
test('sandbox uses independent IDs and a 15 second threshold',()=>{
 const r=makeSimulation(100000,'fixture');assert.equal(r.id,'dev-fixture');assert.equal(tickSimulation(r,114999).momentStatus,'waiting');assert.equal(tickSimulation(r,115000).momentStatus,'offered');assert.equal(tickSimulation(r,415000).momentStatus,'expired');
});
test('synthetic route is local fixture, about 100m, with no mutation of original',()=>{
 const r=makeSimulation(100000,'fixture');const v=sampleRoute(r,100000);assert.equal(r.distanceM,0);assert.ok(v.distanceM>95&&v.distanceM<105);assert.equal(v.route.length,11);assert.equal(v.momentStatus,'offered');
});
test('expiry and snooze use real moment rules',()=>{
 const r=tickSimulation(makeSimulation(100000,'fixture'),115000);const z=snoozeMoment(r,115001);assert.equal(z.momentStatus,'snoozed');assert.equal(advanceSnooze(z,115002).momentStatus,'offered');assert.equal(expireSimulation(r,115002).momentStatus,'expired');
});

test('short elapsed run offers optional photos only once stopped',()=>{
 const running={...makeSimulation(100000,'short'),momentAtMs:600000};
 assert.equal(shortMoment(running,140000).momentStatus,'waiting');
 const stopped=pause(running,140000);
 assert.equal(shortMoment(stopped,140000).momentStatus,'offered');
 assert.equal(elapsed(stopped,900000),40000);
});
test('a long run crosses the moment threshold only during active time',()=>{
 const running={...makeSimulation(100000,'long'),momentAtMs:600000};
 const stopped=pause(running,400000);
 assert.equal(tickSimulation(stopped,900000).momentStatus,'waiting');
 const resumed=resume(stopped,900000);
 assert.equal(tickSimulation(resumed,1199999).momentStatus,'waiting');
 assert.equal(tickSimulation(resumed,1200000).momentStatus,'offered');
});
}
