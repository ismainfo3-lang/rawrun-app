import {sampleJpegBase64} from '../../tests/simulator/orientation-fixture.mjs';
import {decodeBase64,sanitizeJpegForUpload} from '../jpegPrivacy.mjs';

const original=decodeBase64(sampleJpegBase64);
const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

export function makeStudioTestJpeg(orientation){
 if(!Number.isInteger(orientation)||orientation<1||orientation>8)throw Error('Orientación EXIF no válida');
 const exif=Uint8Array.of(255,225,0,34,69,120,105,102,0,0,77,77,0,42,0,0,0,8,0,1,1,18,0,3,0,0,0,1,0,orientation,0,0,0,0,0,0);
 const comment=Uint8Array.of(255,254,0,4,91,92);
 const source=new Uint8Array(original.length+exif.length+comment.length);
 source.set(original.subarray(0,2));
 source.set(exif,2);
 source.set(comment,2+exif.length);
 source.set(original.subarray(2),2+exif.length+comment.length);
 return sanitizeJpegForUpload(source);
}

export function studioTestPhotoUri(orientation){
 const image=makeStudioTestJpeg(orientation);
 let base64='';
 for(let i=0;i<image.length;i+=3){
  const packed=(image[i]<<16)|((image[i+1]??0)<<8)|(image[i+2]??0);
  base64+=alphabet[packed>>>18]+alphabet[(packed>>>12)&63];
  base64+=(i+1<image.length?alphabet[(packed>>>6)&63]:'=');
  base64+=(i+2<image.length?alphabet[packed&63]:'=');
 }
 return 'data:image/jpeg;base64,'+base64;
}
