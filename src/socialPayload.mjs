import {backupPayload} from './backupPayload.mjs';
export const DAY=86400000;
export function postPayload(run,uid,audience){
 const p=backupPayload(run,uid);
 if(!run.momentPhotos||!['friends','community'].includes(audience))throw Error('Selecciona una carrera con dos fotos y una audiencia válida');
 const files=[run.momentPhotos.back,run.momentPhotos.front];
 if(files.some(f=>typeof f!=='string'||! /^[a-zA-Z0-9-]+\.jpg$/.test(f)||!f.startsWith(run.id+'-')))throw Error('Fotos no válidas');
 return {author_id:uid,client_run_id:p.client_run_id,distance_m:p.distance_m,active_seconds:p.active_seconds,audience};
}
export function photoPaths(uid,id){
 if(!/^[a-f0-9-]{36}$/.test(uid)||! /^[a-zA-Z0-9-]{1,120}$/.test(id)||id.startsWith('dev-'))throw Error('Identificador no válido');
 return [uid+'/'+id+'/back.jpg',uid+'/'+id+'/front.jpg'];
}
export function isActivePost(post,now){const stamp=Date.parse(post.published_at);return Number.isFinite(stamp)&&stamp+DAY>now;}
