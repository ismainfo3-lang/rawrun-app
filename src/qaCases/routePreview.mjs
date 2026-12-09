import {projectRoute} from '../routePreview.mjs';

export function register(test,assert){
 const point=(longitude,latitude=0,breakBefore=false)=>({longitude,latitude,breakBefore});
 test('route preview stays within its frame and never draws across a pause',()=>{
  const tracks=projectRoute([point(0),point(.001),point(.002,.001,true),point(.003,.001)],200,120);
  assert.equal(tracks.length,2);
  assert.equal(tracks[0].length,2);
  assert.equal(tracks[1].length,2);
  assert.ok(tracks.flat().every(({x,y})=>x>=10-1e-8&&x<=190+1e-8&&y>=10-1e-8&&y<=110+1e-8));
 });
 test('route preview unwraps a track at the international date line',()=>{
  const [track]=projectRoute([point(179.99),point(-180),point(-179.99)],200,120);
  assert.ok(track[0].x<track[1].x&&track[1].x<track[2].x);
  assert.ok(Math.abs((track[2].x-track[1].x)-(track[1].x-track[0].x))<1e-6);
 });
 test('route preview shows no invented path for missing or isolated fixes',()=>{
  assert.deepEqual(projectRoute(undefined,200,120),[]);
  assert.deepEqual(projectRoute([point(0),point(1,92),point(2)],200,120),[]);
  assert.deepEqual(projectRoute([point(0),point(0)],200,120),[]);
 });
}
