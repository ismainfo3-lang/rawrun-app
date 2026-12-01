import test from 'node:test';
import assert from 'node:assert/strict';
import {lookupUsername,relationKind,otherRunner} from '../src/friendRules.mjs';
const request={id:'1',requester_id:'a',recipient_id:'b',status:'pending',created_at:'2026-12-01'};
test('exact username normalization and validation',()=>{assert.equal(lookupUsername(' @Runner_01 '),'runner_01');assert.equal(lookupUsername('a%'),null);assert.equal(lookupUsername('a b'),null);});
test('pending request direction and unrelated user',()=>{assert.equal(relationKind(request,'a'),'outgoing');assert.equal(relationKind(request,'b'),'incoming');assert.equal(relationKind(request,'c'),'none');assert.equal(otherRunner(request,'a'),'b');assert.equal(otherRunner(request,'c'),null);});
test('accepted friendship is mutual',()=>{const r={...request,status:'accepted'};assert.equal(relationKind(r,'a'),'friend');assert.equal(relationKind(r,'b'),'friend');assert.equal(relationKind(r,'c'),'none');});
