import React,{useMemo,useState} from 'react';
import {Pressable,StyleSheet,Text,View} from 'react-native';
import {StudioEditor} from './RawStudio';
import {studioTestPhotoUri} from './qaFixtures/studioPhotos.mjs';
import {DEFAULT_FRAME,type FrameLayout} from './studioLayout.mjs';
import {theme as t} from './theme';
import {s} from './ui';

const orientations=[1,2,3,4,5,6,7,8];

export function StudioSandbox(){
 const [orientation,setOrientation]=useState(6);
 const [layout,setLayout]=useState<FrameLayout>({...DEFAULT_FRAME});
 const photos=useMemo(()=>({back:studioTestPhotoUri(orientation),front:studioTestPhotoUri(1)}),[orientation]);
 return <View style={s.surface}>
  <Text style={s.h2}>Raw Studio sin cámara</Text>
  <Text style={s.muted}>La foto de entorno cambia de orientación. El selfie mantiene los colores en su posición original para comparar.</Text>
  <View style={styles.choices}>
   {orientations.map(value=><Pressable key={value} onPress={()=>setOrientation(value)}
    accessibilityRole="button" accessibilityLabel={'Orientación EXIF '+value}
    accessibilityState={{selected:orientation===value}}
    style={[styles.option,orientation===value&&styles.selected]}>
    <Text style={s.label}>{value}</Text>
   </Pressable>)}
  </View>
  <StudioEditor photos={photos} layout={layout} metrics={{distanceM:7240,activeMs:2210000}} onChange={setLayout}/>
 </View>;
}

const styles=StyleSheet.create({
 choices:{flexDirection:'row',flexWrap:'wrap',gap:6},
 option:{minWidth:44,minHeight:44,backgroundColor:t.stone,borderRadius:8,alignItems:'center',justifyContent:'center'},
 selected:{backgroundColor:t.signal},
});
