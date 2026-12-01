import type {Run} from './run.mjs';
export function makeSimulation(now:number,id:string):Run;
export function tickSimulation(run:Run,now:number):Run;
export function sampleRoute(run:Run,now:number):Run;
export function expireSimulation(run:Run,now:number):Run;
export function advanceSnooze(run:Run,now:number):Run;
