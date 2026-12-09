import React,{useEffect,useRef,useState} from 'react';
import {Alert,AppState,SafeAreaView,ScrollView,Text,View} from 'react-native';
import * as N from 'expo-notifications';
import {Action,Brand,FrameMark,Metric,s} from './ui';
import {theme as t} from './theme';
import {MomentCapture,RawFrame} from './MomentCapture';
import {deletePair,photoUri} from './momentMedia';
import {EngagementSandbox} from './EngagementSandbox';
import {RoutePreview} from './RoutePreview';
import {StudioSandbox} from './StudioSandbox';
import {StudioEditor} from './RawStudio';
import {DEFAULT_FRAME,type FrameLayout} from './studioLayout.mjs';
import {runQaReport,type QaReport} from './qaSuite.mjs';
import {makeSimulation,tickSimulation,sampleRoute,expireSimulation,advanceSnooze} from './devSimulation.mjs';
import {canCapture,snoozeMoment} from './moment.mjs';
import {elapsed,formatTime,formatPace} from './run.mjs';
import type {Run,MomentPhotos} from './run.mjs';
const prefix='rawrun-dev-only-';
async function cancelDevAlerts(){
 const pending=await N.getAllScheduledNotificationsAsync();
 for(const n of pending)if(n.identifier.startsWith(prefix))await N.cancelScheduledNotificationAsync(n.identifier);
}
async function scheduleDevAlert(id:string,due:number){
 const p=await N.getPermissionsAsync();
 const result=p.granted?p:p.canAskAgain?await N.requestPermissionsAsync():p;
 if(!result.granted)throw Error('Permiso de notificaciones no concedido');
 await cancelDevAlerts();
 const date=new Date(Math.max(Date.now()+1000,due));
 await N.scheduleNotificationAsync({identifier:prefix+id,content:{title:'[PRUEBA] Es tu Raw Moment',body:'Aviso local del laboratorio RawRun. No hay una carrera real.',sound:'default',data:{rawrunDev:true}},trigger:{type:N.SchedulableTriggerInputTypes.DATE,date}});
}
export function DeveloperLab({onClose}:{onClose:()=>void}){
 const [run,setRun]=useState<Run|null>(null);
 const [qa,setQa]=useState<QaReport|null>(null);
 const [showQa,setShowQa]=useState(false);
 const [showSocial,setShowSocial]=useState(false);
 const [showStudioFixtures,setShowStudioFixtures]=useState(false);
 useEffect(()=>{if(__DEV__)setQa(runQaReport());},[]);
 const [now,setNow]=useState(Date.now());
 const [capture,setCapture]=useState(false);
 const [studio,setStudio]=useState(false);
 const [layout,setLayout]=useState<FrameLayout>({...DEFAULT_FRAME});
 const [busy,setBusy]=useState(false);
 const [status,setStatus]=useState('Listo para iniciar una prueba');
 const current=useRef<Run|null>(null),working=useRef(false),alive=useRef(true);
 function assign(next:Run|null){current.current=next;setRun(next);}
 useEffect(()=>{
  alive.current=true;
  const tick=()=>{const stamp=Date.now();setNow(stamp);const r=current.current;if(r){const next=tickSimulation(r,stamp);if(next!==r)assign(next);}};
  const timer=setInterval(tick,500);
  const sub=AppState.addEventListener('change',state=>{if(state==='active')tick();});
  const response=N.addNotificationResponseReceivedListener(e=>{if(e.notification.request.content.data?.rawrunDev===true){tick();setStatus('Notificación de prueba abierta');}});
  const received=N.addNotificationReceivedListener(e=>{if(e.request.content.data?.rawrunDev===true)setStatus('Notificación de prueba recibida');});
  return()=>{alive.current=false;clearInterval(timer);sub.remove();response.remove();received.remove();void cancelDevAlerts().catch(()=>{});if(current.current?.momentPhotos)void deletePair(current.current.momentPhotos);};
 },[]);
 async function act(work:()=>Promise<void>){
  if(working.current)return;
  working.current=true;setBusy(true);
  try{await work();}catch(e){if(alive.current)Alert.alert('Prueba no completada',e instanceof Error?e.message:'Revisa los permisos y vuelve a intentarlo.');}
  finally{working.current=false;if(alive.current)setBusy(false);}
 }
 async function reset(){
  const old=current.current;
  assign(null);setCapture(false);setStudio(false);setShowSocial(false);setShowStudioFixtures(false);setLayout({...DEFAULT_FRAME});
  if(old?.momentPhotos)await deletePair(old.momentPhotos);
  await cancelDevAlerts();
 }
 function fresh(stamp:number){return makeSimulation(stamp,stamp.toString(36)+'-'+Math.random().toString(36).slice(2));}
 function startTimer(){void act(async()=>{
  await reset();
  // Ask permission before starting the countdown, so a system prompt cannot consume the 15 s.
  const p=await N.getPermissionsAsync();
  if(!p.granted&&p.canAskAgain)await N.requestPermissionsAsync();
  const stamp=Date.now(),r=fresh(stamp);assign(r);setNow(stamp);setStatus('Raw Moment en 15 segundos. Puedes bloquear el iPhone.');
  try{await scheduleDevAlert(r.id,stamp+15000);}catch{setStatus('Cuenta atrás activa; notificaciones no disponibles.');}
 });}
 function directCamera(){void act(async()=>{await reset();const stamp=Date.now(),r=fresh(stamp);assign(tickSimulation({...r,momentAtMs:0},stamp));setNow(stamp);setCapture(true);setStatus('Captura aislada: no se guardará en el historial.');});}
 function testNotice(){void act(async()=>{await scheduleDevAlert('notice-'+Date.now(),Date.now()+5000);setStatus('Aviso de prueba programado en 5 segundos.');});}
 function simulateRoute(){void act(async()=>{await reset();const stamp=Date.now();assign(sampleRoute(fresh(stamp),stamp));setNow(stamp);setStatus('Recorrido ficticio generado. No usa GPS ni se guarda.');});}
 function expire(){const r=current.current;if(r){assign(expireSimulation(r,Date.now()));setStatus('Ventana de prueba agotada.');}}
 function snooze(){const r=current.current;if(r){const next=snoozeMoment(r,Date.now());assign(next);setStatus(next===r?'No se puede aplazar de nuevo o falta tiempo.':'Aplazado 3 minutos. Puedes adelantar la prueba.');if(next!==r)void act(async()=>{await scheduleDevAlert(next.id,next.momentSnoozeUntil??Date.now()+180000);});}}
 async function savePair(pair:MomentPhotos,replacing:boolean){
  const r=current.current;
  if(!alive.current||!r||!canCapture(r,Date.now(),replacing))return false;
  const old=r.momentPhotos;assign({...r,momentStatus:'captured',momentPhotos:pair,momentReplaced:replacing||r.momentReplaced});
  if(old)await deletePair(old);
  setStatus('Doble foto guardada solo en el laboratorio.');
  return true;
 }
 async function reserveRetake(){
  const r=current.current;if(!r||r.momentStatus!=='captured'||r.momentRetakes||Date.now()>=(r.momentDeadline??0))return false;
  assign({...r,momentRetakes:1});return true;
 }
 function close(){void act(async()=>{await reset();onClose();});}
 const remaining=run?.momentStatus==='waiting'?Math.max(0,Math.ceil((run.momentAtMs-elapsed(run,now))/1000)):run?.momentDeadline?Math.max(0,Math.ceil((run.momentDeadline-now)/1000)):0;
 if(!__DEV__)return null;
 return <SafeAreaView style={s.safe}><View style={s.header}><Brand/><Text style={s.micro}>DEV ONLY</Text></View>
 <ScrollView contentContainerStyle={s.content}>
 <Text style={s.micro}>RAW / LAB · ENTORNO AISLADO</Text><Text style={s.display}>Laboratorio.</Text><Text style={s.body}>Prueba RawRun desde casa. No usa tu ubicación ni modifica carreras, estadísticas o Supabase.</Text>
 <View style={s.signalSurface}><Text style={s.label}>{status}</Text>{run&&<><Text style={s.micro}>{run.momentStatus.toUpperCase()} · {remaining}s</Text><View style={s.statsRow}><Metric value={formatTime(elapsed(run,now))} label="TIEMPO"/><Metric value={(run.distanceM/1000).toFixed(2)} label="KM SIM."/><Metric value={formatPace(elapsed(run,now),run.distanceM)} label="RITMO"/></View></> }</View>
 <View style={s.surface}>
  <Text style={s.h2}>AUTO QA</Text>
  <Text accessibilityLiveRegion="polite" style={s.label}>{qa
   ? `${qa.passed} superadas · ${qa.failed} fallidas · ${qa.skipped.length} omitidas`
   : 'Ejecutando pruebas…'}</Text>
  {qa&&<Text style={s.muted}>Duración: {qa.durationMs} ms · Pruebas de lógica con datos aislados.</Text>}
  <Action label="Ejecutar AUTO QA" disabled={busy} onPress={()=>setQa(runQaReport())} kind="signal"/>
  {qa&&<Action label={showQa?'Ocultar informe':'Ver informe automático'} onPress={()=>setShowQa(x=>!x)} kind="outline"/>}
  {showQa&&qa?.results.map(r=><View key={r.group+':'+r.name}>
   <Text style={r.passed?s.label:s.error}>{r.passed?'Superada':'Fallida'} · {r.group}</Text>
   <Text style={s.muted}>{r.name}{r.error?' — '+r.error:''}</Text>
  </View>)}
  <Text style={s.label}>Validación pendiente</Text>
  {qa?.skipped.map(r=><Text key={r.name} style={s.muted}>{r.name} · {r.area}</Text>)}
 </View>
 <Action label={showSocial?'Cerrar prueba de interacciones':'Probar fuego y comentarios'} disabled={busy} onPress={()=>setShowSocial(open=>!open)} kind="outline"/>
 {showSocial&&<EngagementSandbox/>}
 <Action label={showStudioFixtures?'Cerrar prueba de orientación':'Probar Raw Studio sin cámara'} disabled={busy} onPress={()=>setShowStudioFixtures(open=>!open)} kind="outline"/>
 {showStudioFixtures&&<StudioSandbox/>}
 <Action label="Raw Moment en 15 segundos" disabled={busy} onPress={startTimer} kind="signal"/>
 <Action label="Probar doble cámara ahora" disabled={busy} onPress={directCamera}/>
 <Action label="Notificación en 5 segundos" disabled={busy} onPress={testNotice} kind="outline"/>
 <Action label="Simular recorrido GPS" disabled={busy} onPress={simulateRoute} kind="outline"/>
 {run?.route&&run.route.length>1&&<RoutePreview route={run.route}/>}
 {run?.momentStatus==='offered'&&<View style={s.surface}><Text style={s.h2}>Es tu momento.</Text><Action label="Capturar Raw Moment" disabled={busy} onPress={()=>setCapture(true)}/>{!run.momentSnoozed&&<Action label="Aplazar 3 min" disabled={busy} onPress={snooze} kind="outline"/>}<Action label="Simular caducidad" disabled={busy} onPress={expire} kind="outline"/></View>}
 {run?.momentStatus==='snoozed'&&<View style={s.surface}><Action label="Adelantar fin del aplazamiento" disabled={busy} onPress={()=>{const r=current.current;if(r){assign(advanceSnooze(r,Date.now()));void act(cancelDevAlerts);}}}/><Action label="Simular caducidad" disabled={busy} onPress={expire} kind="outline"/></View>}
 {run?.momentPhotos&&<><Action label={studio?'Cerrar Raw Studio de prueba':'Probar Raw Studio'} disabled={busy} kind="signal" onPress={()=>setStudio(v=>!v)}/>{studio?<StudioEditor photos={{back:photoUri(run.momentPhotos.back),front:photoUri(run.momentPhotos.front)}} layout={layout} metrics={{distanceM:7240,activeMs:2210000}} onChange={setLayout} disabled={busy}/>:<RawFrame pair={run.momentPhotos}/>}<Text style={s.muted}>Vista de prueba: estadísticas ficticias. Nada se publica ni se guarda en tu diario.</Text><Action label="Ver captura de prueba" disabled={busy} onPress={()=>setCapture(true)}/></>}
 <Action label="Reiniciar laboratorio" disabled={busy} onPress={()=>{void act(async()=>{await reset();setStatus('Pruebas reiniciadas');});}} kind="outline"/>
 <Action label="Salir del modo desarrollador" disabled={busy} onPress={close} kind="outline"/>
 <Text style={s.muted}>Las fotos de prueba se eliminan al reiniciar o salir. No publiques datos de simulación.</Text>
 </ScrollView>{capture&&run&&<MomentCapture key={run.id} run={run} onClose={()=>setCapture(false)} onSave={savePair} onRetake={reserveRetake}/>}</SafeAreaView>;
}
