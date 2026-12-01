import type {Finished} from './session';
export type BackupPayload={user_id:string;client_run_id:string;started_at:string;ended_at:string;active_seconds:number;distance_m:number};
export function backupPayload(run:Finished,uid:string):BackupPayload;
