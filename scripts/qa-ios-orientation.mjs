import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtemp,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {sanitizeJpegForUpload,stripJpegMetadata} from '../src/jpegPrivacy.mjs';
import {sampleJpegBase64} from '../tests/simulator/orientation-fixture.mjs';

const original=Buffer.from(sampleJpegBase64,'base64');
const pixels=stripJpegMetadata(original);
const folder=await mkdtemp(join(tmpdir(),'rawrun-jpeg-qa-'));
try{
 for(let orientation=1;orientation<=8;orientation++){
  const exif=Buffer.from([255,225,0,34,69,120,105,102,0,0,77,77,0,42,0,0,0,8,0,1,1,18,0,3,0,0,0,1,0,orientation,0,0,0,0,0,0]);
  const comment=Buffer.from([255,254,0,4,91,92]);
  const source=Buffer.concat([original.subarray(0,2),exif,comment,original.subarray(2)]);
  const result=sanitizeJpegForUpload(source);
  assert.deepEqual(stripJpegMetadata(result),pixels);
  await writeFile(join(folder,orientation+'.jpg'),result);
 }
 const script=fileURLToPath(new URL('../tests/simulator/CheckJpegOrientation.swift',import.meta.url));
 const result=spawnSync('xcrun',['swift','-module-cache-path',join(folder,'cache'),script,folder],{stdio:'inherit'});
 if(result.error)throw result.error;
 if(result.status!==0)process.exitCode=1;
}finally{
 await rm(folder,{recursive:true});
}
