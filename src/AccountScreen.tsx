import React,{useEffect,useRef,useState} from 'react';
import {Modal,Pressable,SafeAreaView,ScrollView,Text,TextInput,View,Switch} from 'react-native';
import type {Session,SupabaseClient} from '@supabase/supabase-js';
import {supabase} from './backend';
import {normalizeUsername,validateCredentials,validateProfile} from './authValidation.mjs';
import {Action,FrameMark,s} from './ui';
import {theme as t} from './theme';
type Profile={id:string;display_name:string;username:string;adult_confirmed:boolean;running_level:'beginner'|'intermediate'|'advanced';running_goal:'health'|'consistency'|'performance'};
const cols='id,display_name,username,adult_confirmed,running_level,running_goal';
function message(e:unknown){
 const x=e as {code?:string;message?:string;status?:number};
 if(x?.code==='23505')return 'Ese nombre de usuario ya está ocupado.';
 if(x?.code==='invalid_credentials')return 'Correo o contraseña incorrectos.';
 if(x?.code==='email_not_confirmed')return 'Confirma tu correo antes de iniciar sesión.';
 if(x?.code==='over_email_send_rate_limit'||x?.status===429)return 'Demasiados intentos. Espera antes de volver a probar.';
 if(x?.code==='email_address_not_authorized')return 'Este correo no está autorizado para las pruebas de envío de Supabase.';
 if(x?.code==='user_already_exists')return 'Ya existe una cuenta con ese correo. Prueba a iniciar sesión.';
 return 'No se pudo completar la operación. Revisa la conexión o vuelve a intentarlo.';
}
export function AccountScreen({onClose}:{onClose:()=>void}){
 return <Modal visible animationType="slide" presentationStyle="fullScreen" onRequestClose={onClose}><SafeAreaView style={s.safe}>
 <View style={s.modalHeader}><Text style={s.micro}>RAW / ACCOUNT</Text><Pressable accessibilityRole="button" onPress={onClose} style={s.close}><Text style={s.label}>Cerrar</Text></Pressable></View>
 <ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
 {supabase?<AccountForm client={supabase}/>:<><Text style={s.display}>Tu cuenta.</Text><Text style={s.body}>La conexión de desarrollo no está configurada. Pide a Codex que revise .env.local y reinicie Metro.</Text></>}
 <Text style={s.muted}>El diario de carreras de esta versión es local al dispositivo, no a la cuenta. Cerrar sesión no borra ni transfiere ese diario.</Text>
 </ScrollView></SafeAreaView></Modal>;
}
function AccountForm({client}:{client:SupabaseClient}){
 const [session,setSession]=useState<Session|null>(null),[loaded,setLoaded]=useState(false),[profile,setProfile]=useState<Profile|null>(null);
 const [mode,setMode]=useState<'login'|'signup'>('login'),[email,setEmail]=useState(''),[password,setPassword]=useState('');
 const [name,setName]=useState(''),[username,setUsername]=useState(''),[adult,setAdult]=useState(false);
 const [level,setLevel]=useState<Profile['running_level']>('beginner'),[goal,setGoal]=useState<Profile['running_goal']>('health');
 const [busy,setBusy]=useState(false),[fetching,setFetching]=useState(false),[fetchError,setFetchError]=useState(false),[retry,setRetry]=useState(0);
 const [notice,setNotice]=useState(''),[error,setError]=useState(''),[editing,setEditing]=useState(false);
 const lock=useRef(false),alive=useRef(true);
 useEffect(()=>{
  alive.current=true;
  const {data:{subscription}}=client.auth.onAuthStateChange((_event,next)=>{
   if(alive.current){setSession(next);setLoaded(true);}
  });
  return()=>{alive.current=false;subscription.unsubscribe();};
 },[client]);
 const uid=session?.user.id;
 useEffect(()=>{
  let live=true;
  setProfile(null);setEditing(false);setFetchError(false);setName('');setUsername('');setAdult(false);setLevel('beginner');setGoal('health');
  if(!uid){setFetching(false);return;}
  setFetching(true);
  void (async()=>{
   try{
    const {data,error}=await client.from('profiles').select(cols).eq('id',uid).maybeSingle();
    if(error)throw error;
    if(!live)return;
    const p=data as Profile|null;setProfile(p);setEditing(!p);
    if(p){setName(p.display_name);setUsername(p.username);setAdult(p.adult_confirmed);setLevel(p.running_level);setGoal(p.running_goal);}
   }catch{if(live)setFetchError(true);}
   finally{if(live)setFetching(false);}
  })();
  return()=>{live=false;};
 },[uid,retry,client]);
 async function act(work:()=>Promise<void>){
  if(lock.current)return;
  lock.current=true;setBusy(true);setError('');setNotice('');
  try{await work();}catch(e){if(alive.current)setError(message(e));}
  finally{lock.current=false;if(alive.current)setBusy(false);}
 }
 function submit(){
  const issue=validateCredentials(email,password,mode==='signup',adult);
  if(issue){setError(issue);return;}
  void act(async()=>{
   if(mode==='signup'){
    const {data,error}=await client.auth.signUp({email:email.trim(),password});
    if(error)throw error;
    setPassword('');
    if(!data.session){setMode('login');setNotice('Revisa tu correo y confirma el enlace. Después vuelve aquí e inicia sesión. Para estas pruebas usa el correo de tu cuenta de Supabase.');}
   }else{
    const {error}=await client.auth.signInWithPassword({email:email.trim(),password});
    if(error)throw error;
    setPassword('');
   }
  });
 }
 function saveProfile(){
  const issue=validateProfile(name,username,adult);if(issue){setError(issue);return;}
  if(!uid)return;
  void act(async()=>{
   // Authenticated identity is rechecked server-side; DB RLS controls every row.
   const {data:userData,error:userError}=await client.auth.getUser();
   if(userError||userData.user?.id!==uid)throw userError??Error('Session changed');
   const {data,error}=await client.from('profiles').upsert({id:uid,display_name:name.trim(),username:normalizeUsername(username),adult_confirmed:true,running_level:level,running_goal:goal},{onConflict:'id'}).select(cols).single();
   if(error)throw error;
   if(alive.current){setProfile(data as Profile);setEditing(false);setNotice('Perfil guardado en Supabase.');}
  });
 }
 function logout(){void act(async()=>{const {error}=await client.auth.signOut({scope:'local'});if(error)throw error;setPassword('');setEmail('');setNotice('Sesión cerrada en este iPhone.');});}
 const adultRow=<View style={s.spread}><Text style={[s.body,{flex:1}]}>Confirmo que tengo 18 años o más.</Text><Switch accessibilityLabel="Confirmo que soy mayor de edad" value={adult} onValueChange={setAdult} disabled={busy}/></View>;
 return <>
 <View style={s.feature}><FrameMark size={54} color={t.signal}/><Text style={s.featureTitle}>{session?'Tu identidad.':mode==='signup'?'Empieza tu historia.':'Vuelve a correr.'}</Text><Text style={s.featureSub}>Tu cuenta es el primer paso para conectar con otros corredores.</Text></View>
 {!!notice&&<View style={s.signalSurface}><Text style={s.body}>{notice}</Text></View>}
 {!!error&&<Text accessibilityRole="alert" style={s.error}>{error}</Text>}
 {!loaded?<Text style={s.muted}>Comprobando sesión…</Text>:!session?<>
 <Text style={s.h2}>{mode==='signup'?'Crear cuenta':'Iniciar sesión'}</Text>
 <Text style={s.label}>Correo electrónico</Text><TextInput style={s.input} value={email} onChangeText={setEmail} autoCapitalize="none" autoCorrect={false} keyboardType="email-address" autoComplete="email" placeholder="tu@email.com" editable={!busy}/>
 <Text style={s.label}>Contraseña</Text><TextInput style={s.input} value={password} onChangeText={setPassword} secureTextEntry autoCapitalize="none" autoComplete={mode==='signup'?'new-password':'current-password'} editable={!busy}/>
 {mode==='signup'&&adultRow}
 <Action label={busy?'Conectando…':mode==='signup'?'Crear mi cuenta':'Entrar'} disabled={busy} onPress={submit} kind="signal"/>
 <Action label={mode==='signup'?'Ya tengo cuenta':'Crear una cuenta nueva'} disabled={busy} kind="outline" onPress={()=>{setMode(mode==='signup'?'login':'signup');setPassword('');setAdult(false);setError('');setNotice('');}}/>
 </>:<>
 <View style={s.surface}><Text style={s.micro}>CUENTA CONECTADA</Text><Text style={s.h2}>{session.user.email??'Cuenta RawRun'}</Text><Text style={s.muted}>Identidad online independiente del diario local.</Text></View>
 {fetching?<Text style={s.muted}>Cargando tu perfil…</Text>:fetchError?<><Text style={s.error}>No se pudo leer el perfil. No se sobrescribirán datos.</Text><Action label="Reintentar" disabled={busy} onPress={()=>setRetry(x=>x+1)}/></>:editing?<>
 <Text style={s.h2}>{profile?'Editar perfil online':'Completa tu perfil online'}</Text>
 <Text style={s.label}>Nombre visible</Text><TextInput style={s.input} value={name} onChangeText={setName} maxLength={60} editable={!busy}/>
 <Text style={s.label}>Usuario único</Text><TextInput style={s.input} value={username} onChangeText={setUsername} autoCapitalize="none" autoCorrect={false} maxLength={24} placeholder="corredor_01" editable={!busy}/>
 <Text style={s.label}>Nivel de running</Text><View style={s.segment}>{(['beginner','intermediate','advanced'] as const).map((v,i)=><Pressable accessibilityRole="button" accessibilityState={{selected:level===v}} key={v} disabled={busy} onPress={()=>setLevel(v)} style={[s.segmentItem,level===v&&s.segmentSelected]}><Text style={[s.micro,level===v&&{color:t.paper}]}>{['Inicial','Medio','Avanzado'][i]}</Text></Pressable>)}</View>
 <Text style={s.label}>Objetivo principal</Text><View style={s.segment}>{(['health','consistency','performance'] as const).map((v,i)=><Pressable accessibilityRole="button" accessibilityState={{selected:goal===v}} key={v} disabled={busy} onPress={()=>setGoal(v)} style={[s.segmentItem,goal===v&&s.segmentSelected]}><Text style={[s.micro,goal===v&&{color:t.paper}]}>{['Salud','Constancia','Rendimiento'][i]}</Text></Pressable>)}</View>
 {adultRow}<Action label={busy?'Guardando…':'Guardar perfil online'} disabled={busy} onPress={saveProfile} kind="signal"/>
 </>:profile?<View style={s.profileHero}><View style={s.avatarLarge}><Text style={s.avatarBigText}>{profile.display_name.slice(0,1).toUpperCase()}</Text></View><Text style={s.h2}>{profile.display_name}</Text><Text style={s.muted}>@{profile.username}</Text><Action label="Editar perfil online" disabled={busy} onPress={()=>setEditing(true)} kind="outline"/></View>:null}
 <Action label="Cerrar sesión" disabled={busy} onPress={logout} kind="outline"/>
 </>}
 </>;
}
