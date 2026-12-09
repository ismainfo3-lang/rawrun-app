import {runQaReport} from '../src/qaSuite.mjs';

const {results,passed,failed,skipped,durationMs}=runQaReport();
for(const r of results)console.log((r.passed?'PASS':'FAIL')+' ['+r.group+'] '+r.name+(r.error?' — '+r.error:''));
for(const r of skipped)console.log('SKIP ['+r.area+'] '+r.name);
console.log(`Portable regressions: ${passed} passed, ${failed} failed, ${skipped.length} validation areas skipped (${durationMs} ms)`);
if(failed)process.exitCode=1;
