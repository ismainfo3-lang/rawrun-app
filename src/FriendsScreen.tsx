import React,{useEffect,useRef,useState} from 'react';
import {Alert,Modal,Pressable,SafeAreaView,ScrollView,Text,TextInput,View} from 'react-native';
import type {Session,SupabaseClient} from '@supabase/supabase-js';
import {supabase} from './backend';
import {Action,s,FrameMark} from './ui';
import {theme as t} from './theme';
import {lookupUsername,relationKind,otherRunner,type Friendship} from './friendRules.mjs';
type Runner={id:string;username:string;display_name:string};
type Profile=Runner&{adult_confirmed:boolean};
const directoryCols='id,username,display_name';
const profileCols=`${directoryCols},adult_confirmed` as const;
const friendCols='id,requester_id,recipient_id,status,created_at';
function errorText(e:unknown){
 const x=e as {code?:string;message?:string};
 if(x?.code==='23505')return 'Ya existe una solicitud entre vosotros. Actualiza la lista.';
 if(x?.code==='23503')return 'El corredor ya no está disponible o ha cambiado su perfil. Actualiza.';
 if(x?.code==='42501')return 'No tienes permiso para esta acción. Comprueba tu cuenta.';
 return e instanceof Error?e.message:'No se pudo completar. Comprueba Internet y reintenta.';
}
export function FriendsScreen({onClose}:{onClose:()=>void}){
 const [session,setSession]=useState<Session|null>(null),[loaded,setLoaded]=useState(false),[busy,setBusy]=useState(false);
 useEffect(()=>{
  if(!supabase){setLoaded(true);return;}
  const {data:{subscription}}=supabase.auth.onAuthStateChange((_event,next)=>{setSession(next);setLoaded(true);});
  return()=>subscription.unsubscribe();
 },[]);
 return <Modal visible animationType="slide" presentationStyle="fullScreen" onRequestClose={()=>{if(!busy)onClose();}}>
 <SafeAreaView style={s.safe}><View style={s.modalHeader}><Text style={s.micro}>RAW / FRIENDS</Text><Pressable disabled={busy} onPress={onClose} style={s.close}><Text style={s.label}>Cerrar</Text></Pressable></View>
 <ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
 <Text style={s.display}>Tu gente.</Text><Text style={s.body}>Cada carrera, una conexión.</Text>
 {!loaded?<Text style={s.muted}>Comprobando cuenta…</Text>:!supabase||!session?<View style={s.empty}><Text style={s.h2}>Inicia sesión.</Text><Text style={s.muted}>Abre Cuenta e inicio de sesión desde Perfil para conectar con otros corredores.</Text></View>:<FriendsBody key={session.user.id} client={supabase} uid={session.user.id} onBusy={setBusy}/>}
 </ScrollView></SafeAreaView></Modal>;
}
function FriendsBody({client,uid,onBusy}:{client:SupabaseClient;uid:string;onBusy:(v:boolean)=>void}){
 const [profile,setProfile]=useState<Profile|null>(null),[joined,setJoined]=useState(false),[loaded,setLoaded]=useState(false);
 const [rows,setRows]=useState<Friendship[]>([]),[people,setPeople]=useState<Record<string,Runner>>({});
 const [query,setQuery]=useState(''),[result,setResult]=useState<Runner|null>(null),[searched,setSearched]=useState(false);
 const [section,setSection]=useState<'Amigos'|'Recibidas'|'Enviadas'>('Amigos');
 const [busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');
 const lock=useRef(false),alive=useRef(true);
 useEffect(()=>{alive.current=true;void act(refresh);return()=>{alive.current=false;onBusy(false);};},[]);
 async function checkedUser(){const {data,error}=await client.auth.getUser();if(error||data.user?.id!==uid)throw Error('Sesión no disponible o modificada.');}
 async function refresh(){
  await checkedUser();
  const {data:p,error:pe}=await client.from('profiles').select(profileCols).eq('id',uid).maybeSingle();
  if(pe)throw pe;
  const {data:own,error:oe}=await client.from('runner_directory').select(directoryCols).eq('id',uid).maybeSingle();
  if(oe)throw oe;
  const {data:links,error:le}=await client.from('friendships').select(friendCols).or('requester_id.eq.'+uid+',recipient_id.eq.'+uid).order('created_at',{ascending:false}).limit(100);
  if(le)throw le;
  const next=(links??[]) as Friendship[];
  const ids=[...new Set(next.map(r=>otherRunner(r,uid)).filter((id):id is string=>!!id))];
  const mapping:Record<string,Runner>={};
  if(ids.length){
   const {data:d,error:de}=await client.from('runner_directory').select(directoryCols).in('id',ids);
   if(de)throw de;
   for(const runner of (d??[]) as Runner[])mapping[runner.id]=runner;
  }
  if(alive.current){setProfile(p as Profile|null);setJoined(!!own);setRows(next);setPeople(mapping);setLoaded(true);}
 }
 async function act(work:()=>Promise<void>){
  if(lock.current)return;
  lock.current=true;setBusy(true);onBusy(true);setError('');setNotice('');
  try{await work();}catch(e){if(alive.current)setError(errorText(e));}
  finally{lock.current=false;if(alive.current){setBusy(false);onBusy(false);}}
 }
 function join(){
  Alert.alert('Aparecer en Comunidad','Otros usuarios registrados con perfil adulto podrán consultar tu nombre visible y tu @usuario. Tu correo, carreras, ubicación y fotos siguen privados. ¿Quieres participar?',[
   {text:'Cancelar',style:'cancel'},{text:'Participar',onPress:()=>{if(alive.current)void act(async()=>{
    await checkedUser();
    const {data:p,error:pe}=await client.from('profiles').select(profileCols).eq('id',uid).single();
    if(pe||!p?.adult_confirmed)throw Error('Completa tu perfil online primero.');
    const {error}=await client.from('runner_directory').insert({id:uid,username:p.username,display_name:p.display_name});
    if(error&&error.code!=='23505')throw error;
    await refresh();setNotice('Ya puedes buscar corredores y recibir solicitudes.');
   });}}
  ]);
 }
 function leave(){
  Alert.alert('Salir de Comunidad','Tu nombre dejará de aparecer. Se eliminarán tus amistades y solicitudes actuales. No se borrarán tu cuenta ni tus carreras.',[
   {text:'Cancelar',style:'cancel'},{text:'Salir',style:'destructive',onPress:()=>{if(alive.current)void act(async()=>{
    await checkedUser();
    const {error}=await client.from('runner_directory').delete().eq('id',uid);
    if(error)throw error;
    setResult(null);setSearched(false);await refresh();setNotice('Has salido del directorio.');
   });}}
  ]);
 }
 function search(){
  const username=lookupUsername(query);if(!username){setError('Escribe un @usuario válido, de 3 a 24 caracteres.');return;}
  void act(async()=>{
   await checkedUser();setResult(null);setSearched(false);
   const {data,error}=await client.from('runner_directory').select(directoryCols).eq('username',username).neq('id',uid).maybeSingle();
   if(error)throw error;
   if(alive.current){setResult(data as Runner|null);setSearched(true);}
  });
 }
 function request(r:Runner){void act(async()=>{
  await checkedUser();
  const {error}=await client.from('friendships').insert({requester_id:uid,recipient_id:r.id});
  if(error)throw error;
  await refresh();setNotice('Solicitud enviada.');
 });}
 function accept(r:Friendship){void act(async()=>{
  await checkedUser();
  const {data,error}=await client.from('friendships').update({status:'accepted'}).eq('id',r.id).eq('recipient_id',uid).eq('status','pending').select('id').maybeSingle();
  if(error)throw error;if(!data)throw Error('La solicitud ya no está disponible.');
  await refresh();setNotice('¡Ya sois amigos!');
 });}
 function remove(r:Friendship){
  const k=relationKind(r,uid),label=k==='friend'?'Eliminar amistad':k==='incoming'?'Rechazar solicitud':'Cancelar solicitud';
  Alert.alert(label,'¿Confirmas esta acción?',[
   {text:'Volver',style:'cancel'},{text:'Confirmar',style:'destructive',onPress:()=>{if(alive.current)void act(async()=>{
    await checkedUser();const {error}=await client.from('friendships').delete().eq('id',r.id);
    if(error)throw error;await refresh();setNotice('Lista actualizada.');
   });}}
  ]);
 }
 const groups={Amigos:rows.filter(r=>relationKind(r,uid)==='friend'),Recibidas:rows.filter(r=>relationKind(r,uid)==='incoming'),Enviadas:rows.filter(r=>relationKind(r,uid)==='outgoing')};
 const resultLink=result?rows.find(r=>otherRunner(r,uid)===result.id):undefined;
 return <>
 {!!error&&<Text accessibilityRole="alert" style={s.error}>{error}</Text>}{!!notice&&<View style={s.signalSurface}><Text style={s.body}>{notice}</Text></View>}
 {!loaded?<><Text style={s.muted}>{busy?'Cargando comunidad…':'No se pudo cargar.'}</Text><Action label="Reintentar" disabled={busy} onPress={()=>{void act(refresh);}}/></>:!profile?.adult_confirmed?<View style={s.empty}><Text style={s.h2}>Completa tu perfil online.</Text><Text style={s.muted}>Necesitas un nombre de usuario y la declaración de mayoría de edad.</Text></View>:!joined?<View style={s.surface}><Text style={s.h2}>¿Te unes a la comunidad?</Text><Text style={s.muted}>Tu participación es voluntaria. Solo se mostrará tu nombre y @usuario a usuarios registrados con perfil adulto.</Text><Action label="Activar mi perfil social" disabled={busy} onPress={join} kind="signal"/></View>:<>
 <View style={s.surface}><Text style={s.micro}>BUSCAR CORREDORES</Text><TextInput style={s.input} placeholder="@usuario" autoCapitalize="none" autoCorrect={false} value={query} onChangeText={v=>{setQuery(v);setResult(null);setSearched(false);}} editable={!busy} maxLength={25} onSubmitEditing={search}/><Action label="Buscar" disabled={busy} onPress={search} kind="signal"/>
 {searched&&!result&&<Text style={s.muted}>No se encontró ese corredor. Comprueba su nombre de usuario y que haya activado su perfil social.</Text>}
 {result&&<><RunnerRow runner={result}/>{!resultLink?<Action label="Enviar solicitud" disabled={busy} onPress={()=>request(result)}/>:<Text style={s.micro}>{relationKind(resultLink,uid)==='friend'?'YA SOIS AMIGOS':relationKind(resultLink,uid)==='incoming'?'SOLICITUD RECIBIDA':'SOLICITUD ENVIADA'}</Text>}</>}
 </View>
 <View style={s.segment}>{(['Amigos','Recibidas','Enviadas'] as const).map(x=><Pressable key={x} accessibilityRole="button" accessibilityState={{selected:section===x}} onPress={()=>setSection(x)} style={[s.segmentItem,section===x&&s.segmentSelected]}><Text style={[s.micro,section===x&&{color:t.paper}]}>{x} · {groups[x].length}</Text></Pressable>)}</View>
 <Action label={busy?'Actualizando…':'Actualizar comunidad'} disabled={busy} onPress={()=>{void act(refresh);}} kind="outline"/>
 {groups[section].length===0?<View style={s.empty}><FrameMark size={45} color={t.mist}/><Text style={s.h2}>{section==='Amigos'?'Tu círculo empieza aquí.':'No hay solicitudes.'}</Text><Text style={s.muted}>Invita a alguien que ya tenga una cuenta RawRun.</Text></View>:groups[section].map(r=><View key={r.id} style={s.surface}><RunnerRow runner={people[otherRunner(r,uid)??'']}/>{section==='Recibidas'&&<Action label="Aceptar" disabled={busy} onPress={()=>accept(r)} kind="signal"/>}<Action label={section==='Amigos'?'Eliminar amistad':section==='Recibidas'?'Rechazar':'Cancelar solicitud'} disabled={busy} onPress={()=>remove(r)} kind="outline"/></View>)}
 <Text style={s.muted}>Se muestran hasta 100 relaciones recientes. No hay mensajería ni publicación de fotos todavía.</Text>
 <Action label="Salir del directorio" disabled={busy} onPress={leave} kind="outline"/>
 </>}
 </>;
}
function RunnerRow({runner}:{runner?:Runner}){return <View style={{flexDirection:'row',alignItems:'center',gap:12}}><View style={s.avatarSmall}><Text style={s.avatarText}>{runner?.display_name.slice(0,1).toUpperCase()??'R'}</Text></View><View style={{flex:1}}><Text style={s.label}>{runner?.display_name??'Corredor'}</Text>{runner&&<Text style={s.muted}>@{runner.username}</Text>}</View></View>;}
