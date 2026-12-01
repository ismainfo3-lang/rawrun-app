import * as N from 'expo-notifications';
import {notificationDue} from './moment.mjs';
import type {Run} from './run.mjs';
N.setNotificationHandler({handleNotification:async()=>({shouldShowBanner:true,shouldShowList:true,shouldPlaySound:true,shouldSetBadge:false})});
const prefix='rawrun-moment-';
let tail:Promise<unknown>=Promise.resolve();
export async function askMomentNotifications(){
 try{const p=await N.getPermissionsAsync();if(!p.granted&&p.canAskAgain)await N.requestPermissionsAsync();}catch{/* optional; in-app offer still works */}
}
export function syncMomentNotification(run:Run|null){
 const job=tail.catch(()=>{}).then(async()=>{
  const due=notificationDue(run,Date.now());
  const id=run&&due?prefix+run.id+'-'+due:null;
  const scheduled=await N.getAllScheduledNotificationsAsync();
  for(const n of scheduled)if(n.identifier.startsWith(prefix)&&n.identifier!==id)await N.cancelScheduledNotificationAsync(n.identifier);
  if(!id||!due||due<=Date.now()||scheduled.some(n=>n.identifier===id))return;
  const p=await N.getPermissionsAsync();if(!p.granted)return;
  await N.scheduleNotificationAsync({identifier:id,content:{title:'Es tu Raw Moment',body:'Cuando estés en un lugar seguro, captura las dos perspectivas de tu carrera.',sound:'default',data:{rawMoment:true,runId:run?.id}},trigger:{type:N.SchedulableTriggerInputTypes.DATE,date:new Date(due)}});
 });
 tail=job.catch(()=>{});
 return job;
}
export function onMomentTap(fn:()=>void){return N.addNotificationResponseReceivedListener(r=>{if(r.notification.request.content.data?.rawMoment===true)fn();});}
