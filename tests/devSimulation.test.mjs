import test from 'node:test';
import assert from 'node:assert/strict';
import {makeSimulation,tickSimulation,sampleRoute,expireSimulation,advanceSnooze} from '../src/devSimulation.mjs';
import {snoozeMoment} from '../src/moment.mjs';
test('sandbox uses independent IDs and a 15 second threshold',()=>{
 const r=makeSimulation(100000,'fixture');assert.equal(r.id,'dev-fixture');assert.equal(tickSimulation(r,114999).momentStatus,'waiting');assert.equal(tickSimulation(r,115000).momentStatus,'offered');assert.equal(tickSimulation(r,415000).momentStatus,'expired');
});
test('synthetic route is local fixture, about 100m, with no mutation of original',()=>{
 const r=makeSimulation(100000,'fixture');const v=sampleRoute(r,100000);assert.equal(r.distanceM,0);assert.ok(v.distanceM>95&&v.distanceM<105);assert.equal(v.route.length,11);assert.equal(v.momentStatus,'offered');
});
test('expiry and snooze use real moment rules',()=>{
 const r=tickSimulation(makeSimulation(100000,'fixture'),115000);const z=snoozeMoment(r,115001);assert.equal(z.momentStatus,'snoozed');assert.equal(advanceSnooze(z,115002).momentStatus,'offered');assert.equal(expireSimulation(r,115002).momentStatus,'expired');
});
