export function lookupUsername(text){const value=text.trim().replace(/^@/,'').toLowerCase();return /^[a-z0-9_]{3,24}$/.test(value)?value:null;}
export function relationKind(row,uid){
 if(!row||row.requester_id!==uid&&row.recipient_id!==uid)return 'none';
 if(row.status==='accepted')return 'friend';
 if(row.status!=='pending')return 'none';
 return row.requester_id===uid?'outgoing':'incoming';
}
export function otherRunner(row,uid){return row.requester_id===uid?row.recipient_id:row.recipient_id===uid?row.requester_id:null;}
