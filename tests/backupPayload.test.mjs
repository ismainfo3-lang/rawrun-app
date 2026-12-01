import test from 'node:test';
import assert from 'node:assert/strict';
import {backupPayload} from '../src/backupPayload.mjs';
const run={id:'local-1',startedAt:1000,endedAt:61000,activeMs:59000,distanceM:120,route:[{latitude:10,longitude:10}],momentPhotos:{back:'private.jpg',front:'private2.jpg'},backupOwner:'a'};
test('only consented statistics leave device',()=>{const p=backupPayload(run,'a');assert.deepEqual(Object.keys(p).sort(),['active_seconds','client_run_id','distance_m','ended_at','started_at','user_id']);assert.equal(p.active_seconds,59);assert.equal(p.client_run_id,'local-1');});
test('rejects different owner, dev records and impossible metrics',()=>{assert.throws(()=>backupPayload(run,'b'));assert.throws(()=>backupPayload({...run,id:'dev-fixture'},'a'));assert.throws(()=>backupPayload({...run,activeMs:80000},'a'));assert.throws(()=>backupPayload({...run,distanceM:Infinity},'a'));});
test('stable account/run identity on retry',()=>{assert.deepEqual(backupPayload(run,'a'),backupPayload(run,'a'));});
