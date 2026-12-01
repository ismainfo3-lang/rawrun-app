import 'react-native-url-polyfill/auto';
import {useEffect} from 'react';
import {AppState} from 'react-native';
import {createClient,processLock} from '@supabase/supabase-js';
import {secureSession} from './secureSession';
const url=process.env.EXPO_PUBLIC_SUPABASE_URL;
const key=process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
// Fail closed: never permit an accidental connection to an old project or a secret key.
export const supabase=url==='https://hpdbjcpmtmwaszhtenyu.supabase.co'&&key?.startsWith('sb_publishable_')?createClient(url,key,{
 auth:{storage:secureSession,autoRefreshToken:true,persistSession:true,detectSessionInUrl:false,lock:processLock}
}):null;
export function useAuthRefresh(){
 useEffect(()=>{
  if(!supabase)return;
  const client=supabase;
  const sync=(state:string)=>{if(state==='active')void client.auth.startAutoRefresh();else void client.auth.stopAutoRefresh();};
  sync(AppState.currentState);
  const listener=AppState.addEventListener('change',sync);
  return()=>{listener.remove();void client.auth.stopAutoRefresh();};
 },[]);
}
