import React,{useEffect,useRef,useState} from 'react';
import {Alert,Modal,Pressable,SafeAreaView,ScrollView,Text,View} from 'react-native';
import type {Session,SupabaseClient} from '@supabase/supabase-js';
import {supabase} from './backend';
import {readState,updateState,subscribe,type Finished} from './session';
import {backupPayload} from './backupPayload.mjs';
import {Action,s} from './ui';
import {formatTime,formatPace} from './run.mjs';

type RemoteRun={id:string;client_run_id:string|null;started_at:string;ended_at:string;active_seconds:number;distance_m:number};
const cols='id,client_run_id,started_at,ended_at,active_seconds,distance_m';
export function BackupScreen({onClose}:{onClose:()=>void}){
 const [session,setSession]=useState<Session|null>(null),[loaded,setLoaded]=useState(false);
 const [busy,setBusy]=useState(false);
 useEffect(()=>{
  if(!supabase){setLoaded(true);return;}
  const {data:{subscription}}=supabase.auth.onAuthStateChange((_event,next)=>{setSession(next);setLoaded(true);});
  return()=>subscription.unsubscribe();
 },[]);
 return <Modal visible animationType="slide" presentationStyle="fullScreen" onRequestClose={()=>{if(!busy)onClose();}}>
 <SafeAreaView style={s.safe}><View style={s.modalHeader}><Text style={s.micro}>RAW / CLOUD</Text><Pressable disabled={busy} onPress={onClose} style={s.close}><Text style={s.label}>Cerrar</Text></Pressable></View>
 <ScrollView contentContainerStyle={s.content}>
 <Text style={s.display}>Tu copia.</Text><Text style={s.body}>Solo fecha, tiempo activo y distancia. Ni coordenadas ni fotos. No aparece en la comunidad.</Text>
 {!loaded?<Text style={s.muted}>Comprobando cuenta…</Text>:!session||!supabase?<View style={s.empty}><Text style={s.h2}>Inicia sesión primero.</Text><Text style={s.muted}>Abre Cuenta e inicio de sesión desde Perfil.</Text></View>:<BackupBody key={session.user.id} client={supabase} uid={session.user.id} email={session.user.email??'Tu cuenta'} onBusy={setBusy}/>}
 <Text style={s.muted}>El diario original continúa en este dispositivo. Las copias se consultan aquí, no se suman dos veces a tus estadísticas.</Text>
 </ScrollView></SafeAreaView></Modal>;
}
function BackupBody({client,uid,email,onBusy}:{client:SupabaseClient;uid:string;email:string;onBusy:(v:boolean)=>void}){
 const [history,setHistory]=useState<Finished[]>([]),[remote,setRemote]=useState<RemoteRun[]>([]);
 const [localReady,setLocalReady]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');
 const lock=useRef(false),alive=useRef(true);
 useEffect(()=>{
  alive.current=true;
  const unsub=subscribe(state=>{if(alive.current)setHistory(state.history);});
  void readState().then(state=>{if(alive.current){setHistory(state.history);setLocalReady(true);}}).catch(()=>{if(alive.current)setError('No se pudo leer el diario local.');});
  void act(async()=>{await refresh();});
  return()=>{alive.current=false;unsub();onBusy(false);};
 },[]);
 async function checkedUser(){
  const {data,error}=await client.auth.getUser();
  if(error||data.user?.id!==uid)throw Error('Sesión no disponible o modificada.');
 }
 async function refresh(){
  await checkedUser();
  const {data,error}=await client.from('runs').select(cols).eq('user_id',uid).order('started_at',{ascending:false}).limit(100);
  if(error)throw error;
  if(alive.current)setRemote((data??[]) as RemoteRun[]);
 }
 async function act(work:()=>Promise<void>){
  if(lock.current)return;
  lock.current=true;setBusy(true);onBusy(true);setError('');setNotice('');
  try{await work();}catch(e){if(alive.current)setError(e instanceof Error?e.message:'No se pudo conectar. Reintenta sin borrar tus datos.');}
  finally{lock.current=false;if(alive.current){setBusy(false);onBusy(false);}}
 }
 function copy(run:Finished){
  if(!localReady||lock.current||!alive.current)return;
  Alert.alert('Guardar copia privada',`Vincular esta carrera a ${email}. Solo se subirán fecha, tiempo y distancia. Esta vinculación no se puede transferir a otra cuenta desde este dispositivo.`,[
    {text:'Cancelar',style:'cancel'},
    {text:'Confirmar copia',onPress:()=>{if(alive.current)void act(async()=>{
      await checkedUser();
      // Persist ownership before attempting network transfer; a failed network request can be retried safely.
      let selected:Finished|undefined;
      await updateState(state=>{
        const found=state.history.find(r=>r.id===run.id);
        if(!found)throw Error('La carrera ya no está disponible.');
        backupPayload(found,uid);
        selected={...found,backupOwner:uid};
        return {...state,history:state.history.map(r=>r.id===run.id?selected!:r)};
      });
      if(!selected)throw Error('No se pudo vincular la carrera.');
      await checkedUser();
      const payload=backupPayload(selected,uid);
      const {error}=await client.from('runs').upsert(payload,{onConflict:'user_id,client_run_id',ignoreDuplicates:true});
      if(error)throw error;
      const {data:row,error:verify}=await client.from('runs').select('id').eq('user_id',uid).eq('client_run_id',payload.client_run_id).single();
      if(verify||!row)throw Error('Copia sin confirmar. Puedes reintentar sin duplicarla.');
      await updateState(state=>({...state,history:state.history.map(r=>r.id===run.id&&r.backupOwner===uid?{...r,backupConfirmedAt:Date.now()}:r)}));
      if(alive.current){await refresh();setNotice('Copia privada confirmada.');}
    });}}
  ]);
 }
 const ids=new Set(remote.map(r=>r.client_run_id));
 return <>
 <View style={s.surface}><Text style={s.micro}>CUENTA ACTUAL</Text><Text style={s.label}>{email}</Text></View>
 {!!error&&<Text style={s.error}>{error}</Text>}{!!notice&&<Text style={s.body}>{notice}</Text>}
 <Action label={busy?'Comprobando…':'Actualizar copias online'} disabled={busy} onPress={()=>{void act(refresh);}} kind="signal"/>
 <Text style={s.h2}>Diario de este iPhone</Text>
 {!localReady?<Text style={s.muted}>Cargando…</Text>:history.length===0?<Text style={s.muted}>Todavía no tienes carreras guardadas.</Text>:history.map(r=>{
  const foreign=!!r.backupOwner&&r.backupOwner!==uid;
  const confirmed=ids.has(r.id);
  return <View style={s.surface} key={r.id}><Text style={s.micro}>{new Date(r.startedAt).toLocaleDateString('es-ES')}</Text><Text style={s.h2}>{(r.distanceM/1000).toFixed(2)} km</Text><Text style={s.muted}>{formatTime(r.activeMs)} · {formatPace(r.activeMs,r.distanceM)} /km</Text>
  <Text style={s.micro}>{foreign?'VINCULADA A OTRA CUENTA':confirmed?'COPIA ONLINE CONFIRMADA':r.backupOwner===uid?'VINCULADA · REINTENTABLE':'SOLO LOCAL'}</Text>
  {!foreign&&!confirmed&&<Action label={r.backupOwner?'Reintentar copia':'Guardar copia privada'} disabled={busy} onPress={()=>copy(r)} kind="outline"/>}</View>;
 })}
 <Text style={s.h2}>Copias de tu cuenta</Text>
 {remote.length===0?<Text style={s.muted}>No hay copias cargadas.</Text>:remote.map(r=><View key={r.id} style={s.surface}><Text style={s.micro}>{new Date(r.started_at).toLocaleDateString('es-ES')}</Text><Text style={s.h2}>{(r.distance_m/1000).toFixed(2)} km</Text><Text style={s.muted}>{formatTime(r.active_seconds*1000)} · {formatPace(r.active_seconds*1000,r.distance_m)} /km</Text></View>)}
 <Text style={s.muted}>Se muestran hasta las 100 copias más recientes. No se descargan recorridos ni imágenes.</Text>
 </>;
}
