import React,{useEffect,useRef,useState} from 'react';
import {Alert,Pressable,StyleSheet,Text,TextInput,View} from 'react-native';
import type {SupabaseClient} from '@supabase/supabase-js';
import {Action,s} from './ui';
import {theme as t} from './theme';
import {COMMENT_LIMIT,commentBody} from './engagementRules.mjs';
import {addComment,editComment,fetchComments,fetchEngagement,removeComment,writeFire,type Comment,type Engagement} from './socialEngagement';

type Props={client:SupabaseClient;uid:string;active:boolean;summary:Engagement;disabled:boolean};

export function PostEngagement({client,uid,active,summary,disabled}:Props){
 const postId=summary.post_id;
 const [counts,setCounts]=useState(summary);
 const [thread,setThread]=useState<{items:Comment[];more:boolean}|null>(null);
 const [open,setOpen]=useState(false);
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState('');
 const [draft,setDraft]=useState('');
 const [editing,setEditing]=useState<string|null>(null);
 const lock=useRef(false);
 const pending=useRef<{body:string;nonce:string}|null>(null);
 useEffect(()=>{setCounts(summary);setThread(null);},[summary]);

 async function act(work:()=>Promise<void>){
  if(disabled||lock.current)return;
  lock.current=true;
  setBusy(true);
  setError('');
  try{await work();}
  catch(e){setError(e instanceof Error?e.message:'No se pudo completar. Comprueba tu conexión y vuelve a intentarlo.');}
  finally{lock.current=false;setBusy(false);}
 }
 async function refreshCounts(){
  const next=(await fetchEngagement(client,[postId])).get(postId);
  if(!next)throw Error('Esta publicación ya no está disponible.');
  setCounts(next);
 }
 async function loadComments(){
  setThread(await fetchComments(client,postId));
 }
 function toggleComments(){
  if(open){setOpen(false);return;}
  setOpen(true);
  void act(loadComments);
 }
 function loadOlder(){
  if(!thread?.more)return;
  const last=thread.items[thread.items.length-1];
  void act(async()=>{
   const page=await fetchComments(client,postId,last);
   setThread({items:[...thread.items,...page.items],more:page.more});
  });
 }
 function toggleFire(){
  if(!active)return;
  void act(async()=>{
   await writeFire(client,postId,uid,!counts.has_fire);
   await refreshCounts();
  });
 }
 function clearDraft(){
  setEditing(null);
  setDraft('');
  pending.current=null;
 }
 function saveComment(){
  if(!active)return;
  void act(async()=>{
   const body=commentBody(draft);
   if(editing){
    await editComment(client,postId,uid,editing,body);
   }else{
    if(pending.current?.body!==body){
     pending.current={body,nonce:Date.now().toString(36)+'-'+Math.random().toString(36).slice(2)};
    }
    await addComment(client,postId,uid,body,pending.current.nonce);
   }
   clearDraft();
   await Promise.all([loadComments(),refreshCounts()]);
  });
 }
 function confirmRemove(comment:Comment){
  Alert.alert('Eliminar comentario','¿Quieres eliminar tu comentario?',[
   {text:'Cancelar',style:'cancel'},
   {text:'Eliminar',style:'destructive',onPress:()=>{void act(async()=>{
    await removeComment(client,postId,uid,comment.id);
    if(editing===comment.id)clearDraft();
    await Promise.all([loadComments(),refreshCounts()]);
   });}},
  ]);
 }

 const blocked=disabled||busy;
 return <View style={styles.section}>
  <View style={styles.toolbar}>
   {active
    ? <Pressable onPress={toggleFire} disabled={blocked} accessibilityRole="button"
       accessibilityLabel={counts.has_fire?'Retirar fuego':'Dar fuego'}
       accessibilityValue={{text:`${counts.fire_count} fuegos`}}
       accessibilityState={{selected:counts.has_fire,disabled:blocked}}
       style={[styles.control,counts.has_fire&&styles.selected]}>
       <Text style={s.label}>🔥 {counts.fire_count}</Text>
      </Pressable>
    : <Text style={s.muted}>{counts.fire_count} fuegos</Text>}
   <Pressable onPress={toggleComments} disabled={blocked} accessibilityRole="button"
    accessibilityState={{expanded:open,disabled:blocked}} style={styles.control}>
    <Text style={s.label}>{counts.comment_count} {counts.comment_count===1?'comentario':'comentarios'}</Text>
   </Pressable>
  </View>
  {!!error&&<Text accessibilityRole="alert" style={s.error}>{error}</Text>}
  {open&&<>
   {thread===null
    ? busy?<Text style={s.muted}>Cargando comentarios…</Text>:<Action label="Cargar comentarios" kind="outline" disabled={blocked} onPress={()=>{void act(loadComments);}}/>
    : thread.items.length===0?<Text style={s.muted}>Todavía no hay comentarios.</Text>
    : thread.items.map(item=><View key={item.id} style={styles.comment}>
      <Text style={s.label}>{item.displayName}</Text>
      <Text style={s.body}>{item.body}</Text>
      {active&&item.author_id===uid&&<View style={styles.toolbar}>
       <Pressable style={styles.smallControl} accessibilityRole="button" disabled={blocked} onPress={()=>{setEditing(item.id);setDraft(item.body);}}><Text style={s.link}>Editar</Text></Pressable>
       <Pressable style={styles.smallControl} accessibilityRole="button" disabled={blocked} onPress={()=>confirmRemove(item)}><Text style={s.error}>Eliminar</Text></Pressable>
      </View>}
     </View>)}
   {thread?.more&&<Action label="Cargar comentarios anteriores" kind="outline" disabled={blocked} onPress={loadOlder}/>}
   {active&&<View style={styles.section}>
    <TextInput multiline editable={!blocked}
     accessibilityLabel={editing?'Editar comentario':'Escribir comentario'}
     placeholder="Escribe un comentario" placeholderTextColor={t.mist}
     maxLength={COMMENT_LIMIT*2} style={[s.input,styles.input]} value={draft} onChangeText={setDraft}/>
    <Action label={editing?'Guardar comentario':'Publicar comentario'} disabled={blocked||!draft.trim()} onPress={saveComment}/>
    {!!editing&&<Action label="Cancelar edición del comentario" kind="outline" disabled={blocked} onPress={clearDraft}/>}
   </View>}
  </>}
 </View>;
}

const styles=StyleSheet.create({
 section:{gap:10},
 toolbar:{flexDirection:'row',flexWrap:'wrap',alignItems:'center',gap:8},
 control:{minHeight:44,justifyContent:'center',borderRadius:10,paddingHorizontal:12,backgroundColor:t.stone},
 selected:{backgroundColor:t.signal},
 smallControl:{minHeight:44,justifyContent:'center',paddingHorizontal:6},
 comment:{borderTopWidth:StyleSheet.hairlineWidth,borderColor:t.stone,paddingTop:10,gap:3},
 input:{minHeight:72,paddingVertical:10,textAlignVertical:'top'},
});
