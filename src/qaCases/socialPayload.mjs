import {postPayload,photoPaths,isActivePost,photoLinkLifetime,DAY} from '../socialPayload.mjs';
import {decodeBase64,stripJpegMetadata} from '../jpegPrivacy.mjs';
export function register(test,assert){
const uid='12345678-1234-1234-1234-123456789012';
const r={id:'run-1',startedAt:1000,endedAt:61000,activeMs:59000,distanceM:120,route:[{latitude:1,longitude:2}],momentPhotos:{back:'run-1-back.jpg',front:'run-1-front.jpg'}};
test('publication allowlist excludes private route and filenames',()=>{assert.deepEqual(Object.keys(postPayload(r,uid,'friends')).sort(),['active_seconds','audience','author_id','client_run_id','distance_m']);assert.throws(()=>postPayload({...r,backupOwner:'other'},uid,'friends'));assert.throws(()=>postPayload({...r,id:'dev-1'},uid,'friends'));assert.throws(()=>postPayload({...r,momentPhotos:undefined},uid,'friends'));assert.throws(()=>postPayload(r,uid,'private'));});
test('photo paths isolated and visibility expires after exactly 24h',()=>{assert.equal(photoPaths(uid,r.id)[0],uid+'/run-1/back.jpg');assert.throws(()=>photoPaths(uid,'../run'));const p={published_at:new Date(1000).toISOString()};assert.ok(isActivePost(p,1000+DAY-1));assert.ok(!isActivePost(p,1000+DAY));});
test('metadata stripped before and between scans, trailing data removed',()=>{const image=Uint8Array.from([255,216,255,225,0,4,42,43,255,218,0,2,12,255,0,13,255,254,0,3,44,255,218,0,2,99,255,217,5]);assert.deepEqual([...stripJpegMetadata(image)],[255,216,255,218,0,2,12,255,0,13,255,218,0,2,99,255,217]);assert.throws(()=>stripJpegMetadata(image.subarray(0,24)));assert.deepEqual([...decodeBase64('AQIDBA==')],[1,2,3,4]);});

test('photo link batches stay within the remaining visibility window',()=>{
 const post={author_id:'other',published_at:new Date(1000).toISOString()};
 const expires=1000+DAY;
 assert.equal(photoLinkLifetime(post,uid,expires-61000),60);
 assert.equal(photoLinkLifetime(post,uid,expires-59999),50);
 assert.equal(photoLinkLifetime(post,uid,expires-9999),1);
 assert.equal(photoLinkLifetime(post,uid,expires-999),0);
 assert.equal(photoLinkLifetime(post,uid,expires),0);
 assert.equal(photoLinkLifetime(post,'other',expires),60);
 assert.equal(photoLinkLifetime({...post,published_at:'invalid'},uid,0),0);
});
}
