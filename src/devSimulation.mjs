import {addPoint,elapsed,pause,resume} from './run.mjs';
import {advanceMoment} from './moment.mjs';
// Pure test fixtures. Never pass these to the real session persistence layer.
export function makeSimulation(now,id){
 return {id:'dev-'+id,startedAt:now,activeMs:0,resumeAt:now,distanceM:0,lastPoint:null,route:[],momentAtMs:15000,momentStatus:'waiting'};
}
export function tickSimulation(run,now){
 return advanceMoment(run,now);
}
export function sampleRoute(run,now){
 // Fictional equatorial points, 100 m approximately, no device location.
 // Keep original moment timing and exclude pre-start samples.
 const start=now-20000;
 let simulated={...run,resumeAt:start,activeMs:0,startedAt:start,distanceM:0,route:[],lastPoint:null};
 for(let i=0;i<=10;i++)simulated=addPoint(simulated,{latitude:0,longitude:i*.00009,accuracy:3,timestamp:start+i*2000});
 return advanceMoment(simulated,now);
}
export function expireSimulation(run,now){
 if(run.momentStatus==='captured')return run;
 return advanceMoment({...run,momentStatus:'offered',momentDeadline:now},now);
}
export function advanceSnooze(run,now){
 if(run.momentStatus!=='snoozed')return run;
 return advanceMoment({...run,momentSnoozeUntil:now},now);
}
