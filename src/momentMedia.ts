import * as FS from 'expo-file-system/legacy';
import type {MomentPhotos} from './run.mjs';
const folder='raw-moments/';
export function photoUri(path:string){return (FS.documentDirectory??'')+folder+path;}
export async function persistPair(id:string,back:string,front:string):Promise<MomentPhotos>{
 if(!FS.documentDirectory||! /^[a-zA-Z0-9-]+$/.test(id))throw Error('Invalid local media path');
 await FS.makeDirectoryAsync(FS.documentDirectory+folder,{intermediates:true});
 const prefix=id+'-'+Date.now()+'-'+Math.random().toString(36).slice(2);
 const pair={back:prefix+'-back.jpg',front:prefix+'-front.jpg',capturedAt:Date.now()};
 try{
  await FS.copyAsync({from:back,to:photoUri(pair.back)});
  await FS.copyAsync({from:front,to:photoUri(pair.front)});
  return pair;
 }catch(e){await deletePair(pair);throw e;}
}
export async function deletePair(pair:MomentPhotos){await Promise.allSettled([FS.deleteAsync(photoUri(pair.back),{idempotent:true}),FS.deleteAsync(photoUri(pair.front),{idempotent:true})]);}
