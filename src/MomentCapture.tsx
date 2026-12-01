import React,{useEffect,useRef,useState} from 'react';
import {Alert,AppState,Image,Modal,Pressable,SafeAreaView,ScrollView,StyleSheet,Text,View} from 'react-native';
import {CameraView,useCameraPermissions} from 'expo-camera';
import type {Run,MomentPhotos} from './run.mjs';
import {canCapture} from './moment.mjs';
import {persistPair,deletePair,photoUri} from './momentMedia';
import {theme as t} from './theme';
import {Action,FrameMark,s} from './ui';

export function RawFrame({pair}:{pair:MomentPhotos}){
 return <View style={styles.frame}><View style={s.spread}><Text style={s.lightMicro}>RAW / FRAME</Text><Text style={s.lightMicro}>{new Date(pair.capturedAt).toLocaleTimeString('es-ES',{hour:'2-digit',minute:'2-digit'})}</Text></View><View style={styles.duo}><Image accessibilityLabel="Foto del entorno" source={{uri:photoUri(pair.back)}} style={styles.back}/><Image accessibilityLabel="Selfie del corredor" source={{uri:photoUri(pair.front)}} style={styles.front}/></View><Text style={s.lightMicro}>01 / ENTORNO     02 / TU PERSPECTIVA</Text></View>;
}
export function MomentCapture({run,onClose,onSave,onRetake}:{run:Run;onClose:()=>void;onSave:(pair:MomentPhotos,replacing:boolean)=>Promise<boolean>;onRetake:()=>Promise<boolean>}){
 const [permission,request]=useCameraPermissions();
 const [facing,setFacing]=useState<'back'|'front'>('back');
 const [back,setBack]=useState<string|null>(null);
 const [ready,setReady]=useState(false);
 const [busy,setBusy]=useState(false);
 const [replacing,setReplacing]=useState(false);
 const [now,setNow]=useState(Date.now());
 const [active,setActive]=useState(AppState.currentState==='active');
 const camera=useRef<CameraView>(null),lock=useRef(false);
 const preview=run.momentPhotos&&!replacing;
 const eligible=canCapture(run,now,replacing);
 useEffect(()=>{const timer=setInterval(()=>setNow(Date.now()),500);const sub=AppState.addEventListener('change',state=>{setActive(state==='active');if(state!=='active')setReady(false);});return()=>{clearInterval(timer);sub.remove();};},[]);
 async function shot(){
  if(lock.current||!camera.current||!ready||!canCapture(run,Date.now(),replacing))return;
  lock.current=true;setBusy(true);
  try{
   const photo=await camera.current.takePictureAsync({quality:.8,exif:false});
   if(!photo?.uri)throw Error('No photo');
   if(!canCapture(run,Date.now(),replacing))throw Error('Expired');
   if(facing==='back'){setBack(photo.uri);setReady(false);setFacing('front');return;}
   if(!back)throw Error('Missing first picture');
   const pair=await persistPair(run.id,back,photo.uri);
   let saved=false;
   try{saved=await onSave(pair,replacing);}finally{if(!saved)await deletePair(pair);}
   if(!saved)throw Error('Not saved');
   setReplacing(false);setBack(null);setFacing('back');setReady(false);
  }catch{Alert.alert('No se pudo completar','Comprueba que queda tiempo y vuelve a intentarlo.');}
  finally{lock.current=false;setBusy(false);}
 }
 async function retake(){
  if(lock.current)return;
  lock.current=true;setBusy(true);
  try{if(await onRetake()){setReplacing(true);setBack(null);setFacing('back');setReady(false);}}
  catch{Alert.alert('No se pudo repetir');}
  finally{lock.current=false;setBusy(false);}
 }
 const remaining=Math.max(0,Math.ceil(((run.momentDeadline??now)-now)/1000));
 const clock=Math.floor(remaining/60)+':'+String(remaining%60).padStart(2,'0');
 return <Modal visible animationType="slide" presentationStyle="fullScreen" onRequestClose={()=>{if(!lock.current)onClose();}}>
 <SafeAreaView style={s.safe}><View style={s.modalHeader}><Text style={s.micro}>RAW MOMENT / {preview?'RECUERDO':clock}</Text><Pressable disabled={busy} onPress={onClose} style={s.close}><Text style={s.label}>Cerrar</Text></Pressable></View>
 <ScrollView contentContainerStyle={s.content}>
 {preview&&run.momentPhotos?<><Text style={s.display}>Tu instante.</Text><RawFrame pair={run.momentPhotos}/><Text style={s.muted}>Guardado de forma privada en esta carrera. No se publica automáticamente.</Text><Action label="Continuar" onPress={onClose} disabled={busy} kind="signal"/>{!run.momentRetakes&&remaining>0&&<Action label="Repetir una vez" onPress={()=>{void retake();}} disabled={busy} kind="outline"/>}</>:
 !eligible?<><Text style={s.display}>Tiempo agotado.</Text><Text style={s.body}>Puedes continuar tu carrera sin fotos. Si estabas repitiendo, conservamos el primer recuerdo.</Text><Action label="Continuar" onPress={onClose} disabled={busy}/></>:
 !permission?.granted?<><Text style={s.display}>Dos miradas.</Text><Text style={s.body}>Permite el acceso a la cámara para capturar este momento. Detente en un lugar seguro.</Text><Action label="Permitir cámara" onPress={()=>{void request();}} disabled={permission?.canAskAgain===false}/>{permission?.canAskAgain===false&&<Text style={s.muted}>Puedes activar la cámara desde Ajustes del iPhone.</Text>}</>:
 <><Text style={s.display}>{facing==='back'?'Tu entorno.':'Tu mirada.'}</Text><Text style={s.micro}>{facing==='back'?'01 / CÁMARA TRASERA':'02 / CÁMARA FRONTAL'} · {clock}</Text>
 <View style={styles.cameraBox}>{active&&<CameraView key={facing} ref={camera} facing={facing} style={StyleSheet.absoluteFill} onCameraReady={()=>setReady(true)} onMountError={()=>{setReady(false);Alert.alert('Cámara no disponible');}}/>}<View pointerEvents="none" style={styles.overlay}><FrameMark size={170} color="#FFFFFF"/></View></View>
 <Text style={s.muted}>Haz la foto cuando estés parado y en un lugar seguro.</Text><Action label={busy?'Guardando…':facing==='back'?'Capturar entorno':'Capturar selfie'} disabled={!active||!ready||busy} onPress={()=>{void shot();}} kind="signal"/></>}
 </ScrollView></SafeAreaView></Modal>;
}
const styles=StyleSheet.create({frame:{backgroundColor:t.ink,padding:12,borderRadius:22,gap:12},duo:{flexDirection:'row',height:260,gap:5},back:{flex:1.35,borderRadius:11,backgroundColor:t.stone},front:{flex:1,borderRadius:11,backgroundColor:t.stone},cameraBox:{height:360,backgroundColor:t.ink,borderRadius:24,overflow:'hidden'},overlay:{...StyleSheet.absoluteFillObject,alignItems:'center',justifyContent:'center'}});
