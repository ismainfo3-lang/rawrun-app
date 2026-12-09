import {runQaSuite} from '../src/qaSuite.mjs';
const results=runQaSuite();
const failures=results.filter(r=>!r.passed);
for(const r of results)console.log((r.passed?'PASS':'FAIL')+' ['+r.group+'] '+r.name+(r.error?' — '+r.error:''));
console.log('Portable regressions: '+(results.length-failures.length)+'/'+results.length+' passed');
console.log('Native rendering, GPS, permissions, actual camera, live Auth/Storage/RLS: not covered by this isolated suite.');
if(failures.length)process.exitCode=1;
