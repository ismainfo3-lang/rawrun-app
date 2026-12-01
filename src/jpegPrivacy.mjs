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
