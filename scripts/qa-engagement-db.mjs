import {readFile,readdir} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';

// The runner is installed outside the app. A new in-memory database is always used.
const modulePath=process.argv[2];
if(!modulePath)throw Error('Provide the absolute path to the installed PGlite entry point.');
const {PGlite}=await import(pathToFileURL(modulePath).href);
const db=new PGlite();
const root=new URL('../',import.meta.url);
const migrations=new URL('supabase/migrations/',root);
const files=(await readdir(migrations)).filter(file=>file.endsWith('_raw_moment_engagement.sql'));
if(files.length!==1)throw Error('Expected exactly one engagement migration.');
try{
 for(const file of [
  new URL('tests/sql/engagement-fixture.sql',root),
  new URL(files[0],migrations),
  new URL('tests/sql/engagement-checks.sql',root),
 ]){
  await db.exec(await readFile(file,'utf8'));
 }
 console.log('Engagement RLS passed with owner, friend, unrelated, non-member and anonymous roles in isolated PostgreSQL.');
}finally{
 await db.close();
}
