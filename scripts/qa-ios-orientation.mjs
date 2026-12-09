import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtemp,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {stripJpegMetadata} from '../src/jpegPrivacy.mjs';
import {makeStudioTestJpeg} from '../src/qaFixtures/studioPhotos.mjs';

const original=makeStudioTestJpeg(1);
const pixels=stripJpegMetadata(original);
const folder=await mkdtemp(join(tmpdir(),'rawrun-jpeg-qa-'));
try{
 for(let orientation=1;orientation<=8;orientation++){
  const result=makeStudioTestJpeg(orientation);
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
