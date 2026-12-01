export type Friendship={id:string;requester_id:string;recipient_id:string;status:'pending'|'accepted';created_at:string};
export function lookupUsername(text:string):string|null;
export function relationKind(row:Friendship|null|undefined,uid:string):'none'|'friend'|'outgoing'|'incoming';
export function otherRunner(row:Friendship,uid:string):string|null;
