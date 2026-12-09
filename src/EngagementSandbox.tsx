import React,{useState} from 'react';
import {Text,View} from 'react-native';
import {PostEngagement} from './PostEngagement';
import type {Comment,Engagement,EngagementApi} from './socialEngagement';
import {s} from './ui';

const postId='dev-engagement';
const uid='dev-current-runner';
const summary:Engagement={post_id:postId,fire_count:1,has_fire:false,comment_count:1};

function makeSandbox():EngagementApi{
 let hasFire=false;
 let comments:Comment[]=[{
  id:'dev-comment',author_id:'dev-friend',body:'Qué luz tan buena en la ruta.',
  displayName:'Corredora de prueba',created_at:'2026-01-01T10:00:00Z',
 }];
 return {
  async fetchEngagement(){
   return new Map([[postId,{...summary,fire_count:hasFire?2:1,has_fire:hasFire,comment_count:comments.length}]]);
  },
  async fetchComments(){
   return {items:comments,more:false};
  },
  async writeFire(_postId,_uid,on){
   hasFire=on;
  },
  async addComment(_postId,author_id,body,nonce){
   if(comments.some(comment=>comment.id===nonce))return;
   comments=[{id:nonce,author_id,body,displayName:'Tú · simulación',created_at:new Date().toISOString()},...comments];
  },
  async editComment(_postId,author,id,body){
   comments=comments.map(comment=>comment.id===id&&comment.author_id===author?{...comment,body}:comment);
  },
  async removeComment(_postId,author,id){
   comments=comments.filter(comment=>comment.id!==id||comment.author_id!==author);
  },
 };
}

export function EngagementSandbox(){
 const [api]=useState(makeSandbox);
 return <View style={s.surface}>
  <Text style={s.h2}>Interacciones de prueba</Text>
  <Text style={s.muted}>Publicación ficticia. Al cerrar, se descartan el fuego y los comentarios.</Text>
  <PostEngagement api={api} uid={uid} active summary={summary} disabled={false}/>
 </View>;
}
