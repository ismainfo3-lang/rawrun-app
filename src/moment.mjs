import {elapsed} from './run.mjs';
export const WINDOW=300000;
export const SNOOZE=180000;
export function advanceMoment(r,now){
  if(r.momentStatus==='waiting'&&r.resumeAt!==null&&elapsed(r,now)>=r.momentAtMs){
    const offeredAt=r.resumeAt+Math.max(0,r.momentAtMs-r.activeMs);
    const deadline=offeredAt+WINDOW;
    return {...r,momentOfferedAt:offeredAt,momentDeadline:deadline,momentStatus:now>=deadline?'expired':'offered'};
  }
  if(r.momentStatus==='offered'||r.momentStatus==='snoozed'){
    const deadline=r.momentDeadline??now+WINDOW;
    if(now>=deadline)return {...r,momentDeadline:deadline,momentStatus:'expired'};
    if(r.momentStatus==='snoozed'&&now>=(r.momentSnoozeUntil??now))return {...r,momentDeadline:deadline,momentStatus:'offered'};
    if(r.momentDeadline==null)return {...r,momentDeadline:deadline,momentOfferedAt:now};
  }
  return r;
}
export function snoozeMoment(r,now){
  r=advanceMoment(r,now);
  if(r.momentStatus!=='offered'||r.momentSnoozed||r.momentShort||!r.momentDeadline||r.momentDeadline-now<=SNOOZE)return r;
  return {...r,momentStatus:'snoozed',momentSnoozed:true,momentSnoozeUntil:now+SNOOZE};
}
export function shortMoment(r,now){
  if(r.resumeAt!==null||r.activeMs>=600000||r.momentStatus!=='waiting')return r;
  return {...r,momentStatus:'offered',momentShort:true,momentOfferedAt:now,momentDeadline:now+WINDOW};
}
export function canCapture(r,now,replacing=false){
  if(!r.momentDeadline||now>=r.momentDeadline)return false;
  return replacing?r.momentStatus==='captured'&&r.momentRetakes===1&&!r.momentReplaced:r.momentStatus==='offered';
}
export function notificationDue(r,now){
  if(!r||r.resumeAt===null)return null;
  if(r.momentStatus==='waiting'){
    const due=r.resumeAt+Math.max(0,r.momentAtMs-r.activeMs);
    return due>now?due:null;
  }
  if(r.momentStatus==='snoozed'&&r.momentSnoozeUntil>now&&r.momentSnoozeUntil<r.momentDeadline)return r.momentSnoozeUntil;
  return null;
}
