// Explicit allowlist: never spread a local run into a network request.
export function backupPayload(run,uid){
 if(!uid||!run||! /^[a-zA-Z0-9-]{1,120}$/.test(run.id)||run.id.startsWith('dev-'))throw Error('Carrera no válida para copia');
 if(run.backupOwner&&run.backupOwner!==uid)throw Error('Carrera vinculada a otra cuenta');
 const {startedAt,endedAt,activeMs,distanceM}=run;
 if(![startedAt,endedAt,activeMs,distanceM].every(Number.isFinite)||startedAt<0||endedAt<startedAt||activeMs<0||activeMs>endedAt-startedAt+1000||distanceM<0)throw Error('Estadísticas no válidas');
 return {user_id:uid,client_run_id:run.id,started_at:new Date(startedAt).toISOString(),ended_at:new Date(endedAt).toISOString(),active_seconds:Math.floor(activeMs/1000),distance_m:distanceM};
}
