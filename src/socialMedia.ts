import * as FS from 'expo-file-system/legacy';
import type {SupabaseClient} from '@supabase/supabase-js';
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
export async function signPhoto(client:SupabaseClient,path:string){
 const {data,error}=await client.storage.from(BUCKET).createSignedUrl(path,60);
 if(error||!data?.signedUrl)return null;
 return data.signedUrl;
}
