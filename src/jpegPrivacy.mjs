// Remove all JPEG APPn and COM segments, including between progressive scans.
// Fail closed for non-JPEG, truncated or malformed input; discard trailing data.
export function stripJpegMetadata(bytes){
 if(!(bytes instanceof Uint8Array)||bytes.length<4||bytes[0]!==255||bytes[1]!==216)throw Error('La foto no es JPEG');
 let i=2,scan=false,hasScan=false;const parts=[bytes.subarray(0,2)];
 while(i<bytes.length){
  if(scan){
   const start=i;
   while(i<bytes.length){
    if(bytes[i]!==255){i++;continue;}
    const mark=i;while(i<bytes.length&&bytes[i]===255)i++;
    if(i===bytes.length)throw Error('JPEG incompleto');
    const code=bytes[i];
    if(code===0||(code>=208&&code<=215)){i++;continue;}
    i=mark;break;
   }
   if(i>start)parts.push(bytes.subarray(start,i));
   scan=false;
  }
  if(i>=bytes.length||bytes[i]!==255)throw Error('Marcador JPEG no válido');
  const start=i;
  while(i<bytes.length&&bytes[i]===255)i++;
  if(i>=bytes.length)throw Error('JPEG incompleto');
  const code=bytes[i++];
  if(code===217){
   if(!hasScan)throw Error('JPEG sin imagen');
   parts.push(Uint8Array.of(255,217));
   const out=new Uint8Array(parts.reduce((n,p)=>n+p.length,0));let offset=0;
   for(const p of parts){out.set(p,offset);offset+=p.length;}
   return out;
  }
  if(code===0||code===216||code===1||(code>=208&&code<=215))throw Error('Marcador JPEG inesperado');
  if(i+1>=bytes.length)throw Error('Segmento JPEG incompleto');
  const len=bytes[i]*256+bytes[i+1];if(len<2||i+len>bytes.length)throw Error('Longitud JPEG inválida');
  i+=len;
  if(!(code>=224&&code<=239)&&code!==254)parts.push(bytes.subarray(start,i));
  if(code===218){scan=true;hasScan=true;}
 }
 throw Error('JPEG incompleto');
}
export function decodeBase64(value){
 const abc='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
 if(value.length%4!==0||!/^[A-Za-z0-9+/]*={0,2}$/.test(value))throw Error('Archivo base64 inválido');
 const padding=value.endsWith('==')?2:value.endsWith('=')?1:0;
 const out=new Uint8Array(value.length/4*3-padding);
 for(let i=0,j=0;i<value.length;i+=4){
  const n=(abc.indexOf(value[i])<<18)|(abc.indexOf(value[i+1])<<12)|((abc.indexOf(value[i+2])&63)<<6)|(abc.indexOf(value[i+3])&63);
  if(j<out.length)out[j++]=(n>>>16)&255;
  if(j<out.length)out[j++]=(n>>>8)&255;
  if(j<out.length)out[j++]=n&255;
 }
 return out;
}

// Orientation is a visual instruction, not location/identity metadata.
// Parse only IFD0's SHORT Orientation tag; never copy the original EXIF block.
export function readJpegOrientation(bytes){
 if(bytes.length<4||bytes[0]!==255||bytes[1]!==216)return 1;
 let i=2;
 while(i+4<=bytes.length&&bytes[i]===255){
  while(i<bytes.length&&bytes[i]===255)i++;
  const code=bytes[i++];if(code===218||code===217||i+2>bytes.length)break;
  const len=bytes[i]*256+bytes[i+1],start=i+2,end=i+len;
  if(len<2||end>bytes.length)break;
  if(code===225&&end-start>=14&&bytes[start]===69&&bytes[start+1]===120&&bytes[start+2]===105&&bytes[start+3]===102&&bytes[start+4]===0&&bytes[start+5]===0){
   const b=start+6,view=new DataView(bytes.buffer,bytes.byteOffset+b,end-b);
   const order=view.getUint16(0,false),le=order===0x4949;
   if((le||order===0x4d4d)&&view.getUint16(2,le)===42){
    const off=view.getUint32(4,le);
    if(off>=8&&off+2<=view.byteLength){
     const n=view.getUint16(off,le);
     if(off+2+n*12<=view.byteLength)for(let k=0;k<n;k++){
      const e=off+2+k*12;
      if(view.getUint16(e,le)===0x112&&view.getUint16(e+2,le)===3&&view.getUint32(e+4,le)===1){
       const value=view.getUint16(e+8,le);return value>=1&&value<=8?value:1;
      }
     }
    }
   }
  }
  i=end;
 }
 return 1;
}
export function sanitizeJpegForUpload(bytes){
 const orientation=readJpegOrientation(bytes);
 const clean=stripJpegMetadata(bytes);
 if(orientation===1)return clean;
 // Fresh minimal big-endian TIFF IFD with exactly one orientation tag.
 const exif=Uint8Array.of(255,225,0,34,69,120,105,102,0,0,77,77,0,42,0,0,0,8,0,1,1,18,0,3,0,0,0,1,0,orientation,0,0,0,0,0,0);
 const result=new Uint8Array(clean.length+exif.length);
 result.set(clean.subarray(0,2));result.set(exif,2);result.set(clean.subarray(2),2+exif.length);
 return result;
}
