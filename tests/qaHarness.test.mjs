import test from 'node:test';
import assert from 'node:assert/strict';
import {readdirSync} from 'node:fs';
import {suiteNames,runQaSuite,runQaReport} from '../src/qaSuite.mjs';
test('every portable regression suite is registered in the device runner',()=>{
 const actual=readdirSync(new URL('../src/qaCases/',import.meta.url)).filter(n=>n.endsWith('.mjs')).map(n=>n.slice(0,-4)).sort();
 assert.deepEqual([...suiteNames].sort(),actual);
 const wrappers=readdirSync(new URL('.',import.meta.url)).filter(n=>n.endsWith('.test.mjs')&&n!=='qaHarness.test.mjs').map(n=>n.replace('.test.mjs','')).sort();
 assert.deepEqual(wrappers,actual);
});
test('all device-mode assertions pass using the same regression cases',()=>{
 const results=runQaSuite();
 assert.ok(results.length>=31);
 assert.deepEqual(results.filter(r=>!r.passed),[]);
 for(const group of suiteNames)assert.ok(results.some(r=>r.group===group));
});

test('report distinguishes pending validation from executed regressions',()=>{
 const report=runQaReport();
 assert.equal(report.passed+report.failed,report.results.length);
 assert.ok(report.durationMs>=0);
 assert.ok(report.skipped.some(item=>item.area==='iPhone físico'));
 assert.ok(report.skipped.some(item=>item.area==='Integración Supabase'));
});
