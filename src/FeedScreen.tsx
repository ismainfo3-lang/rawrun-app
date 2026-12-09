import React,{useEffect,useMemo,useRef,useState} from 'react';
import {Alert,AppState,Modal,Pressable,RefreshControl,SafeAreaView,ScrollView,Text,View} from 'react-native';
import type {Session,SupabaseClient} from '@supabase/supabase-js';
import {supabase} from './backend';
import {PostEngagement} from './PostEngagement';
import {engagementApi,type Engagement} from './socialEngagement';
import {FEED_PAGE_SIZE,mergeFeedItems,sliceFeedPage,type FeedCursor} from './feedPagination.mjs';
import {Action,s,FrameMark} from './ui';
import {theme as t} from './theme';
import {StudioFrame,StudioEditor} from './RawStudio';
import {DEFAULT_FRAME,normalizeFrame,type FrameLayout} from './studioLayout.mjs';
import {photoUri} from './momentMedia';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {readState,updateState,subscribe,type Finished} from './session';
import {formatTime} from './run.mjs';
import {DAY,postPayload,photoPaths,isActivePost,type Audience} from './socialPayload.mjs';
import {BUCKET,uploadPhoto,signPostPhotos} from './socialMedia';
type Post=FrameLayout&{id:string;author_id:string;client_run_id:string;distance_m:number;active_seconds:number;audience:Audience;published_at:string};
type Runner={id:string;username:string;display_name:string};
type Card=Post&{author?:Runner;back?:string|null;front?:string|null;engagement?:Engagement};
type FeedSection='Amigos'|'Explorar'|'Recuerdos';
type FeedPage={items:Card[];cursor:FeedCursor|null};
const emptyPages:Record<FeedSection,FeedPage>={
 Amigos:{items:[],cursor:null},Explorar:{items:[],cursor:null},Recuerdos:{items:[],cursor:null},
};
const cols='id,author_id,client_run_id,distance_m,active_seconds,audience,published_at,frame_style,frame_primary,frame_ratio,frame_corner,frame_fit,frame_stats';
export function FeedScreen({onClose}:{onClose:()=>void}){
 const [session,setSession]=useState<Session|null>(null),[loaded,setLoaded]=useState(false),[busy,setBusy]=useState(false);
 useEffect(()=>{
  if(!supabase){setLoaded(true);return;}
  const {data:{subscription}}=supabase.auth.onAuthStateChange((_event,next)=>{setSession(next);setLoaded(true);});
  return()=>subscription.unsubscribe();
 },[]);
 return <Modal visible animationType="slide" presentationStyle="fullScreen" onRequestClose={()=>{if(!busy)onClose();}}>
 <SafeAreaView style={s.safe}><View style={s.modalHeader}><Text style={s.micro}>RAW / FEED</Text><Pressable disabled={busy} accessibilityRole="button" accessibilityLabel="Cerrar" onPress={onClose} style={s.close}><Text style={s.label}>Cerrar</Text></Pressable></View>
 {session&&supabase
  ? <FeedBody key={session.user.id} client={supabase} uid={session.user.id} email={session.user.email??'Tu cuenta'} onBusy={setBusy}/>
  : <ScrollView contentContainerStyle={s.content}>
     <FeedTitle/>
     {!loaded
      ? <Text style={s.muted}>Comprobando cuenta…</Text>
      : <View style={s.empty}><Text style={s.h2}>Inicia sesión.</Text><Text style={s.muted}>Ve a Perfil &gt; Cuenta e inicio de sesión.</Text></View>}
    </ScrollView>}
 </SafeAreaView></Modal>;
}
function FeedTitle(){
 return <><Text style={s.display}>Raw Moments.</Text><Text style={s.body}>Una carrera. Dos miradas.</Text></>;
}
function FeedBody({client,uid,email,onBusy}:{client:SupabaseClient;uid:string;email:string;onBusy:(v:boolean)=>void}){
 const api=useMemo(()=>engagementApi(client),[client]);
 const [pulling,setPulling]=useState(false);
 const [joined,setJoined]=useState(false),[loaded,setLoaded]=useState(false);
 const [history,setHistory]=useState<Finished[]>([]);
 const [pages,setPages]=useState(emptyPages);
 const [friendIds,setFriendIds]=useState<string[]>([]);
 const [knownPublished,setKnownPublished]=useState<string[]>([]);
 const [section,setSection]=useState<FeedSection|'Publicar'>('Amigos');
 const [audience,setAudience]=useState<Audience>('friends'),[selected,setSelected]=useState<string|null>(null);
 const [layout,setLayout]=useState<FrameLayout>({...DEFAULT_FRAME});
 const [editId,setEditId]=useState<string|null>(null),[editLayout,setEditLayout]=useState<FrameLayout>({...DEFAULT_FRAME});
 const [busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState(''),[now,setNow]=useState(Date.now());
 const lock=useRef(false),alive=useRef(true);
 const layoutKey='rawrun.studio.v1.'+uid;
 useEffect(()=>{
  alive.current=true;
  const unsub=subscribe(state=>{if(alive.current)setHistory(state.history);});
  void readState().then(state=>{if(alive.current)setHistory(state.history);}).catch(()=>{if(alive.current)setError('No se pudo leer el diario local.');});
  void act(async()=>{
   try {
    const saved=await AsyncStorage.getItem(layoutKey);
    if(saved&&alive.current)setLayout(normalizeFrame(JSON.parse(saved)));
   } catch {}
   if(alive.current)await refresh();
  });
  const tick=setInterval(()=>setNow(Date.now()),1000);
  const sub=AppState.addEventListener('change',state=>{if(state==='active'&&alive.current&&!lock.current){setPages(emptyPages);void act(refresh);}});
  return()=>{alive.current=false;unsub();clearInterval(tick);sub.remove();onBusy(false);};
 },[]);
 async function checkedUser(){const {data,error}=await client.auth.getUser();if(error||data.user?.id!==uid)throw Error('Sesión no disponible o modificada.');}
 async function readPage(view:FeedSection,friends:string[],cursor?:FeedCursor){
  let query=client.from('raw_moments').select(cols)
   .order('published_at',{ascending:false}).order('id',{ascending:false}).limit(FEED_PAGE_SIZE+1);
  if(view==='Recuerdos')query=query.eq('author_id',uid);
  else{
   query=query.gt('published_at',new Date(Date.now()-DAY).toISOString());
   if(view==='Amigos')query=query.in('author_id',[uid,...friends]);
   else query=query.eq('audience','community');
  }
  if(cursor)query=query.or(`published_at.lt.${cursor.published_at},and(published_at.eq.${cursor.published_at},id.lt.${cursor.id})`);
  const {data,error}=await query;
  if(error)throw error;
  return sliceFeedPage((data??[]) as Post[]);
 }
 async function hydrate(all:Post[]){
  const people:Record<string,Runner>={};
  if(all.length){
   const {data:d,error:de}=await client.from('runner_directory').select('id,username,display_name').in('id',[...new Set(all.map(p=>p.author_id))]);
   if(de)throw de;
   for(const runner of (d??[]) as Runner[])people[runner.id]=runner;
  }
  if(!alive.current)return [];
  const [signed,engagement]=await Promise.all([
   signPostPhotos(client,all,uid),
   api.fetchEngagement(all.map(p=>p.id)).catch(()=>null),
  ]);
  return all.map((p):Card=>({...p,author:people[p.author_id],...signed.get(p.id),engagement:engagement?.get(p.id)}));
 }
 async function refresh(){
  await checkedUser();
  const {data:own,error:ownError}=await client.from('runner_directory').select('id').eq('id',uid).maybeSingle();
  if(ownError)throw ownError;
  if(!own){
   if(alive.current){setJoined(false);setPages(emptyPages);setKnownPublished([]);setLoaded(true);}
   return;
  }
  const {data:links,error:linksError}=await client.from('friendships').select('requester_id,recipient_id')
   .eq('status','accepted').or('requester_id.eq.'+uid+',recipient_id.eq.'+uid);
  if(linksError)throw linksError;
  const friends=(links??[]).map(r=>r.requester_id===uid?r.recipient_id:r.requester_id);
  const [friendsPage,explorePage,archivePage,published]=await Promise.all([
   readPage('Amigos',friends),readPage('Explorar',friends),readPage('Recuerdos',friends),
   client.from('raw_moments').select('client_run_id').eq('author_id',uid)
    .order('published_at',{ascending:false}).limit(100),
  ]);
  if(published.error)throw published.error;
  const all=mergeFeedItems(mergeFeedItems(friendsPage.items,explorePage.items),archivePage.items);
  const cards=new Map((await hydrate(all)).map(card=>[card.id,card]));
  function pageWithCards(page:typeof friendsPage):FeedPage{
   return {items:page.items.map(post=>cards.get(post.id)??post),cursor:page.cursor};
  }
  if(alive.current){
   setPages({Amigos:pageWithCards(friendsPage),Explorar:pageWithCards(explorePage),Recuerdos:pageWithCards(archivePage)});
   setFriendIds(friends);
   setKnownPublished((published.data??[]).map(post=>post.client_run_id));
   setJoined(true);
   setLoaded(true);
  }
 }
 function loadMore(view:FeedSection){
  const cursor=pages[view].cursor;
  if(!cursor)return;
  void act(async()=>{
   await checkedUser();
   const page=await readPage(view,friendIds,cursor);
   const cards=await hydrate(page.items);
   if(alive.current)setPages(current=>({
    ...current,[view]:{items:mergeFeedItems(current[view].items,cards),cursor:page.cursor},
   }));
  });
 }
 async function act(work:()=>Promise<void>){
  if(lock.current)return;
  lock.current=true;setBusy(true);onBusy(true);setError('');setNotice('');
  try{await work();}catch(e){if(alive.current)setError(e instanceof Error?e.message:'No se pudo completar. Comprueba Internet y reintenta.');}
  finally{lock.current=false;if(alive.current){setBusy(false);onBusy(false);}}
 }
 function pullToRefresh(){
  if(lock.current)return;
  setPulling(true);
  void act(refresh).finally(()=>{if(alive.current)setPulling(false);});
 }
 function publish(){
  if(!selected||!alive.current||lock.current)return;
  const runId=selected,choice=audience,frame=normalizeFrame(layout);
  Alert.alert('Publicar Raw Moment',`Con ${email}. Compartirás tus dos fotos, distancia y tiempo activo con ${choice==='friends'?'tus amigos':'los miembros de la comunidad'} durante 24 horas desde la publicación. No se subirá tu ruta GPS. Después quedará en tus recuerdos privados. ¿Confirmas?`,[
   {text:'Cancelar',style:'cancel'},{text:'Publicar',onPress:()=>{if(alive.current)void act(async()=>{
    await checkedUser();
    let run:Finished|undefined;
    await updateState(state=>{
     const found=state.history.find(r=>r.id===runId);
     if(!found)throw Error('La carrera ya no está disponible.');
     postPayload(found,uid,choice);
     run={...found,backupOwner:uid};
     return {...state,history:state.history.map(r=>r.id===runId?run!:r)};
    });
    if(!run||!run.momentPhotos)throw Error('No hay fotos disponibles');
    const pair=run.momentPhotos,payload=postPayload(run,uid,choice);
    await checkedUser();
    const {data:existing,error:ee}=await client.from('raw_moments').select('id').eq('author_id',uid).eq('client_run_id',runId).maybeSingle();
    if(ee)throw ee;
    if(existing){await refresh();setNotice('Este Raw Moment ya está publicado o archivado.');setSection('Recuerdos');return;}
    const [back,front]=photoPaths(uid,runId);
    await uploadPhoto(client,pair.back,back);
    await checkedUser();await uploadPhoto(client,pair.front,front);
    await checkedUser();
    const {error}=await client.from('raw_moments').insert({...payload,...frame});
    if(error&&error.code!=='23505')throw error;
    await AsyncStorage.setItem(layoutKey,JSON.stringify(frame)).catch(()=>{});
    setSelected(null);await refresh();setSection('Amigos');setNotice('Raw Moment publicado.');
   });}}
  ]);
 }
 function saveDesign(post:Post){
  const frame=normalizeFrame(editLayout);
  void act(async()=>{
   await checkedUser();
   const {data,error}=await client.from('raw_moments').update(frame).eq('id',post.id).eq('author_id',uid).select('id').maybeSingle();
   if(error||!data)throw Error('No se pudo actualizar el diseño.');
   setEditId(null);await refresh();setNotice('Diseño actualizado sin reiniciar las 24 horas.');
  });
 }
 function repair(post:Post){
  const original=history.find(r=>r.id===post.client_run_id&&r.backupOwner===uid&&r.momentPhotos);
  if(!original?.momentPhotos){setError('No están disponibles las fotos originales de esta cuenta en el iPhone.');return;}
  Alert.alert('Corregir orientación','Se volverán a subir tus fotos originales sin metadatos sensibles, conservando el diseño, la audiencia y la fecha de la publicación.',[
   {text:'Cancelar',style:'cancel'},{text:'Corregir',onPress:()=>{if(alive.current)void act(async()=>{
    await checkedUser();
    const local=(await readState()).history.find(r=>r.id===post.client_run_id&&r.backupOwner===uid&&r.momentPhotos);
    if(!local?.momentPhotos)throw Error('Original no disponible.');
    postPayload(local,uid,post.audience);
    const {data,error}=await client.from('raw_moments').select('id').eq('id',post.id).eq('author_id',uid).maybeSingle();
    if(error||!data)throw Error('Publicación no disponible.');
    const [back,front]=photoPaths(uid,post.client_run_id);
    await uploadPhoto(client,local.momentPhotos.back,back);
    await checkedUser();await uploadPhoto(client,local.momentPhotos.front,front);
    await refresh();setNotice('Fotos corregidas. Si ves una versión anterior, actualiza después de que caduque la caché.');
   });}}
  ]);
 }
 function remove(post:Post){
  Alert.alert('Retirar publicación','Se eliminará el Raw Moment de la comunidad y del archivo online. Tu carrera y fotos locales se conservarán. Las copias ya descargadas por otros usuarios no se pueden recuperar.',[
   {text:'Cancelar',style:'cancel'},{text:'Retirar',style:'destructive',onPress:()=>{if(alive.current)void act(async()=>{
    await checkedUser();
    const {error}=await client.from('raw_moments').delete().eq('id',post.id).eq('author_id',uid);
    if(error)throw error;
    const {error:mediaError}=await client.storage.from(BUCKET).remove(photoPaths(uid,post.client_run_id));
    await refresh();setNotice(mediaError?'Publicación retirada. Queda pendiente limpiar los archivos privados.':'Publicación retirada.');
   });}}
  ]);
 }
 const currentPage=section==='Publicar'?null:pages[section];
 const visible=(currentPage?.items??[]).filter(post=>section==='Recuerdos'||isActivePost(post,now));
 const publishedIds=new Set([...knownPublished,...pages.Recuerdos.items.map(post=>post.client_run_id)]);
 const eligible=history.filter(r=>r.momentPhotos&&!r.id.startsWith('dev-')&&(!r.backupOwner||r.backupOwner===uid)&&!publishedIds.has(r.id));
 const chosen=eligible.find(r=>r.id===selected);
 return <ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled"
  refreshControl={<RefreshControl refreshing={pulling} onRefresh={pullToRefresh} tintColor={t.ink}/>}>
 <FeedTitle/>
 {!!error&&<Text accessibilityRole="alert" style={s.error}>{error}</Text>}{!!notice&&<View style={s.signalSurface}><Text style={s.body}>{notice}</Text></View>}
 {!loaded?<><Text style={s.muted}>{busy?'Cargando momentos…':'No se pudo cargar.'}</Text><Action label="Reintentar" disabled={busy} onPress={()=>{void act(refresh);}}/></>:!joined?<View style={s.empty}><Text style={s.h2}>Activa tu perfil social.</Text><Text style={s.muted}>Ve a Comunidad &gt; Amigos y solicitudes y participa voluntariamente.</Text></View>:<>
 <View style={s.segment}>{(['Amigos','Explorar','Recuerdos','Publicar'] as const).map(x=><Pressable key={x} disabled={busy} accessibilityRole="button" accessibilityState={{selected:section===x}} onPress={()=>setSection(x)} style={[s.segmentItem,section===x&&s.segmentSelected]}><Text style={[s.micro,section===x&&{color:t.paper}]}>{x}</Text></Pressable>)}</View>
 {section==='Publicar'?<>
 <Text style={s.h2}>Elige una carrera.</Text><Text style={s.muted}>Solo carreras reales con dos fotos guardadas en este iPhone.</Text>
 {eligible.length===0?<Text style={s.muted}>No hay carreras disponibles para publicar.</Text>:eligible.map(r=><Pressable key={r.id} disabled={busy} accessibilityRole="button" accessibilityState={{selected:selected===r.id}} onPress={()=>setSelected(r.id)} style={[s.surface,selected===r.id&&{backgroundColor:t.signal}]}><Text style={s.label}>{(r.distanceM/1000).toFixed(2)} km · {formatTime(r.activeMs)}</Text><Text style={s.muted}>{new Date(r.startedAt).toLocaleString('es-ES')}</Text></Pressable>)}
 {chosen?.momentPhotos&&<><StudioEditor photos={{back:photoUri(chosen.momentPhotos.back),front:photoUri(chosen.momentPhotos.front)}} layout={layout} metrics={{distanceM:chosen.distanceM,activeMs:chosen.activeMs}} onChange={setLayout} disabled={busy}/><Text style={s.label}>¿Quién puede verlo?</Text><View style={s.segment}>{(['friends','community'] as const).map(x=><Pressable key={x} disabled={busy} accessibilityRole="button" accessibilityState={{selected:audience===x}} onPress={()=>setAudience(x)} style={[s.segmentItem,audience===x&&s.segmentSelected]}><Text style={[s.label,audience===x&&{color:t.paper}]}>{x==='friends'?'Solo amigos':'Comunidad'}</Text></Pressable>)}</View><Text style={s.muted}>Visible 24 horas desde que publiques; después, solo tú. No incluyas información personal visible en las fotos.</Text><Action label={busy?'Publicando…':'Confirmar publicación'} disabled={busy} onPress={publish} kind="signal"/></>}
 </>:<>
 <Action label={busy?'Actualizando…':'Actualizar momentos'} disabled={busy} onPress={()=>{void act(refresh);}} kind="outline"/>
 {visible.length===0?<View style={s.empty}><FrameMark size={48} color={t.mist}/><Text style={s.h2}>{section==='Recuerdos'?'Tu archivo empieza aquí.':'Todavía no hay momentos.'}</Text><Text style={s.muted}>Comparte una carrera real desde Publicar o invita a un amigo.</Text></View>:visible.map(p=><View key={p.id} style={s.surface}>
 <View style={s.spread}><View style={{flex:1}}><Text style={s.label}>{p.author?.display_name??'Corredor'}</Text><Text style={s.muted}>{p.author?'@'+p.author.username:''}</Text></View><Text style={s.micro}>{isActivePost(p,now)?p.audience==='friends'?'AMIGOS':'COMUNIDAD':'ARCHIVADO'}</Text></View>
 {editId===p.id&&p.author_id===uid?<><StudioEditor photos={{back:p.back,front:p.front}} layout={editLayout} metrics={{distanceM:p.distance_m,activeMs:p.active_seconds*1000}} onChange={setEditLayout} disabled={busy}/><Action label="Guardar diseño" disabled={busy} onPress={()=>saveDesign(p)} kind="signal"/><Action label="Cancelar edición" disabled={busy} kind="outline" onPress={()=>setEditId(null)}/></>:<StudioFrame photos={{back:p.back,front:p.front}} layout={normalizeFrame(p)} metrics={{distanceM:p.distance_m,activeMs:p.active_seconds*1000}}/>}
 <Text style={s.micro}>{new Date(p.published_at).toLocaleString('es-ES')}</Text>
 {p.engagement&&<PostEngagement api={api} uid={uid} summary={p.engagement} active={isActivePost(p,now)} disabled={busy}/>}
 {p.author_id===uid&&<>{editId!==p.id&&<Action label="Editar diseño" disabled={busy} kind="outline" onPress={()=>{setEditId(p.id);setEditLayout(normalizeFrame(p));}}/>}{history.some(r=>r.id===p.client_run_id&&r.backupOwner===uid&&r.momentPhotos)&&<Action label="Corregir orientación de fotos" disabled={busy} kind="outline" onPress={()=>repair(p)}/>}<Action label="Retirar publicación" disabled={busy} onPress={()=>remove(p)} kind="outline"/></>}
 </View>)}
 {currentPage?.cursor&&<Action label="Cargar más momentos" disabled={busy} onPress={()=>loadMore(section)} kind="outline"/>}
 <Text style={s.muted}>Las imágenes usan enlaces temporales. Si no cargan, actualiza. En Amigos se incluyen tus propias publicaciones; Explorar muestra las de audiencia Comunidad.</Text>
 </>}
 </>}
 </ScrollView>;
}
