import type {SupabaseClient} from '@supabase/supabase-js';

const FIRES='raw_moment_fires';
const COMMENTS='raw_moment_comments';
const PAGE_SIZE=20;

export type Engagement={post_id:string;fire_count:number;has_fire:boolean;comment_count:number};
type CommentRow={id:string;author_id:string;body:string;created_at:string};
export type Comment=CommentRow&{displayName:string};

export async function fetchEngagement(client:SupabaseClient,ids:string[]){
 const summaries=new Map<string,Engagement>();
 if(!ids.length)return summaries;
 const {data,error}=await client.rpc('raw_moment_engagement',{post_ids:ids});
 if(error)throw error;
 for(const row of (data??[]) as Engagement[])summaries.set(row.post_id,row);
 return summaries;
}

export async function fetchComments(client:SupabaseClient,postId:string,olderThan?:Comment){
 let query=client.from(COMMENTS).select('id,author_id,body,created_at')
  .eq('post_id',postId).order('created_at',{ascending:false}).order('id',{ascending:false}).limit(PAGE_SIZE+1);
 if(olderThan)query=query.or(`created_at.lt.${olderThan.created_at},and(created_at.eq.${olderThan.created_at},id.lt.${olderThan.id})`);
 const {data,error}=await query;
 if(error)throw error;
 const rows=(data??[]).slice(0,PAGE_SIZE);
 if(!rows.length)return {items:[],more:false};
 const {data:authors,error:lookupError}=await client.from('runner_directory').select('id,display_name')
  .in('id',[...new Set(rows.map(row=>row.author_id))]);
 if(lookupError)throw lookupError;
 const names=new Map((authors??[]).map(author=>[author.id,author.display_name]));
 return {
  items:rows.map(row=>({...row,displayName:names.get(row.author_id)??'Corredor'})),
  more:(data?.length??0)>PAGE_SIZE,
 };
}

export async function writeFire(client:SupabaseClient,postId:string,authorId:string,on:boolean){
 if(!on){
  const {error}=await client.from(FIRES).delete().eq('post_id',postId).eq('author_id',authorId);
  if(error)throw error;
  return;
 }
 const {error}=await client.from(FIRES).insert({post_id:postId,author_id:authorId});
 if(error&&error.code!=='23505')throw error;
}

export async function addComment(client:SupabaseClient,postId:string,authorId:string,body:string,nonce:string){
 const {error}=await client.from(COMMENTS).insert({post_id:postId,author_id:authorId,body,client_nonce:nonce});
 if(error&&error.code!=='23505')throw error;
}

export async function editComment(client:SupabaseClient,postId:string,authorId:string,id:string,body:string){
 const {data,error}=await client.from(COMMENTS).update({body}).eq('id',id)
  .eq('post_id',postId).eq('author_id',authorId).select('id').maybeSingle();
 if(error||!data)throw Error('El comentario ya no está disponible para editar.');
}

export async function removeComment(client:SupabaseClient,postId:string,authorId:string,id:string){
 const {error}=await client.from(COMMENTS).delete().eq('id',id).eq('post_id',postId).eq('author_id',authorId);
 if(error)throw error;
}

export function engagementApi(client:SupabaseClient){
 return {
  fetchEngagement:(ids:string[])=>fetchEngagement(client,ids),
  fetchComments:(postId:string,olderThan?:Comment)=>fetchComments(client,postId,olderThan),
  writeFire:(postId:string,uid:string,on:boolean)=>writeFire(client,postId,uid,on),
  addComment:(postId:string,uid:string,body:string,nonce:string)=>addComment(client,postId,uid,body,nonce),
  editComment:(postId:string,uid:string,id:string,body:string)=>editComment(client,postId,uid,id,body),
  removeComment:(postId:string,uid:string,id:string)=>removeComment(client,postId,uid,id),
 };
}

export type EngagementApi=ReturnType<typeof engagementApi>;
