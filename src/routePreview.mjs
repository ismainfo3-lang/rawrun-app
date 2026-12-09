// Display projection for a private run preview. It does not change any GPS metrics.
const padding=10;
const maxTracks=48;
const pointBudget=144;
const radians=Math.PI/180;
const wrapLongitude=delta=>((delta+180)%360+360)%360-180;

export function projectRoute(route,width,height){
 if(!Array.isArray(route)||!Number.isFinite(width)||!Number.isFinite(height)||width<=2*padding||height<=2*padding)return [];
 const tracks=[];
 let current=[];
 let previousLongitude;
 let previousX=0;
 let longitudeScale=1;
 let originLatitude;
 for(const point of route){
  const {latitude,longitude,breakBefore}=point??{};
  if(!Number.isFinite(latitude)||!Number.isFinite(longitude)||Math.abs(latitude)>90||Math.abs(longitude)>180){
   current=[];
   continue;
  }
  if(originLatitude===undefined){
   originLatitude=latitude;
   longitudeScale=Math.cos(latitude*radians);
  }
  if(previousLongitude!==undefined)previousX+=wrapLongitude(longitude-previousLongitude);
  previousLongitude=longitude;
  if(breakBefore||!current.length)current=[];
  current.push({x:previousX*longitudeScale,y:originLatitude-latitude});
  if(current.length===2)tracks.push(current);
 }
 const trackStride=Math.max(1,Math.ceil(tracks.length/maxTracks));
 const selected=tracks.filter((_,index)=>index%trackStride===0||index===tracks.length-1);
 const totalPoints=selected.reduce((sum,track)=>sum+track.length,0);
 const stride=Math.max(1,Math.ceil(totalPoints/pointBudget));
 const sampled=selected.map(track=>track.filter((_,index)=>index===0||index%stride===0||index===track.length-1));
 const points=sampled.flat();
 if(!points.length)return [];
 const xs=points.map(point=>point.x),ys=points.map(point=>point.y);
 const left=Math.min(...xs),right=Math.max(...xs),top=Math.min(...ys),bottom=Math.max(...ys);
 const dx=right-left,dy=bottom-top;
 if(dx===0&&dy===0)return [];
 const scale=Math.min(dx?(width-2*padding)/dx:Infinity,dy?(height-2*padding)/dy:Infinity);
 const offsetX=(width-dx*scale)/2,offsetY=(height-dy*scale)/2;
 return sampled.map(track=>track.map(point=>({
  x:offsetX+(point.x-left)*scale,y:offsetY+(point.y-top)*scale,
 })));
}
