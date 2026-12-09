import * as FS from 'expo-file-system/legacy';
import type {SupabaseClient} from '@supabase/supabase-js';
import {photoLinkLifetime,photoPaths} from './socialPayload.mjs';
import {photoUri} from './momentMedia';
import {sanitizeJpegForUpload,decodeBase64} from './jpegPrivacy.mjs';
export const BUCKET='raw-moment-photos';
export async function uploadPhoto(client:SupabaseClient,local:string,path:string){
 const raw=await FS.readAsStringAsync(photoUri(local),{encoding:FS.EncodingType.Base64});
 if(raw.length>9_000_000)throw Error('La foto es demasiado grande para esta beta');
 const cleaned=sanitizeJpegForUpload(decodeBase64(raw));
 if(cleaned.byteLength>5242880)throw Error('La foto supera 5 MB');
 // Use an exact ArrayBuffer, never a Blob/FormData in React Native.
 const buffer=new ArrayBuffer(cleaned.byteLength);new Uint8Array(buffer).set(cleaned);
 const {error}=await client.storage.from(BUCKET).upload(path,buffer,{contentType:'image/jpeg',upsert:true,cacheControl:'60'});
 if(error)throw error;
}
type PostPhoto={id:string;author_id:string;client_run_id:string;published_at:string};
type SignedPair={back:string|null;front:string|null};

export async function signPostPhotos(client:SupabaseClient,posts:PostPhoto[],uid:string){
 const grouped=new Map<number,string[]>();
 const pathsById=new Map<string,[string,string]>();
 const now=Date.now();
 for(const post of posts){
  const ttl=photoLinkLifetime(post,uid,now);
  if(!ttl)continue;
  try {
   const paths=photoPaths(post.author_id,post.client_run_id);
   pathsById.set(post.id,paths);
   const group=grouped.get(ttl)??[];
   group.push(...paths);
   grouped.set(ttl,group);
  } catch {
   // Leave the card readable if its stored media paths are invalid.
  }
 }
 const bucket=client.storage.from(BUCKET);
 const urls=new Map<string,string>();
 await Promise.allSettled([...grouped].map(async ([ttl,paths])=>{
  const {data}=await bucket.createSignedUrls(paths,ttl);
  for(const item of data??[]){
   if(!item.error&&item.path&&item.signedUrl)urls.set(item.path,item.signedUrl);
  }
 }));
 const signed=new Map<string,SignedPair>();
 for(const [id,[back,front]] of pathsById){
  signed.set(id,{back:urls.get(back)??null,front:urls.get(front)??null});
 }
 return signed;
}
