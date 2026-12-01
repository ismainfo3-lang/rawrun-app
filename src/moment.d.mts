import type {Run} from './run.mjs';
export const WINDOW:number;
export const SNOOZE:number;
export function advanceMoment(r:Run,now:number):Run;
export function snoozeMoment(r:Run,now:number):Run;
export function shortMoment(r:Run,now:number):Run;
export function canCapture(r:Run,now:number,replacing?:boolean):boolean;
export function notificationDue(r:Run|null,now:number):number|null;
