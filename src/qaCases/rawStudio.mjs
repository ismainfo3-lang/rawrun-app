import {makeStudioTestJpeg,studioTestPhotoUri} from '../qaFixtures/studioPhotos.mjs';
import {normalizeFrame,swapFrame,DEFAULT_FRAME} from '../studioLayout.mjs';
import {readJpegOrientation,sanitizeJpegForUpload,stripJpegMetadata,decodeBase64} from '../jpegPrivacy.mjs';
export function register(test,assert){
const body=[255,218,0,2,12,255,0,13,255,217];
function oriented(n,little=false){
 // Original IFD contains orientation plus a GPS pointer and trailing private bytes.
 const t=little?[73,73,42,0,8,0,0,0,2,0,18,1,3,0,1,0,0,0,n,0,0,0,37,136,4,0,1,0,0,0,38,0,0,0,0,0,0,0,99,98]:[77,77,0,42,0,0,0,8,0,2,1,18,0,3,0,0,0,1,0,n,0,0,136,37,0,4,0,0,0,1,0,0,0,38,0,0,0,0,99,98];
 const len=2+6+t.length;
 return Uint8Array.from([255,216,255,225,len>>8,len&255,69,120,105,102,0,0,...t,255,254,0,4,55,66,...body]);
}
test('legacy defaults and invalid layout are normalized',()=>{assert.deepEqual(normalizeFrame(null),DEFAULT_FRAME);assert.deepEqual(normalizeFrame({frame_style:'unknown',frame_ratio:90,frame_fit:'stretch'}),DEFAULT_FRAME);});
test('layout swap and all chosen values persist',()=>{const f=normalizeFrame({frame_style:'magazine',frame_primary:'front',frame_ratio:80,frame_corner:'top-left',frame_fit:'cover',frame_stats:false});assert.equal(f.frame_corner,'top-left');assert.equal(f.frame_stats,false);assert.equal(swapFrame(f).frame_primary,'back');assert.deepEqual(swapFrame(swapFrame(f)),f);});
test('EXIF orientation 1–8 survives without GPS, other tags or comments',()=>{for(const little of [true,false])for(let n=1;n<=8;n++){const source=oriented(n,little);assert.equal(readJpegOrientation(source),n);const clean=sanitizeJpegForUpload(source);assert.equal(readJpegOrientation(clean),n);assert.deepEqual([...stripJpegMetadata(clean)],[255,216,...body]);assert.equal(clean.length,n===1?body.length+2:body.length+38);if(n!==1){assert.equal(clean[20],0);assert.equal(clean[21],1);}}});
test('already upright source without EXIF does not gain metadata',()=>{const source=Uint8Array.from([255,216,...body]);assert.deepEqual(sanitizeJpegForUpload(source),source);assert.throws(()=>sanitizeJpegForUpload(source.subarray(0,5)));});

test('development image previews use the same sanitized JPEG bytes as ImageIO checks',()=>{
 for(let value=1;value<=8;value++){
  const encoded=studioTestPhotoUri(value).split(',')[1];
  const bytes=decodeBase64(encoded);
  assert.deepEqual([...bytes],[...makeStudioTestJpeg(value)]);
  assert.equal(readJpegOrientation(bytes),value);
 }
 assert.throws(()=>studioTestPhotoUri(0));
});
}
