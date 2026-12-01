import React from 'react';
import {Image,Pressable,StyleSheet,Text,View} from 'react-native';
import {theme as t} from './theme';
import {Action,s} from './ui';
import {formatTime,formatPace} from './run.mjs';
import {normalizeFrame,swapFrame,type FrameLayout} from './studioLayout.mjs';
type Photos={back?:string|null;front?:string|null};
type Metrics={distanceM:number;activeMs:number};
type Props={photos:Photos;layout:FrameLayout;metrics?:Metrics};
function Picture({uri,fit,label}:{uri?:string|null;fit:'contain'|'cover';label:string}){
 return <View style={styles.picture}>{uri?<Image source={{uri,cache:'reload'}} resizeMode={fit} accessibilityLabel={label} style={StyleSheet.absoluteFill}/>:<View style={styles.missing}><Text style={s.lightMicro}>Foto no disponible</Text></View>}</View>;
}
function Stats({metrics}:{metrics:Metrics}){return <View style={styles.stats}><Text style={styles.km}>{(metrics.distanceM/1000).toFixed(2)}<Text style={styles.unit}> KM</Text></Text><Text style={styles.statline}>{formatTime(metrics.activeMs)} · {formatPace(metrics.activeMs,metrics.distanceM)} /km</Text></View>;}
export function StudioFrame({photos,layout,metrics}:Props){
 const f=normalizeFrame(layout),primary=f.frame_primary,secondary=primary==='back'?'front':'back';
 const name=(key:'back'|'front')=>key==='back'?'Entorno':'Selfie';
 const top=f.frame_corner.startsWith('top'),left=f.frame_corner.endsWith('left');
 return <View style={styles.shell}>
 {f.frame_style==='stack'?<>
 <View style={s.spread}><Text style={s.lightMicro}>RAW / STACK</Text><Text style={s.lightMicro}>01 / 02</Text></View>
 <View style={styles.stack}>
 <View style={{flex:f.frame_ratio}}><Picture uri={photos[primary]} fit={f.frame_fit} label={name(primary)}/></View>
 <View style={{flex:100-f.frame_ratio}}><Picture uri={photos[secondary]} fit={f.frame_fit} label={name(secondary)}/></View>
 </View>
 </>:<>
 <View style={s.spread}><Text style={styles.masthead}>rawrun.</Text><Text style={s.lightMicro}>RAW / MAGAZINE</Text></View>
 <View style={styles.magazine}>
 <Picture uri={photos[primary]} fit={f.frame_fit} label={name(primary)}/>
 <View style={[styles.inset,top?{top:9}:{bottom:9},left?{left:9}:{right:9}]}><Picture uri={photos[secondary]} fit={f.frame_fit} label={name(secondary)}/></View>
 </View>
 </>}
 {f.frame_stats&&metrics&&<Stats metrics={metrics}/>}
 {f.frame_style==='magazine'&&<Text style={s.lightMicro}>EVERY RUN HAS A STORY.</Text>}
 </View>;
}
function Choice<T extends string|number>({items,value,onChange,disabled}:{items:{value:T;label:string}[];value:T;onChange:(v:T)=>void;disabled:boolean}){
 return <View style={[s.segment,{flexWrap:'wrap'}]}>{items.map(item=><Pressable key={String(item.value)} disabled={disabled} accessibilityRole="button" accessibilityState={{selected:item.value===value,disabled}} onPress={()=>onChange(item.value)} style={[s.segmentItem,item.value===value&&s.segmentSelected]}><Text style={[s.micro,item.value===value&&{color:t.paper}]}>{item.label}</Text></Pressable>)}</View>;
}
export function StudioEditor({photos,layout,metrics,onChange,disabled=false}:{photos:Photos;layout:FrameLayout;metrics?:Metrics;onChange:(v:FrameLayout)=>void;disabled?:boolean}){
 const f=normalizeFrame(layout);
 const patch=(p:Partial<FrameLayout>)=>onChange(normalizeFrame({...f,...p}));
 return <View style={{gap:14}}>
 <Text style={s.micro}>RAW / STUDIO</Text><Text style={s.h2}>Tu momento, tu perspectiva.</Text>
 <StudioFrame photos={photos} layout={f} metrics={metrics}/>
 <Text style={s.label}>Estilo de publicación</Text>
 <View style={{flexDirection:'row',gap:10}}>{(['stack','magazine'] as const).map(x=><Pressable key={x} disabled={disabled} accessibilityRole="button" accessibilityState={{selected:x===f.frame_style}} onPress={()=>patch({frame_style:x})} style={[styles.choice,x===f.frame_style&&{backgroundColor:t.signal,borderColor:t.ink}]}>
 <View style={styles.mini}>{x==='stack'?<><View style={[styles.miniPhoto,{flex:2}]}/><View style={[styles.miniPhoto,{flex:1,backgroundColor:'#A5B6A1'}]}/></>:<><Text style={{color:t.white,fontSize:10,fontWeight:'900'}}>rawrun.</Text><View style={[styles.miniPhoto,{flex:1}]}/><View style={styles.miniInset}/><Text style={{color:t.signal,fontSize:9,fontWeight:'900'}}>7.24 KM</Text></>}</View>
 <Text style={s.label}>{x==='stack'?'Stack':'Magazine'}</Text><Text style={s.micro}>{x==='stack'?'DOS PLANOS':'PORTADA'}</Text>
 </Pressable>)}</View>
 <Action label={'Intercambiar fotos · '+(f.frame_primary==='back'?'Entorno':'Selfie')} disabled={disabled} kind="outline" onPress={()=>onChange(swapFrame(f))}/>
 {f.frame_style==='stack'?<><Text style={s.label}>Proporción</Text><Choice<50|65|80> disabled={disabled} value={f.frame_ratio} items={[{value:50,label:'50 / 50'},{value:65,label:'65 / 35'},{value:80,label:'80 / 20'}]} onChange={v=>patch({frame_ratio:v})}/></>:<>
 <Text style={s.label}>Esquina de la foto pequeña</Text><View style={s.segment}>{(['top-left','top-right'] as const).map((v,i)=><Pressable key={v} disabled={disabled} accessibilityRole="button" accessibilityState={{selected:f.frame_corner===v,disabled}} onPress={()=>patch({frame_corner:v})} style={[s.segmentItem,f.frame_corner===v&&s.segmentSelected]}><Text style={[s.micro,f.frame_corner===v&&{color:t.paper}]}>{i===0?'↖ Arriba izq.':'↗ Arriba der.'}</Text></Pressable>)}</View>
 <View style={s.segment}>{(['bottom-left','bottom-right'] as const).map((v,i)=><Pressable key={v} disabled={disabled} accessibilityRole="button" accessibilityState={{selected:f.frame_corner===v,disabled}} onPress={()=>patch({frame_corner:v})} style={[s.segmentItem,f.frame_corner===v&&s.segmentSelected]}><Text style={[s.micro,f.frame_corner===v&&{color:t.paper}]}>{i===0?'↙ Abajo izq.':'↘ Abajo der.'}</Text></Pressable>)}</View></>}
 <Text style={s.label}>Encuadre de las fotos</Text><Choice<'contain'|'cover'> disabled={disabled} value={f.frame_fit} items={[{value:'contain',label:'Foto completa'},{value:'cover',label:'Llenar marco'}]} onChange={v=>patch({frame_fit:v})}/>
 <Text style={s.muted}>{f.frame_fit==='contain'?'Se conserva toda la fotografía, sin deformarla.':'Se rellena el marco respetando la proporción; puede recortar los bordes.'}</Text>
 {metrics&&<Action label={f.frame_stats?'Ocultar estadísticas del diseño':'Mostrar estadísticas en el diseño'} disabled={disabled} kind="outline" onPress={()=>patch({frame_stats:!f.frame_stats})}/>}
 </View>;
}
const styles=StyleSheet.create({
 shell:{backgroundColor:t.ink,borderRadius:18,padding:10,gap:9},
 picture:{flex:1,backgroundColor:'#252624',borderRadius:7,overflow:'hidden'},
 missing:{flex:1,alignItems:'center',justifyContent:'center',padding:8},
 stack:{width:'100%',aspectRatio:0.80,gap:5},
 magazine:{width:'100%',aspectRatio:0.88,position:'relative'},
 masthead:{color:t.paper,fontSize:32,fontWeight:'900',letterSpacing:-2},
 inset:{position:'absolute',width:'33%',aspectRatio:0.74,backgroundColor:t.paper,padding:3,borderRadius:8,borderWidth:1,borderColor:t.paper,shadowColor:'#000',shadowOpacity:.3,shadowRadius:8,shadowOffset:{width:0,height:3}},
 stats:{gap:2,paddingHorizontal:3,paddingVertical:3},km:{fontSize:35,letterSpacing:-1.6,fontWeight:'900',color:t.signal},unit:{fontSize:14,letterSpacing:0},statline:{color:t.paper,fontSize:13,fontWeight:'600'},
 choice:{flex:1,backgroundColor:t.paper,borderColor:t.stone,borderWidth:1,borderRadius:12,padding:9,gap:5},
 mini:{height:82,backgroundColor:t.ink,borderRadius:6,padding:4,gap:3,overflow:'hidden'},miniPhoto:{backgroundColor:'#72866D',borderRadius:3},miniInset:{position:'absolute',right:7,bottom:9,width:25,height:33,backgroundColor:'#D6C7AA',borderWidth:2,borderColor:t.paper}
});
