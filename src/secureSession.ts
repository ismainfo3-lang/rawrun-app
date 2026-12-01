import * as SecureStore from 'expo-secure-store';
// Native Keychain: keep each value comfortably below legacy iOS payload limits.
// Commit the manifest only after every new chunk succeeds. No tokens in AsyncStorage.
const opts:SecureStore.SecureStoreOptions={keychainAccessible:SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY};
type Manifest={generation:string;count:number};
function parse(value:string|null):Manifest|null{
 if(!value)return null;
 const x=JSON.parse(value) as Manifest;
 if(!/^[a-z0-9-]+$/.test(x.generation)||!Number.isInteger(x.count)||x.count<1||x.count>128)throw Error('Invalid secure session manifest');
 return x;
}
const part=(key:string,m:Manifest,i:number)=>key+'.'+m.generation+'.'+i;
async function clean(key:string,m:Manifest|null){if(m)await Promise.allSettled(Array.from({length:m.count},(_,i)=>SecureStore.deleteItemAsync(part(key,m,i),opts)));}
let tail:Promise<unknown>=Promise.resolve();
function serial<T>(work:()=>Promise<T>):Promise<T>{const next=tail.catch(()=>{}).then(work);tail=next.catch(()=>{});return next;}
export const secureSession={
 getItem:(key:string)=>serial(async()=>{
  const m=parse(await SecureStore.getItemAsync(key,opts));if(!m)return null;
  const chunks=await Promise.all(Array.from({length:m.count},(_,i)=>SecureStore.getItemAsync(part(key,m,i),opts)));
  if(chunks.some(x=>x===null))throw Error('Incomplete secure session');
  return chunks.join('');
 }),
 setItem:(key:string,value:string)=>serial(async()=>{
  const prev=parse(await SecureStore.getItemAsync(key,opts));
  const chars=Array.from(value),chunks:string[]=[];
  for(let i=0;i<chars.length;i+=400)chunks.push(chars.slice(i,i+400).join(''));
  if(!chunks.length)chunks.push('');
  if(chunks.length>128)throw Error('Session too large');
  const next={generation:Date.now().toString(36)+'-'+Math.random().toString(36).slice(2),count:chunks.length};
  try{
   for(let i=0;i<chunks.length;i++)await SecureStore.setItemAsync(part(key,next,i),chunks[i],opts);
   await SecureStore.setItemAsync(key,JSON.stringify(next),opts);
  }catch(e){await clean(key,next);throw e;}
  await clean(key,prev);
 }),
 removeItem:(key:string)=>serial(async()=>{
  const prev=parse(await SecureStore.getItemAsync(key,opts));
  await SecureStore.deleteItemAsync(key,opts);await clean(key,prev);
 })
};
