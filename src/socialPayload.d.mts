import type {Finished} from './session';
export const DAY:number;
export type Audience='friends'|'community';
export function postPayload(run:Finished,uid:string,audience:Audience):{author_id:string;client_run_id:string;distance_m:number;active_seconds:number;audience:Audience};
export function photoPaths(uid:string,id:string):[string,string];
export function isActivePost(post:{published_at:string},now:number):boolean;
export function photoLinkLifetime(post:{author_id:string;published_at:string},uid:string,now:number):number;
