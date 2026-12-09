import React,{useMemo,useState} from 'react';
import {StyleSheet,Text,View} from 'react-native';
import type {RoutePoint} from './run.mjs';
import {projectRoute} from './routePreview.mjs';
import {theme as t} from './theme';
import {s} from './ui';

const height=168;

export function RoutePreview({route}:{route:RoutePoint[]}){
 const [width,setWidth]=useState(0);
 const tracks=useMemo(()=>projectRoute(route,width,height),[route,width]);
 return <View style={s.surface}>
  <Text style={s.h2}>Recorrido GPS</Text>
  <View style={styles.map} onLayout={event=>setWidth(event.nativeEvent.layout.width)}
   accessibilityRole="image" accessibilityLabel="Trazado privado de la carrera">
   {tracks.flatMap((track,trackId)=>track.slice(1).map((end,index)=>{
    const start=track[index];
    const dx=end.x-start.x,dy=end.y-start.y,length=Math.hypot(dx,dy);
    if(!length)return null;
    return <View key={trackId+':'+index} style={[styles.line,{
     width:length,left:(start.x+end.x-length)/2,top:(start.y+end.y)/2-1,
     transform:[{rotate:Math.atan2(dy,dx)+'rad'}],
    }]}/>;
   }))}
   {width>0&&tracks.length===0&&<Text style={s.muted}>No hay un tramo GPS continuo para mostrar.</Text>}
  </View>
 </View>;
}

const styles=StyleSheet.create({
 map:{height,backgroundColor:t.stone,borderRadius:12,overflow:'hidden',alignItems:'center',justifyContent:'center',paddingHorizontal:12},
 line:{position:'absolute',height:2,backgroundColor:t.ink,borderRadius:1},
});
